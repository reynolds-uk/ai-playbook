import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, mkdirSync, copyFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { answer, call } from "../mcp.mjs";

const CLI = fileURLToPath(new URL("../cli.mjs", import.meta.url));
const EX = fileURLToPath(new URL("../examples/", import.meta.url));
const temp = () => mkdtempSync(join(tmpdir(), "hours-"));
const run = (args, { input = "", cwd = temp() } = {}) => spawnSync(process.execPath, [CLI, ...args], { input, cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1", npm_command: "" } });

test("demo runs with nothing set up", () => {
  const r = run(["demo"]);
  assert.equal(r.status, 0, r.stderr);
  for (const line of ["26 hours a week came back. You can show where none of them went.", "You can show where 9 went.", "You can show where 19 went.", "Hours you can show: 9, now 19."]) assert.ok(r.stdout.includes(line), line);
});

test("check ends with 0, 1 or 2", () => {
  assert.equal(run(["check", EX + "3-six-months.json"]).status, 0);
  assert.equal(run(["check", EX + "3-six-months.json", "--strict"]).status, 1);
  assert.equal(run(["check", EX + "2-ninety-days.json"]).status, 1);
  const missing = run(["check"]);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /hours start/);
  assert.equal(run(["check", EX + "3-six-months.json", "--jsn"]).status, 2);
  assert.equal(run(["nonsense"]).status, 2);
});

test("check --json is JSON", () => {
  const out = JSON.parse(run(["check", EX + "2-ninety-days.json", "--json"]).stdout);
  assert.equal(out.hours.shown, 9);
  assert.equal(out.first.id, "serious-mistake");
});

test("start keeps a record, decide adds a review, page writes it out", () => {
  const cwd = temp();
  const answers = ["Contract renewals", "month", "Sam Lee", "Gathering usage", "30", "six", "6", "2", "", "4", "y", "1", "More renewals", "6", "1", "4000", "Jo Ng", "n", "", "The drafter", "2", "Sam Lee", "n", "n", "n"];
  const s = run(["start"], { cwd, input: answers.join("\n") + "\n" });
  assert.equal(s.status, 0, s.stderr);
  const file = join(cwd, "ai-playbook", "hours", "contract-renewals.json");
  const record = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(record.went[0].money, 4000);
  assert.equal(record.ai.does, "recommend");
  assert.match(s.stdout, /24 hours a month came back\. You can show where 6 went\./);

  const no = run(["decide"], { cwd, input: "1\nn\n" });
  assert.match(no.stdout, /Nothing was written down/);
  assert.equal(JSON.parse(readFileSync(file, "utf8")).reviews.length, 0);

  const d = run(["decide"], { cwd, input: "2\nIT\nSam Lee\nToo early\n\n" });
  assert.equal(d.status, 0, d.stderr);
  const after = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(after.reviews.length, 1);
  assert.equal(after.reviews[0].by, "Sam Lee");
  assert.equal(after.reviews[0].at.shown, 6);

  assert.equal(run(["page"], { cwd }).status, 0);
  assert.match(readFileSync(file.replace(".json", ".md"), "utf8"), /Leave it as it is \| Sam Lee \| Too early/);
});

test("stopping half way saves nothing", () => {
  const cwd = temp();
  assert.equal(run(["start"], { cwd, input: "Renewals\nmonth\n" }).status, 2);
  assert.ok(!existsSync(join(cwd, "ai-playbook")));
});

test("the MCP server speaks the protocol over a pipe and says nothing it shouldn't", () => {
  const msgs = [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "check_hours", arguments: { record: JSON.parse(readFileSync(EX + "2-ninety-days.json", "utf8")) } } },
    { jsonrpc: "2.0", id: 4, method: "resources/list" },
  ];
  const r = run(["mcp"], { input: msgs.map((m) => JSON.stringify(m)).join("\n") + "\nnot json\n" });
  const out = r.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(out.map((m) => m.id), [1, 2, 3, 4, null]);
  assert.equal(out[0].result.protocolVersion, "2025-06-18");
  assert.ok(out[1].result.tools.every((t) => t.annotations.readOnlyHint && t.inputSchema.type === "object"));
  assert.match(out[2].result.content[0].text, /Do this first: A serious mistake in the test/);
  assert.match(out[2].result.content[0].text, /4 hours: somebody said so/);
  assert.equal(out[3].error.code, -32601);
  assert.equal(out[4].error.code, -32700);
});

test("the MCP server stays inside its folder", () => {
  const root = temp();
  const outside = temp();
  writeFileSync(join(outside, "secret.json"), "{}");
  mkdirSync(join(root, "ai-playbook", "hours"), { recursive: true });
  copyFileSync(EX + "3-six-months.json", join(root, "ai-playbook", "hours", "week.json"));
  symlinkSync(join(outside, "secret.json"), join(root, "link.json"));
  assert.throws(() => call("check_hours", { file: join(outside, "secret.json") }, root), /outside the folder/);
  assert.throws(() => call("check_hours", { file: "link.json" }, root), /outside the folder/);
  assert.match(call("list_records", {}, root).text, /19 went/);
  const before = readdirSync(join(root, "ai-playbook", "hours"));
  call("check_hours", { file: "ai-playbook/hours/week.json" }, root);
  assert.deepEqual(readdirSync(join(root, "ai-playbook", "hours")), before);
});

test("a bad record comes back as an error the assistant can act on", () => {
  const r = answer({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "check_hours", arguments: { record: { followTheHours: 1 } } } });
  assert.equal(r.result.isError, true);
  assert.match(r.result.content[0].text, /work: Say what the work is/);
});

test("the package carries everything it needs, and needs nothing else", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  for (const f of ["cli.mjs", "mcp.mjs", "format.mjs", "rules.mjs"]) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    for (const [, from] of src.matchAll(/from "([^"]+)"/g)) assert.ok(from.startsWith("node:") || from.startsWith("./"), `${f} imports ${from}`);
    assert.doesNotMatch(src, /\bfetch\(|node:https?|node:net|node:dns|child_process/, `${f} should never use the network`);
  }
});
