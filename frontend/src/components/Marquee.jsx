const LINES = [
  'Think like an attacker',
  'Build like a defender',
  'Trust nothing, verify everything',
  'Every packet tells a story',
  'Stay curious, stay legal',
  'Root access starts with patience',
  'Sleep well, your logs are on',
];

// The list is rendered twice so the loop has no visible seam.
export default function Marquee() {
  return (
    <div className="marquee">
      {[false, true].map((copy) => (
        <ul key={String(copy)} aria-hidden={copy || undefined}>
          {LINES.map((line) => <li key={line}>{line}</li>)}
        </ul>
      ))}
    </div>
  );
}
