// Sends title edits one at a time: while one is in flight, later edits only replace the
// pending value, and the latest one goes out when the in-flight send settles.
export function createTitleSender(send: (title: string, settled: () => void) => void) {
  let inFlight = false;
  let pending: string | null = null;
  const flush = () => {
    if (inFlight || pending === null) return;
    const title = pending;
    pending = null;
    inFlight = true;
    send(title, () => {
      inFlight = false;
      flush();
    });
  };
  return (title: string) => {
    pending = title;
    flush();
  };
}
