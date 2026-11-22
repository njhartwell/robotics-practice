import { RobotMarker } from "./RobotMarker";
import { DiagramArrow, LessonIllustration } from "./LessonIllustration";

export function HardwareIllustration({
  device,
}: {
  device: "motor" | "encoder" | "gyro" | "camera" | "loop";
}) {
  switch (device) {
    case "motor":
      return (
        <LessonIllustration
          label="The robot computer sends a command to the motor controller. The controller powers a motor to turn a wheel."
          caption="The computer sends instructions. The motor controller uses power from the battery to turn the wheel."
        >
          <g className="fill-surface stroke-border" strokeWidth="2">
            <rect x="14" y="47" width="89" height="64" rx="8" />
            <rect x="155" y="47" width="93" height="64" rx="8" />
            <rect x="302" y="55" width="53" height="48" rx="6" />
          </g>
          <g textAnchor="middle" className="fill-current" fontWeight="600">
            <text x="58" y="75">Robot</text>
            <text x="58" y="93">computer</text>
            <text x="202" y="75">Motor</text>
            <text x="202" y="93">controller</text>
            <text x="328" y="84">Motor</text>
          </g>
          <DiagramArrow from={[108, 79]} to={[149, 79]} />
          <DiagramArrow from={[255, 79]} to={[296, 79]} />
          <path d="M355 79h14" className="stroke-muted" strokeWidth="4" />
          <rect x="369" y="52" width="15" height="54" rx="6" className="fill-muted" />
          <text x="128" y="133" textAnchor="middle" className="fill-muted" fontSize="12">Command</text>
          <text x="275" y="133" textAnchor="middle" className="fill-muted" fontSize="12">Power</text>
          <text x="364" y="133" textAnchor="middle" className="fill-muted" fontSize="12">Wheel</text>
        </LessonIllustration>
      );
    case "encoder":
      return (
        <LessonIllustration
          label="A wheel turns halfway. With 100 counts per full turn, the encoder adds 50 counts."
          caption="A mark on the wheel helps you see the half turn. The encoder reports how much the shaft turned."
        >
          <g className="fill-surface stroke-muted" strokeWidth="3">
            <circle cx="93" cy="72" r="38" />
            <circle cx="307" cy="72" r="38" />
          </g>
          <path d="M93 72V38M307 72v34" className="stroke-primary" strokeWidth="4" strokeLinecap="round" />
          <circle cx="93" cy="72" r="5" className="fill-muted" />
          <circle cx="307" cy="72" r="5" className="fill-muted" />
          <DiagramArrow from={[149, 72]} to={[251, 72]} />
          <g textAnchor="middle" className="fill-current">
            <text x="200" y="61">Half turn</text>
            <text x="93" y="136">0 counts</text>
            <text x="307" y="136">50 counts</text>
          </g>
        </LessonIllustration>
      );
    case "gyro":
      return (
        <LessonIllustration
          label="The robot starts facing right at zero degrees and turns counterclockwise to face up at 90 degrees."
          caption="A quarter turn is 90°. These two drawings show the same robot facing different directions."
        >
          <g className="fill-none stroke-border" strokeWidth="2">
            <circle cx="93" cy="72" r="36" />
            <circle cx="307" cy="72" r="36" />
          </g>
          <RobotMarker x={93} y={72} heading={0} />
          <RobotMarker x={307} y={72} heading={90} />
          <DiagramArrow from={[146, 72]} to={[254, 72]} />
          <g textAnchor="middle" className="fill-current">
            <text x="200" y="61">Quarter turn</text>
            <text x="93" y="136">0° heading</text>
            <text x="307" y="136">90° heading</text>
          </g>
        </LessonIllustration>
      );
    case "camera":
      return (
        <LessonIllustration
          label="A camera on the front of a robot sees a square AprilTag within its viewing area."
          caption="The shaded area shows where the camera can see. The small pattern represents a tag, a marker with a known place on the field."
        >
          <path d="M101 80L353 23V137Z" className="fill-primary/10 stroke-primary" strokeWidth="1.5" strokeDasharray="4 4" />
          <rect x="26" y="57" width="73" height="46" rx="8" className="fill-surface stroke-muted" strokeWidth="2" />
          <circle cx="101" cy="80" r="8" className="fill-primary" />
          <rect x="296" y="56" width="48" height="48" className="fill-foreground" />
          <rect x="303" y="63" width="34" height="34" className="fill-surface" />
          <path d="M308 68h12v7h10v7h-10v10h-12V81h6v-6h-6z" className="fill-foreground" />
          <g textAnchor="middle" className="fill-current">
            <text x="62" y="132">Camera</text>
            <text x="320" y="132">AprilTag</text>
          </g>
        </LessonIllustration>
      );
    case "loop":
      return (
        <LessonIllustration
          label="The program compares a measured position with a goal, commands a motor, and the encoder reports the new position back to the program."
          caption="A feedback loop uses each new reading to decide the next command."
        >
          <g className="fill-surface stroke-border" strokeWidth="2">
            <rect x="12" y="38" width="104" height="48" rx="8" />
            <rect x="150" y="38" width="100" height="48" rx="8" />
            <rect x="284" y="38" width="104" height="48" rx="8" />
          </g>
          <g textAnchor="middle" className="fill-current" fontWeight="600">
            <text x="64" y="67">Program</text>
            <text x="200" y="67">Motor</text>
            <text x="336" y="67">Encoder</text>
          </g>
          <DiagramArrow from={[120, 62]} to={[145, 62]} />
          <DiagramArrow from={[254, 62]} to={[279, 62]} />
          <path d="M336 86v38H64v-17" className="fill-none stroke-primary" strokeWidth="2.5" strokeLinejoin="round" />
          <DiagramArrow from={[64, 107]} to={[64, 91]} />
          <text x="200" y="145" textAnchor="middle" className="fill-muted">New measurement</text>
        </LessonIllustration>
      );
  }
}
