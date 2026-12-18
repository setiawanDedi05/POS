type RequestFrame = (callback: () => void) => number;
type CancelFrame = (id: number) => void;

// Two frames let the loading state paint before synchronous SQLite/render work starts.
export function afterPaint(
  run: () => void,
  requestFrame: RequestFrame,
  cancelFrame: CancelFrame,
): () => void {
  let active = true;
  let frame = requestFrame(() => {
    if (active) {
      frame = requestFrame(() => {
        if (active) {
          run();
        }
      });
    }
  });
  return () => {
    active = false;
    cancelFrame(frame);
  };
}
