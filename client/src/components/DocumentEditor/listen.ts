import type { DocumentListenEvents, DocumentSocket } from "@/schema/document.types";

export type DocumentHandlers = { [E in keyof DocumentListenEvents]?: DocumentListenEvents[E] };

// Adds the handlers to the socket; the returned cleanup removes exactly those again.
export default function listen(socket: DocumentSocket, handlers: DocumentHandlers) {
  const entries = Object.entries(handlers) as Array<[keyof DocumentListenEvents, never]>;
  entries.forEach(([event, fn]) => socket.on(event, fn));
  return () => entries.forEach(([event, fn]) => socket.off(event, fn));
}
