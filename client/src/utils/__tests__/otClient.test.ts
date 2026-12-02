import Delta from "quill-delta";
import { OtClient } from "../otClient";

const text = (d: Delta) => d.ops.map((op) => (typeof op.insert === "string" ? op.insert : "")).join("");

// Clients around a tiny server that mirrors apply() in server/src/features/documents/docState.js.
// Each client has a queue of sends to the server and a queue of messages (acks, remote changes) back.
function network(start: string, n: number) {
  const server = { doc: new Delta().insert(start), version: 0, history: [] as Delta[] };
  const clients = Array.from({ length: n }, () => {
    const c = { doc: new Delta().insert(start), sends: [] as Array<[number, Delta]>, inbox: [] as Array<() => void> } as {
      doc: Delta; sends: Array<[number, Delta]>; inbox: Array<() => void>; ot: OtClient;
    };
    c.ot = new OtClient(0, new Delta().insert(start), (version, change) => c.sends.push([version, change]));
    return c;
  });
  type Client = (typeof clients)[number];
  const edit = (c: Client, change: Delta) => {
    c.doc = c.doc.compose(change);
    c.ot.local(change);
  };
  // The server takes c's oldest send: acks c, relays the transformed change to the others.
  const deliver = (c: Client) => {
    const [version, change] = c.sends.shift()!;
    let op = change;
    for (const done of server.history.slice(version)) op = done.transform(op, true);
    server.doc = server.doc.compose(op);
    server.history.push(op);
    const v = ++server.version;
    for (const o of clients)
      o.inbox.push(o === c ? () => o.ot.ack(v) : () => (o.doc = o.doc.compose(o.ot.remote(v, op))));
  };
  const receive = (c: Client) => c.inbox.shift()!();
  const settle = () => {
    while (clients.some((c) => c.sends.length || c.inbox.length))
      for (const c of clients) {
        while (c.sends.length) deliver(c);
        while (c.inbox.length) receive(c);
      }
  };
  const texts = () => [text(server.doc), ...clients.map((c) => text(c.doc))];
  return { server, clients, edit, deliver, receive, settle, texts };
}

describe("OtClient", () => {
  it("orders concurrent inserts at one index by which change the server took first", () => {
    for (const [order, want] of [[[0, 1], "abX\n"], [[1, 0], "baX\n"]] as const) {
      const net = network("X\n", 2);
      const [a, b] = net.clients;
      net.edit(a, new Delta().insert("a"));
      net.edit(b, new Delta().insert("b"));
      order.forEach((i) => net.deliver(net.clients[i]));
      net.settle();
      expect(net.texts()).toEqual([want, want, want]);
    }
  });

  it("keeps an edit at its place when another lands before it in flight", () => {
    const start = "x".repeat(120) + "\n";
    const net = network(start, 2);
    const [a, b] = net.clients;
    net.edit(a, new Delta().retain(100).insert("a"));
    net.edit(b, new Delta().retain(10).insert("b"));
    net.deliver(b);
    net.deliver(a);
    net.settle();
    const [server, ...rest] = net.texts();
    expect(rest).toEqual([server, server]);
    expect(server.indexOf("a")).toBe(101);
    expect(server.indexOf("b")).toBe(10);
  });

  it("sends one change at a time and composes edits made while waiting for the ack", () => {
    const net = network("\n", 2);
    const [a] = net.clients;
    const idle = jest.fn();
    a.ot.idle = idle;
    ["1", "2", "3"].forEach((ch, i) => net.edit(a, new Delta().retain(i).insert(ch)));
    expect(a.sends).toHaveLength(1);
    net.deliver(a);
    net.receive(a);
    expect(a.sends).toEqual([[1, new Delta().retain(1).insert("23")]]);
    expect(idle).not.toHaveBeenCalled();
    net.settle();
    expect(idle).toHaveBeenCalledTimes(1);
    expect(net.texts()).toEqual(["123\n", "123\n", "123\n"]);
  });

  it("does not delete twice when two clients delete the same range", () => {
    const net = network("abcdef\n", 2);
    net.clients.forEach((c) => net.edit(c, new Delta().retain(1).delete(2)));
    net.settle();
    expect(net.texts()).toEqual(["adef\n", "adef\n", "adef\n"]);
  });

  it("reset rebases unacknowledged edits onto the server copy and sends them again", () => {
    const send = jest.fn();
    const ot = new OtClient(2, new Delta().insert("AB\n"), send);
    ot.local(new Delta().retain(1).insert("x"));
    ot.local(new Delta().retain(2).insert("z"));
    send.mockClear();
    const shown = ot.reset(5, new Delta().insert("ABy\n"));
    expect(text(shown)).toBe("AxzBy\n");
    expect(send).toHaveBeenCalledWith(5, new Delta().retain(1).insert("xz"));
    expect([ot.version, ot.inflight, ot.buffer]).toEqual([5, new Delta().retain(1).insert("xz"), null]);
  });

  it("reset without pending edits shows the server copy and sends nothing", () => {
    const send = jest.fn();
    const ot = new OtClient(2, new Delta().insert("AB\n"), send);
    const server = new Delta().insert("ABy\n");
    expect(ot.reset(7, server)).toBe(server);
    expect(send).not.toHaveBeenCalled();
    expect([ot.version, ot.inflight, ot.buffer]).toEqual([7, null, null]);
  });

  it("reset with keep = false drops the pending edits (a refused change)", () => {
    const send = jest.fn();
    const ot = new OtClient(2, new Delta().insert("AB\n"), send);
    ot.local(new Delta().insert("x"));
    ot.local(new Delta().insert("y"));
    send.mockClear();
    const server = new Delta().insert("AB\n");
    expect(ot.reset(2, server, false)).toBe(server);
    expect(send).not.toHaveBeenCalled();
    expect([ot.version, ot.inflight, ot.buffer]).toEqual([2, null, null]);
  });

  it("converges under random edits and delivery orders", () => {
    let seed = 42; // mulberry32, fixed seed
    const random = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const pick = (n: number) => Math.floor(random() * n);
    const net = network("start\n", 3);
    for (let round = 0; round < 200; round++) {
      const c = net.clients[pick(3)];
      const action = pick(3);
      if (action === 0) {
        const length = c.doc.length();
        if (length > 1 && random() < 0.3) net.edit(c, new Delta().retain(pick(length - 1)).delete(1));
        else net.edit(c, new Delta().retain(pick(length)).insert("abc"[pick(3)]));
      } else if (action === 1 && c.sends.length) net.deliver(c);
      else if (c.inbox.length) net.receive(c);
    }
    net.settle();
    const [server, ...rest] = net.texts();
    expect(rest).toEqual([server, server, server]);
  });
});
