// The code editor loads Monaco's AMD build from /monaco/vs (see EditorPanel.tsx), so copy the
// installed monaco-editor into public/ before every dev server and build. Its .d.ts files are
// left out: the browser does not need them and tsc would pick them up.
import { cpSync, rmSync } from "node:fs";

rmSync("public/monaco", { recursive: true, force: true });
cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", {
  recursive: true,
  filter: (path) => !path.endsWith(".d.ts"),
});
