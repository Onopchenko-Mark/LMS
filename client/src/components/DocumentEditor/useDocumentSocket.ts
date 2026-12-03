import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Delta from "quill-delta";
import type { DocumentSocket } from "@/schema/document.types";
import type { OtClient } from "@/utils/otClient";
import { useAuth } from "@/context/AuthContext";

// Longest wait, when leaving, for edits the server has not acknowledged yet before disconnecting.
const LEAVE_TIMEOUT = 2000;
const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL;

// "connecting" until the first connect; "retrying" while socket.io-client retries after a failed
// or dropped connection; "online" while connected.
type Connection = "connecting" | "online" | "retrying";

// The editor's connection (socket is null until it first connects): asks who the user is on every
// connect, sends a signed-out user to /login, and on leave gives the edits still pending in otRef (the editor's OtClient, set by
// useQuillEditor) time to land before disconnecting.
export default function useDocumentSocket() {
  const otRef = useRef<OtClient | null>(null);
  const [socket, setSocket] = useState<DocumentSocket | null>(null);
  const [connection, setConnection] = useState<Connection>("connecting");
  const [userId, setUserId] = useState<string | null>(null);
  const { sessionEnded } = useAuth();

  useEffect(() => {
    if (!serverUrl) return;
    const socket: DocumentSocket = io(serverUrl, { withCredentials: true, path: "/socket.io", transports: ["websocket"] });

    // Asked on every connect: a request sent while a first connection dropped would be lost.
    socket.on("connect", () => {
      setSocket(socket);
      setConnection("online");
      socket.emit("request-user-info");
    });
    // Refused by the server (not signed in) or dropped by it (signed out): no auto-reconnect follows.
    // Otherwise (server unreachable, network lost) the client keeps retrying: say so.
    socket.on("connect_error", () => {
      if (!socket.active) sessionEnded();
      else setConnection("retrying");
    });
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") sessionEnded();
      else if (socket.active) setConnection("retrying");
    });
    socket.on("user-info", ({ id }) => setUserId(id));

    return () => {
      setSocket(null);
      socket.off("user-info");
      // Edits the server has not acknowledged yet get LEAVE_TIMEOUT to land before the disconnect.
      // otRef is not a DOM ref: useQuillEditor sets it, and the latest OtClient is the one wanted.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const ot = otRef.current;
      if (!ot?.inflight || !socket.connected) return void socket.disconnect();
      const timer = setTimeout(() => socket.disconnect(), LEAVE_TIMEOUT);
      ot.idle = () => {
        clearTimeout(timer);
        socket.disconnect();
      };
      // The editor's listeners go with it; keep transforming the pending edits past remote ones.
      socket.on("receive-changes", ({ version, ops }) => ot.remote(version, new Delta(ops)));
    };
  }, [sessionEnded]);

  return { socket, connection, userId, otRef };
}
