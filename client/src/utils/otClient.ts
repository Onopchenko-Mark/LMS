import Delta from "quill-delta";

// Sends a change based on server version `version`.
export type SendChange = (version: number, change: Delta) => void;

// The client half of the document protocol: at most one change awaits the server's ack (inflight),
// edits made meanwhile wait in buffer, and remote changes are transformed past both. `doc` is the
// server copy at `version`, without this client's unacknowledged edits.
export class OtClient {
  inflight: Delta | null = null;
  buffer: Delta | null = null;
  // Called when the last pending change is acknowledged.
  idle?: () => void;

  constructor(public version: number, public doc: Delta, private send: SendChange) {}

  local(change: Delta) {
    if (this.inflight) this.buffer = this.buffer ? this.buffer.compose(change) : change;
    else this.send(this.version, (this.inflight = change));
  }

  ack(version: number) {
    if (!this.inflight) return;
    this.version = version;
    this.doc = this.doc.compose(this.inflight);
    this.inflight = this.buffer;
    this.buffer = null;
    if (this.inflight) this.send(this.version, this.inflight);
    else this.idle?.();
  }

  // Returns the change to apply to the editor; rebases pending local changes after it.
  remote(version: number, change: Delta): Delta {
    this.version = version;
    this.doc = this.doc.compose(change);
    let incoming = change;
    for (const key of ["inflight", "buffer"] as const) {
      const mine = this[key];
      if (!mine) continue;
      this[key] = incoming.transform(mine, true);
      incoming = mine.transform(incoming, false);
    }
    return incoming;
  }

  // Starts over from the server copy `doc` (rejoin after a reconnect, or a resync): unacknowledged
  // edits are rebased onto it and sent again. Returns the contents the editor should show. (A change
  // the server applied but whose ack was lost in the drop is sent twice; that window is tiny.)
  // keep = false drops them instead (the server refused the inflight change).
  reset(version: number, doc: Delta, keep = true): Delta {
    const pending = !keep ? null : this.inflight && this.buffer ? this.inflight.compose(this.buffer) : this.inflight ?? this.buffer;
    const rebased = pending && this.doc.diff(doc).transform(pending, true);
    this.version = version;
    this.doc = doc;
    this.inflight = this.buffer = null;
    if (!rebased?.ops.length) return doc;
    this.local(rebased);
    return doc.compose(rebased);
  }
}
