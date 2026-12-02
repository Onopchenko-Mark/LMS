import { deltaBytes, imageRejection, MAX_DOCUMENT_BYTES, MAX_IMAGE_BYTES, TOO_LARGE_FOR_IMAGE } from "../documentLimits";

describe("deltaBytes", () => {
  it("is the UTF-8 size of the JSON the socket sends", () => {
    const ascii = { ops: [{ insert: "ab\n" }] };
    expect(deltaBytes(ascii)).toBe(JSON.stringify(ascii).length);
    const accented = { ops: [{ insert: "\u00e9" }] };
    expect(deltaBytes(accented)).toBe(JSON.stringify(accented).length + 1);
  });
});

describe("imageRejection", () => {
  it("refuses an image over 1 MB", () => {
    expect(imageRejection([MAX_IMAGE_BYTES + 1], 0)).toMatch(/1 MB or smaller/);
    expect(imageRejection([MAX_IMAGE_BYTES], 0)).toBeNull();
  });

  it("refuses images that would push the document over its limit, counted together", () => {
    expect(imageRejection([500_000], MAX_DOCUMENT_BYTES - 100_000)).toBe(TOO_LARGE_FOR_IMAGE);
    expect(imageRejection([500_000], 1000)).toBeNull();
    expect(imageRejection([900_000, 900_000, 900_000], 1000)).toBe(TOO_LARGE_FOR_IMAGE);
  });

  it("keeps the document limit under the server's 4 MiB socket message limit", () => {
    expect(MAX_DOCUMENT_BYTES).toBeLessThan(4 * 1024 * 1024);
  });
});
