export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const GAP = 8;

/** Below the anchor and centered on it; flips above when there is more room, and stays inside the viewport. */
export function place(anchor: Box, width: number, height: number, vw: number, vh: number) {
  const below = anchor.top + anchor.height + GAP;
  const above = anchor.top - GAP - height;
  const flip = below + height > vh - GAP && anchor.top > vh - (anchor.top + anchor.height);
  const clamp = (value: number, max: number) => Math.max(GAP, Math.min(value, max - GAP));
  return {
    x: clamp(anchor.left + anchor.width / 2 - width / 2, vw - width),
    y: clamp(flip ? above : below, vh - height),
    side: flip ? "top" : "bottom",
  };
}
