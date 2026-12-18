// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { user, userProgress } from "@/db/schema";
import { createDefaultProgress } from "@/lib/progress/types";

const { requestHeaders } = vi.hoisted(() => ({ requestHeaders: vi.fn() }));
vi.mock("next/headers", () => ({ headers: requestHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const adminEmail = "admin@example.test";
const studentEmail = "student@example.test";
const originalPassword = "original-password";
const newPassword = "replacement-password";

let directory: string;
let db: typeof import("@/db").db;
let databaseClient: typeof import("@/db").databaseClient;
let auth: typeof import("@/lib/auth").auth;
let resetUserPassword: typeof import("./actions").resetUserPassword;
let setUserDisabled: typeof import("./actions").setUserDisabled;
let adminId: string;
let studentId: string;
let adminHeaders: Headers;
let studentHeaders: Headers;

async function authenticate(path: "sign-up" | "sign-in", email: string, password: string) {
  return auth.handler(new Request(`http://localhost:3000/api/auth/${path}/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:3000" },
    body: JSON.stringify({ email, name: email.split("@")[0], password }),
  }));
}

async function signUp(email: string) {
  const response = await authenticate("sign-up", email, originalPassword);
  expect(response.ok).toBe(true);
  const data = await response.json();
  const cookie = response.headers.getSetCookie()[0].split(";")[0];
  return { id: data.user.id as string, headers: new Headers({ cookie }) };
}

function resetForm(password: string, confirmation = password) {
  const form = new FormData();
  form.set("newPassword", password);
  form.set("confirmPassword", confirmation);
  return form;
}

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "robotics-user-actions-"));
  vi.stubEnv("DATABASE_URL", `file:${join(directory, "test.db")}`);
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("BOOTSTRAP_ADMIN_EMAILS", adminEmail);
  ({ db, databaseClient } = await import("@/db"));
  await migrate(db, { migrationsFolder: "drizzle" });
  ({ auth } = await import("@/lib/auth"));
  ({ resetUserPassword, setUserDisabled } = await import("./actions"));

  ({ id: adminId, headers: adminHeaders } = await signUp(adminEmail));
  ({ id: studentId, headers: studentHeaders } = await signUp(studentEmail));
  await db.update(user).set({ accessStatus: "approved" }).where(eq(user.id, studentId));
});

afterAll(async () => {
  databaseClient?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

describe("admin user actions", () => {
  it("rejects anonymous and student requests and prevents an admin from disabling their own account", async () => {
    requestHeaders.mockResolvedValue(new Headers());
    expect(await resetUserPassword(studentId, null, resetForm(newPassword))).toHaveProperty("error");

    requestHeaders.mockResolvedValue(studentHeaders);
    expect(await resetUserPassword(adminId, null, resetForm(newPassword))).toHaveProperty("error");
    expect(await setUserDisabled(adminId, true)).toHaveProperty("error");

    requestHeaders.mockResolvedValue(adminHeaders);
    expect(await setUserDisabled(adminId, true)).toHaveProperty("error");
  });

  it("replaces the old password and revokes the user's sessions", async () => {
    requestHeaders.mockResolvedValue(adminHeaders);
    expect(await resetUserPassword(studentId, null, resetForm("short"))).toHaveProperty("error");
    expect(await resetUserPassword(studentId, null, resetForm(newPassword, originalPassword))).toHaveProperty("error");
    expect(await resetUserPassword(studentId, null, resetForm(newPassword))).toEqual({ success: true });
    expect(await auth.api.getSession({ headers: studentHeaders })).toBeNull();
    expect((await authenticate("sign-in", studentEmail, originalPassword)).status).toBe(401);
    expect((await authenticate("sign-in", studentEmail, newPassword)).ok).toBe(true);
    expect(await auth.api.getSession({ headers: adminHeaders })).not.toBeNull();
  });

  it("blocks sign-in while disabled and retains the student's saved progress on re-enable", async () => {
    const { id, headers } = await signUp("learner@example.test");
    await db.update(user).set({ accessStatus: "approved" }).where(eq(user.id, id));
    const progress = createDefaultProgress();
    progress.profile.totalXp = 100;
    await db.insert(userProgress).values({ userId: id, document: progress });

    requestHeaders.mockResolvedValue(adminHeaders);
    expect(await setUserDisabled(id, true)).toEqual({ success: true });
    expect(await auth.api.getSession({ headers })).toBeNull();
    expect((await authenticate("sign-in", "learner@example.test", originalPassword)).status).toBe(403);
    expect(await db.query.user.findFirst({ where: eq(user.id, id) })).toMatchObject({ accessStatus: "disabled" });
    expect(await setUserDisabled(id, false)).toEqual({ success: true });
    expect((await authenticate("sign-in", "learner@example.test", originalPassword)).ok).toBe(true);
    expect(await db.query.userProgress.findFirst({ where: eq(userProgress.userId, id) })).toMatchObject({ document: progress });
  });
});
