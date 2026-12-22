import { blockIcon, blockName } from "../../f1/blocks.js";

// Shared parts of the F1 blocks.
export function Problem({ block, text }) {
  const Icon = blockIcon(block);
  return (
    <div className="f1 f1-problem">
      <span className="tile-icon"><Icon size={22} /></span>
      <span className="tile-text"><span className="tile-name">{blockName(block)}</span><span className="tile-status">{text}</span></span>
    </div>
  );
}

export const Stale = ({ status }) => status === "stale" && <p className="f1-note">Bijwerken lukte niet; dit is de laatst bekende stand.</p>;

export const Head = ({ title, sub, children }) => (
  <div className="f1-head">
    <span className="f1-title"><strong>{title}</strong>{sub && <span>{sub}</span>}</span>
    {children}
  </div>
);
