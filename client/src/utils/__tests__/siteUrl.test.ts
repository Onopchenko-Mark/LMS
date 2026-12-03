import { siteOrigin } from "../siteUrl";

describe("siteOrigin", () => {
  it("uses NEXT_PUBLIC_SITE_URL's origin when it is set", () => {
    expect(siteOrigin("https://example.com/path/", "https://api.coursenest.dev")).toBe("https://example.com");
  });

  it("drops the api. label from the API's host", () => {
    expect(siteOrigin(undefined, "https://api.coursenest.dev")).toBe("https://coursenest.dev");
    expect(siteOrigin("", "http://api.lms.test:8080")).toBe("http://lms.test:8080");
  });

  it("falls back to localhost for any other API", () => {
    expect(siteOrigin(undefined, "http://localhost:8080")).toBe("http://localhost:3000");
    expect(siteOrigin()).toBe("http://localhost:3000");
  });
});
