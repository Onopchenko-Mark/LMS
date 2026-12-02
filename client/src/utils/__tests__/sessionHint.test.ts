import { SESSION_HINT_SCRIPT, writeSessionHint } from "../sessionHint";

const KEY = "lms.sessionHint";
const runScript = () => new Function(SESSION_HINT_SCRIPT)();

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.session;
  jest.restoreAllMocks();
});

describe("session hint", () => {
  it("writeSessionHint(true) stores a timestamp", () => {
    writeSessionHint(true);
    expect(Math.abs(Number(localStorage.getItem(KEY)) - Date.now())).toBeLessThan(1000);
  });

  it("writeSessionHint(false) removes the key and the html attribute", () => {
    localStorage.setItem(KEY, String(Date.now()));
    document.documentElement.dataset.session = "1";
    writeSessionHint(false);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(document.documentElement.dataset.session).toBeUndefined();
  });

  it("the head script marks a fresh hint", () => {
    localStorage.setItem(KEY, String(Date.now()));
    runScript();
    expect(document.documentElement.dataset.session).toBe("1");
  });

  it("the head script ignores a missing or expired hint", () => {
    runScript();
    expect(document.documentElement.dataset.session).toBeUndefined();
    localStorage.setItem(KEY, String(Date.now() - 25 * 60 * 60 * 1000));
    runScript();
    expect(document.documentElement.dataset.session).toBeUndefined();
  });

  it("storage errors are swallowed", () => {
    const fail = () => {
      throw new Error("blocked");
    };
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(fail);
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(fail);
    expect(runScript).not.toThrow();
    expect(() => writeSessionHint(true)).not.toThrow();
  });
});
