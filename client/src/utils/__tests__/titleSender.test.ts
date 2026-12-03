import { createTitleSender } from "../titleSender";

describe("createTitleSender", () => {
  const setup = () => {
    const sent: string[] = [];
    const settles: Array<() => void> = [];
    const sendTitle = createTitleSender((title, settled) => {
      sent.push(title);
      settles.push(settled);
    });
    return { sent, settles, sendTitle };
  };

  it("sends the first title at once and only the latest pending one after it settles", () => {
    const { sent, settles, sendTitle } = setup();
    sendTitle("a");
    expect(sent).toEqual(["a"]);
    sendTitle("ab");
    sendTitle("abc");
    expect(sent).toEqual(["a"]);
    settles[0]();
    expect(sent).toEqual(["a", "abc"]);
  });

  it("sends nothing more once all settled, and sends at once again after that", () => {
    const { sent, settles, sendTitle } = setup();
    sendTitle("a");
    settles[0]();
    expect(sent).toEqual(["a"]);
    sendTitle("b");
    expect(sent).toEqual(["a", "b"]);
  });
});
