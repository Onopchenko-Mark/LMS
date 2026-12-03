import { RefObject } from "react";
import type { Caret } from "./useCarets";

// The carets drawn over the editor (styles in TextEditorStyling.css): a 2px bar with a name tag.
const CursorsLayer = ({ carets, layerRef }: { carets: Caret[]; layerRef: RefObject<HTMLDivElement | null> }) => (
  <div className="cursors-layer" ref={layerRef}>
    {carets.map(({ key, label, color, own, top, left, height }) => (
      <div key={key} className={own ? "cursor-indicator own" : "cursor-indicator"} style={{ backgroundColor: color, top, left, height }}>
        <div className="cursor-label" style={{ backgroundColor: color }}>
          {label}
        </div>
      </div>
    ))}
  </div>
);

export default CursorsLayer;
