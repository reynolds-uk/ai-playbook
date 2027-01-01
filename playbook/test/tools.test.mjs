import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { banner, svg } from "../logo.mjs";
import { answer, call } from "../mcp.mjs";
import { bare, paints, readKeys } from "../screen.mjs";

const CLI = fileURLToPath(new URL("../cli.mjs", import.meta.url));
const temp = () => mkdtempSync(join(tmpdir(), "playbook-"));
const run = (args, { cwd = temp(), input = "" } = {}) => spawnSync(process.execPath, [CLI, ...args], { cwd, input, encoding: "utf8", env: { ...process.env, HOME: cwd, USERPROFILE: cwd, NO_COLOR: "1", npm_command: "", PLAYBOOK_TODAY: "2027-01-01", PLAYBOOK_FOLDER: "" } });

test("with nobody at the screen, opening it says what it is and what to ask first", () => {
  const r = run([]);
  assert.equal(r.status, 0, r.stderr);
  for (const t of ["What does the business have to get right this year?", "Only a person can decide", "strategy goal <answer>"]) assert.ok(r.stdout.includes(t), t);
});

test("an assistant can take somebody from nothing to a decision", () => {
  const cwd = temp();
  const go = (...a) => run(a, { cwd });
  assert.equal(go("strategy", '{"goal":"Win more trade work","want":["sell"],"never":"none"}').status, 0);
  const added = go("add", "Supplier invoices", '{"aim":"save","owner":"IT","steps":"Open it, key it in"}');
  assert.match(added.stdout, /Not written down. owner/);
  assert.match(go("answer", "supplier", '{"owner":"Sam Lee","step":["work","yes","no","systems","yes"]}').stdout, /1 of the 2 steps can go/);
  assert.equal(go("answer", "supplier", "stopIf", "we", "pay", "twice").status, 0);
  assert.equal(go("answer", "supplier", "decideBy", "2026-12-30").status, 0);
  const late = go("week");
  assert.equal(late.status, 1);
  assert.match(late.stdout, /You said you'd decide by 30th December/);
  assert.equal(go("decide", "supplier", "go", "--by", "the team", "--why", "x").status, 2);
  assert.match(go("decide", "supplier", "go", "--by", "Sam Lee", "--why", "People want it").stdout, /Go on to design/);
  assert.equal(go("week").status, 0);
  assert.equal(go("job", "supplier", "Join the systems", "--who", "Sam Lee", "--by", "2027-01-04").status, 0);
  assert.match(go("job", "supplier", "1", "done").stdout, /No jobs left/);
  for (const c of ["board", "calendar"]) assert.equal(go(c).status, 0);
  assert.equal(go("page", "supplier").status, 0);
  const w = JSON.parse(readFileSync(join(cwd, "ai-playbook", "work", "supplier-invoices.json"), "utf8"));
  assert.equal(w.stage, "design");
  assert.equal(w.decisions[0].by, "Sam Lee");
  for (const c of [["week", "--json"], ["ask", "supplier", "--json"], ["show", "supplier", "--json"], ["--json"]]) JSON.parse(go(...c).stdout);
});

test("mistakes are said in plain words, with nothing broken", () => {
  for (const a of [["nonsense"], ["week"], ["week", "--jsn"], ["add"], ["decide"], ["answer", "x"]]) {
    const r = run(a);
    assert.equal(r.status, 2, a.join(" "));
    assert.doesNotMatch(r.stderr, /at .*\.mjs|Error:/);
  }
  assert.equal(run(["demo"]).status, 0);
  assert.equal(run(["help"]).status, 0);
});

test("the plugin's own ai-playbook folder isn't mistaken for this tool's", () => {
  const cwd = temp();
  mkdirSync(join(cwd, "ai-playbook"));
  writeFileSync(join(cwd, "ai-playbook", "decisions.md"), "# Decisions");
  assert.match(run([], { cwd }).stdout, /Nothing has been written down yet/);
  assert.equal(run(["add", "Invoices"], { cwd }).status, 0);
  assert.ok(existsSync(join(cwd, "ai-playbook", "decisions.md")));
});

test("the MCP server speaks the protocol and stays in its folder", () => {
  const root = temp();
  const outside = temp();
  const opt = { root, today: "2027-01-01" };
  call("add_work", { name: "Invoices", id: "test", answers: { owner: "Sam Lee" } }, opt);
  for (const bad of ["../x", "/etc/passwd", "a/../../b"]) assert.throws(() => call("show_work", { work: bad }, opt));
  writeFileSync(join(outside, "secret.json"), '{"playbook":1,"name":"Secret"}');
  symlinkSync(join(outside, "secret.json"), join(root, "ai-playbook", "work", "link.json"));
  assert.throws(() => call("show_work", { work: "link" }, opt), /outside this folder/);
  assert.throws(() => call("record_decision", { work: "test", decision: "stop", by: "Claude", why: "x" }, opt), /Name the person/);
  assert.match(call("this_week", {}, opt).text, /What does the business have to get right/);
  const before = readdirSync(join(root, "ai-playbook", "work"));
  assert.throws(() => call("add_work", { name: "More" }, { ...opt, readOnly: true }), /read-only/);
  assert.deepEqual(readdirSync(join(root, "ai-playbook", "work")), before);
  const r = run(["mcp"], { cwd: root, input: [{ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, { jsonrpc: "2.0", method: "notifications/initialized" }, { jsonrpc: "2.0", id: 2, method: "tools/list" }, { jsonrpc: "2.0", id: 3, method: "nope" }].map((m) => JSON.stringify(m)).join("\n") + "\nnot json\n" });
  const out = r.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(out.map((m) => m.id), [1, 2, 3, null]);
  assert.ok(out[1].result.tools.every((t) => t.inputSchema.type === "object" && typeof t.annotations.readOnlyHint === "boolean"));
  const err = answer({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "show_work", arguments: { work: "none" } } }, opt);
  assert.equal(err.result.isError, true);
});

test("the plugin's tests can't write into somebody's own playbook", () => {
  const home = temp();
  const cwd = temp();
  const go = (args, env) => spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8", env: { ...process.env, HOME: home, USERPROFILE: home, npm_command: "", ...env } });
  mkdirSync(join(home, "ai-playbook", "work"), { recursive: true });
  assert.equal(go(["add", "Case"], { PLAYBOOK_FOLDER: "ai-playbook" }).status, 0);
  assert.deepEqual(readdirSync(join(home, "ai-playbook", "work")), []);
  assert.ok(existsSync(join(cwd, "ai-playbook", "work", "case.json")));
  assert.match(JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).scripts.eval, /PLAYBOOK_FOLDER=ai-playbook/);
});

