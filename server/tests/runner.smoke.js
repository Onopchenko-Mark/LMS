// Real execution on a Piston at PISTON_URL with the runtimes installed (`npm run runner:install`);
// run by the CI "runner" job, not by `npm test`. Programs are built as the run route builds them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProgram, runProgram } from "../src/features/exercises/runner.service.js";

const EXERCISES = {
  javascript: {
    starterCode: "function add(a, b) { return a + b; }",
    testingCode: 'if (add(2, 3) !== 5) throw new Error("add failed");\nconsole.log("all tests passed");',
  },
  python: {
    starterCode: "def add(a, b):\n    return a + b",
    testingCode: 'assert add(2, 3) == 5, "add failed"\nprint("all tests passed")',
  },
  // Source-file mode runs the first class, so the starter holds main and calls the tests.
  java: {
    starterCode: "public class Main {\n  static int add(int a, int b) { return a + b; }\n  public static void main(String[] args) { Tests.run(); }\n}",
    testingCode: 'class Tests {\n  static void run() {\n    if (Main.add(2, 3) != 5) throw new AssertionError("add failed");\n    System.out.println("all tests passed");\n  }\n}',
  },
};

for (const [language, exercise] of Object.entries(EXERCISES))
  test(`${language}: starter code passes the tests`, async () => {
    const result = await runProgram(language, buildProgram(exercise, "starterCode", exercise.starterCode));
    assert.deepEqual([result.ok, result.output.trim()], [true, "all tests passed"], JSON.stringify(result));
  });

test("java: a compile error fails with the compiler's message", async () => {
  const result = await runProgram("java", buildProgram(EXERCISES.java, "starterCode", "public class Main { int x = ; }"));
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.match(result.output, /error/, JSON.stringify(result));
});
