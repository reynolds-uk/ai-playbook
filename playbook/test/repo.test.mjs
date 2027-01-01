// Things that have gone wrong in this repository before, or would be embarrassing if they did.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { COPIED } from "../../scripts/sync.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const text = (f) => readFileSync(join(root, f), "utf8");
const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" }).trim().split("\n");

test("the plugin's copy of the software is the same as the original", () => {
  for (const f of COPIED) assert.equal(text(`plugins/ai-playbook/playbook/${f}`), text(`playbook/${f}`), `${f} has drifted. Run: npm run sync`);
});

test("every version number agrees", () => {
  const plugin = JSON.parse(text("plugins/ai-playbook/.claude-plugin/plugin.json")).version;
  const market = JSON.parse(text(".claude-plugin/marketplace.json")).plugins[0].version;
  assert.equal(market, plugin);
  assert.ok(text("CHANGELOG.md").includes(`## v${plugin.split(".").slice(0, 2).join(".")} `), "the changelog has no section for this version, so the release would have no notes");
  const rules = text("playbook/core.mjs").match(/VERSION = "([^"]+)"/)[1];
  assert.equal(JSON.parse(text("package.json")).version, rules);
});

test("the citation file names the version people will get", () => {
  const plugin = JSON.parse(text("plugins/ai-playbook/.claude-plugin/plugin.json")).version;
  assert.match(text("CITATION.cff"), new RegExp(`^version: ${plugin.replaceAll(".", "\\.")}$`, "m"));
});

test("every link between files goes somewhere", () => {
  const broken = [];
  for (const f of tracked.filter((f) => f.endsWith(".md") && !f.includes("/evals/"))) {
    for (const [, href] of text(f).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      const path = normalize(join(root, dirname(f), decodeURIComponent(href.split("#")[0])));
      if (!existsSync(path)) broken.push(`${f} -> ${href}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("every skill has a page in the register", () => {
  const register = text("plugins/ai-playbook/REGISTER.md");
  for (const f of tracked.filter((f) => /\/skills\/[^/]+\/SKILL\.md$/.test(f))) {
    const name = f.split("/").at(-2);
    assert.ok(register.includes(`(\`${name}\`)`), `${name} has no register page`);
  }
});

test("the README describes everything the rules can find, in order", () => {
  const src = text("playbook/core.mjs");
  const order = [...src.match(/const FLAGS = \[([^\]]+)\]/)[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
  const said = [...text("playbook/README.md").split("## What it looks out for")[1].split("\n## ")[0].matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]);
  assert.deepEqual(said, order);
});

test("the plugin's tools are the ones the server has, and the ones the cases may use", () => {
  const server = [...text("playbook/mcp.mjs").matchAll(/^ {2}tool\("([a-z_]+)"/gm)].map((m) => m[1]);
  const allowed = [...JSON.parse(text("package.json")).scripts.eval.matchAll(/playbook_playbook__([a-z_]+)/g)].map((m) => m[1]);
  assert.deepEqual(allowed.sort(), server.sort());
});

test("nothing still points at the tool this one replaced", () => {
  const old = tracked.filter((f) => existsSync(join(root, f)) && /\.(md|mjs|json|yml|csv)$/.test(f) && !["CHANGELOG.md", "playbook/test/repo.test.mjs", "plugins/ai-playbook/REGISTER.md"].includes(f)).filter((f) => /follow[ -]the[ -]hours/i.test(text(f)));
  assert.deepEqual(old, []);
});
