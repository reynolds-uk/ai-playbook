// The Claude plugin is installed on its own, so it carries a copy of the software.
// `npm run sync` makes the copy. `npm test` fails if the two have drifted apart.
import { cpSync, rmSync } from "node:fs";

const from = new URL("../follow-the-hours/", import.meta.url);
const to = new URL("../plugins/ai-playbook/follow-the-hours/", import.meta.url);
export const COPIED = ["rules.mjs", "format.mjs", "cli.mjs", "mcp.mjs", "LICENSE", "examples/1-the-plan.json", "examples/2-ninety-days.json", "examples/3-six-months.json"];

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  rmSync(to, { recursive: true, force: true });
  for (const f of COPIED) cpSync(new URL(f, from), new URL(f, to));
  console.log(`Copied ${COPIED.length} files into the plugin.`);
}
