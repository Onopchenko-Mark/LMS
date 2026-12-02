// Images are stored inline (base64) in the document. Keep in sync with SOCKET_OPTIONS in
// server/src/features/documents/documents.socket.js (4 MiB), which must stay above MAX_DOCUMENT_BYTES.
export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 3 * 1024 * 1024;
export const TOO_LARGE_FOR_IMAGE = "This document is too large to add this image. Remove an image first.";

// UTF-8 size of a delta as Socket.IO sends it.
export const deltaBytes = (delta: { ops: unknown[] }) => new Blob([JSON.stringify(delta)]).size;

// Size a file takes once inlined as a data URI (base64 plus the "data:<type>;base64," prefix).
const encodedBytes = (fileBytes: number) => Math.ceil(fileBytes / 3) * 4 + 64;

// Why images of these sizes cannot go into a document of documentBytes, or null if they can.
export function imageRejection(fileSizes: number[], documentBytes: number): string | null {
  if (fileSizes.some((size) => size > MAX_IMAGE_BYTES)) return "Images must be 1 MB or smaller. Use a smaller or resized image.";
  const added = fileSizes.reduce((sum, size) => sum + encodedBytes(size), 0);
  return documentBytes + added > MAX_DOCUMENT_BYTES ? TOO_LARGE_FOR_IMAGE : null;
}
