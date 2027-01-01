// The Claude plugin is installed on its own, so it carries a copy of the software.
// `npm run sync` makes the copy. `npm test` fails if the two have drifted apart.
import { cpSync, rmSync } from "node:fs";

const from = new URL("../playbook/", import.meta.url);
const to = new URL("../plugins/ai-playbook/playbook/", import.meta.url);
export const COPIED = ["app.mjs", "assistant.mjs", "cli.mjs", "core.mjs", "example.mjs", "logo.mjs", "mcp.mjs", "pages.mjs", "room.mjs", "screen.mjs", "sort.mjs", "store.mjs", "room.html", "fonts.css", "FONTS", "LICENSE", "NOTICE"];

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  rmSync(to, { recursive: true, force: true });
  for (const f of COPIED) cpSync(new URL(f, from), new URL(f, to));
  console.log(`Copied ${COPIED.length} files into the plugin.`);
}
