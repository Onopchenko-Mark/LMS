import { useEffect, useState } from "react";
import type { DocumentCursor, DocumentSocket, DocumentUser } from "@/schema/document.types";
import listen from "./listen";

// The other users in the document and their cursors; this user (in any tab) is left out.
export default function usePresence(socket: DocumentSocket | null, userId: string | null) {
  const [activeUsers, setActiveUsers] = useState<DocumentUser[]>([]);
  const [cursors, setCursors] = useState<DocumentCursor[]>([]);

  useEffect(() => {
    if (!socket || !userId) return;
    const others = <T extends DocumentUser>(list: T[]) => list.filter((u) => u.userId !== userId);
    return listen(socket, {
      "active-users": (users) => setActiveUsers(others(users)),
      "receive-cursors": (list) => setCursors(others(list)),
    });
  }, [socket, userId]);

  return { activeUsers, cursors };
}
