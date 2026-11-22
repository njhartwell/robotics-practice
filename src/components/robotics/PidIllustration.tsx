import { LessonIllustration } from "./LessonIllustration";

export function PidIllustration({ term }: { term: "p" | "i" | "d" }) {
  switch (term) {
    case "p":
      return (
        <LessonIllustration
          label="Bar chart showing two push units for one centimeter of error and four push units for two centimeters of error."
          caption="The rule uses 2 push units per centimeter. Double the error, and the push doubles."
        >
          <g className="fill-current" textAnchor="end">
            <text x="107" y="65">1 cm error</text>
            <text x="107" y="117">2 cm error</text>
          </g>
          <rect x="122" y="44" width="80" height="30" rx="4" className="fill-primary/35 stroke-primary" />
          <rect x="122" y="96" width="160" height="30" rx="4" className="fill-primary/35 stroke-primary" />
          <g className="fill-current">
            <text x="214" y="65">2 push units</text>
            <text x="294" y="117">4 push units</text>
          </g>
        </LessonIllustration>
      );
    case "i":
      return (
        <LessonIllustration
          label="Three equal rectangles of width one second and height two centimeters. Each rectangle counts for two centimeter-seconds, giving six in total."
          caption="Each rectangle counts for 2 cm × 1 s. Add all three to get 6 centimeter-seconds of total error."
        >
          <path d="M67 21v100h284" className="fill-none stroke-muted" strokeWidth="2" />
          {[68, 158, 248].map((x) => (
            <rect key={x} x={x} y="53" width="90" height="67" className="fill-primary/20 stroke-primary" />
          ))}
          <g className="fill-current" textAnchor="middle">
            <text x="37" y="58">2 cm</text>
            <text x="113" y="90">2 × 1</text>
            <text x="203" y="90">2 × 1</text>
            <text x="293" y="90">2 × 1</text>
            <text x="68" y="146">0 s</text>
            <text x="158" y="146">1 s</text>
            <text x="248" y="146">2 s</text>
            <text x="338" y="146">3 s</text>
          </g>
        </LessonIllustration>
      );
    case "d":
      return (
        <LessonIllustration
          label="Error drops from six centimeters at zero seconds to two centimeters at one second."
          caption="In one second, the error dropped by 4 cm. Its average rate of change was −4 cm per second."
        >
          <path d="M67 21v100h284" className="fill-none stroke-muted" strokeWidth="2" />
          <path d="M116 41h168v62" className="fill-none stroke-muted" strokeDasharray="4 4" />
          <path d="M116 41L284 103" className="fill-none stroke-primary" strokeWidth="3" />
          <g className="fill-primary">
            <circle cx="116" cy="41" r="5" />
            <circle cx="284" cy="103" r="5" />
          </g>
          <g className="fill-current">
            <text x="23" y="46">6 cm</text>
            <text x="23" y="108">2 cm</text>
            <text x="116" y="145" textAnchor="middle">0 s</text>
            <text x="284" y="145" textAnchor="middle">1 s</text>
            <text x="298" y="75">−4 cm</text>
          </g>
        </LessonIllustration>
      );
  }
}
