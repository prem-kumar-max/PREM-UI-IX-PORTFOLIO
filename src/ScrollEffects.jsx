import React from "react";

export function ScrollProgress() {
  return (
    <div className="scroll-progress" aria-hidden="true">
      <span />
    </div>
  );
}

const signalPhrases = [
  "Product & interface design",
  "Responsive web experiences",
  "Visual storytelling",
  "Front-end development",
  "Design systems",
];

function SignalGroup() {
  return (
    <div className="signal-group">
      {signalPhrases.map((phrase) => (
        <span className="signal-item" key={phrase}>
          {phrase}
          <i aria-hidden="true" />
        </span>
      ))}
    </div>
  );
}

export function SignalBand() {
  return (
    <div className="signal-band" data-signal aria-hidden="true">
      <div className="signal-track">
        <SignalGroup />
        <SignalGroup />
      </div>
    </div>
  );
}