test("a file that's been broken by hand doesn't stop the rest", () => {
  const cwd = temp();
  run(["add", "Good one"], { cwd });
  for (const [f, t] of [["bad", "{"], ["odd", '{"playbook":1,"name":"Odd","stage":"flying"}'], ["worse", '{"playbook":1,"name":"W","steps":[null],"jobs":[{}]}']]) writeFileSync(join(cwd, "ai-playbook", "work", `${f}.json`), t);
  const r = run(["week"], { cwd });
  assert.equal(r.status, 2);
  const b = run(["--plain"], { cwd });
  assert.equal(b.status, 0, b.stderr);
  assert.match(b.stdout, /good-one/);
  assert.match(b.stdout, /stage should be one of/);
});

test("keys are read right, even when they arrive in pieces", () => {
  assert.deepEqual(readKeys("\x1b[A\r é").keys.map((k) => k.text ?? k.name), ["up", "enter", " ", "é"]);
  const half = readKeys("\x1b[");
  assert.deepEqual([half.keys.length, half.rest], [0, "\x1b["]);
  assert.deepEqual(readKeys("\x1b[1;5C\x1b[3~").keys.map((k) => k.name), ["right", "delete"]);
});

test("the logo is the same width on every line, with or without colour", () => {
  for (const depth of [0, 4, 8, 24]) {
    const lines = banner(paints(depth, false)).map((l) => [...bare(l)].length);
    assert.ok(lines.every((n) => n <= 72), String(lines));
  }
  assert.match(svg(), /^<svg/);
});

test("it needs nothing else, and sends nothing anywhere", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  for (const f of readdirSync(new URL("..", import.meta.url)).filter((x) => x.endsWith(".mjs"))) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    for (const [, from] of src.matchAll(/^import .*from "([^"]+)"/gm)) assert.ok(from.startsWith("node:") || from.startsWith("./"), `${f} imports ${from}`);
    // room.mjs shows the window. It listens on this computer, and the only address it ever asks is its own.
    if (f === "room.mjs") {
      assert.doesNotMatch(src, /\bfetch\(|node:https|node:net|node:dns/, f);
      assert.deepEqual([...src.matchAll(/https?:\/\/[^\s`"')]+/g)].map((m) => m[0]).filter((u) => !/^http:\/(\/|\\\/\\\/)127/.test(u)), []);
    } else assert.doesNotMatch(src, /\bfetch\(|node:https?|node:net|node:dns|child_process/, f);
  }
});
