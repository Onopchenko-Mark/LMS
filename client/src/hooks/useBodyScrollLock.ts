import { useEffect } from "react";

// Number of mounted components that want the page locked, and the body's inline
// overflow from before the first lock, restored when the last one unmounts.
let locks = 0;
let savedOverflow = "";

// Stops the page behind an overlay from scrolling while the calling component is mounted
export default function useBodyScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    if (locks++ === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    return () => {
      if (--locks === 0) document.body.style.overflow = savedOverflow;
    };
  }, [active]);
}
