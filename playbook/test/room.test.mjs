// The room opens a small server on somebody's own computer, so most of these are about who can reach it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

import { newWork } from "../core.mjs";
import { hasScreen, roomPage, serveRoom } from "../room.mjs";
import { openStore } from "../store.mjs";

const CLI = fileURLToPath(new URL("../cli.mjs", import.meta.url));
const open = [];
after(() => open.forEach((r) => r.close()));
async function room(options) {
  const folder = join(mkdtempSync(join(tmpdir(), "room-")), "ai-playbook");
  const r = await serveRoom(folder, { look: 30, ...options });
  open.push(r);
  return { ...r, folder, at: new URL(r.url) };
}
function ask(r, { path = "", method = "GET", headers = {}, body, host = "127.0.0.1", timeout = 10_000 } = {}) {
  return new Promise((done, fail) => {
    const req = request({ host, port: r.at.port, method, path: path.startsWith("/") ? path : r.at.pathname + path, headers: { host: r.at.host, ...headers } }, (res) => {
      let text = "";
      res.on("data", (d) => { text += d; });
      res.on("end", () => done({ status: res.statusCode, headers: res.headers, text, data: /json/.test(res.headers["content-type"]) ? JSON.parse(text) : null }));
    });
    req.on("error", fail);
    req.setTimeout(timeout, () => req.destroy(new Error("No answer")));
    req.end(body);
  });
}
const save = (r, v, headers = {}) => ask(r, { path: "save", method: "POST", body: typeof v === "string" ? v : JSON.stringify(v), headers: { origin: r.at.origin, "content-type": "application/json", ...headers } });
const files = (r) => (existsSync(join(r.folder, "work")) ? readdirSync(join(r.folder, "work")) : []);

test("it can only be reached at its own address, with the key", async () => {
  const r = await room();
  assert.equal((await ask(r)).status, 200);
  assert.equal((await ask(r, { path: "/" })).status, 404);
  assert.equal((await ask(r, { path: `/${"0".repeat(48)}/state` })).status, 404);
  assert.equal((await ask(r, { path: "../state" })).status, 404);
  // A website that points its own name at this computer.
  for (const host of ["evil.example", `evil.example:${r.at.port}`, `localhost:${r.at.port}`, "127.0.0.1"]) assert.equal((await ask(r, { path: "state", headers: { host } })).status, 404, host);
});

test("nobody else on the network can reach it", async () => {
  const r = await room();
  const outside = Object.values(networkInterfaces()).flat().find((n) => n.family === "IPv4" && !n.internal);
  if (!outside) return;
  await assert.rejects(ask(r, { host: outside.address, timeout: 1500 }));
});

test("another page can't write anything, even with the address", async () => {
  const r = await room();
  const v = { strategy: { goal: "Theirs" }, strategyAt: "" };
  const plain = { "content-type": "application/json" };
  assert.equal((await ask(r, { path: "save", method: "POST", body: JSON.stringify(v), headers: plain })).status, 403);
  for (const headers of [{ origin: "https://evil.example" }, { origin: "null" }, { "content-type": "text/plain" }]) assert.equal((await save(r, v, headers)).status, 403, JSON.stringify(headers));
  assert.equal(existsSync(r.folder), false);
});

test("the page is told to load nothing from anywhere else", async () => {
  const page = await ask(await room());
  assert.match(page.headers["content-security-policy"], /default-src 'none'/);
  assert.match(page.headers["content-security-policy"], /connect-src 'self'/);
  assert.match(page.headers["content-security-policy"], /frame-ancestors 'none'/);
  assert.doesNotMatch(page.text, /(src|href)="https?:\/\/(?!ai\.valuecreator\.io|github\.com)/);
  assert.doesNotMatch(page.text, /@import|url\((?!data:)/);
});

test("looking writes nothing, and answers go in the same files as everything else", async () => {
  const r = await room();
  const first = (await ask(r, { path: "state" })).data;
  assert.equal(existsSync(r.folder), false);
  const out = await save(r, { strategy: { goal: "Keep our customers" }, strategyAt: first.strategyAt, work: [{ id: "invoices", work: { ...newWork("Invoices", "2027-01-01"), stage: "ideation" }, at: null }] });
  assert.equal(out.status, 200, out.text);
  assert.equal(openStore(r.folder).strategy().goal, "Keep our customers");
  assert.equal(openStore(r.folder).load("invoices").name, "Invoices");
});

test("it won't write over something that has changed underneath", async () => {
  const r = await room();
  const s = openStore(r.folder);
  s.save("invoices", newWork("Invoices", "2027-01-01"));
  const old = (await ask(r, { path: "state" })).data.items[0];
  s.save("invoices", { ...old.work, owner: "Sam Lee" });
  const out = await save(r, { work: [{ id: "invoices", at: old.at, work: { ...old.work, owner: "Ann Wu" } }] });
  assert.equal(out.status, 409);
  assert.equal(out.data.items[0].work.owner, "Sam Lee");
  assert.equal(s.load("invoices").owner, "Sam Lee");
  assert.equal((await save(r, { work: [{ id: "invoices", at: null, work: old.work }] })).status, 409);
});

test("only what was added in the window can be taken back", async () => {
  const r = await room();
  openStore(r.folder).save("old", newWork("Old", "2027-01-01"));
  const made = (await save(r, { work: [{ id: "new", at: null, work: newWork("New", "2027-01-01") }] })).data.items;
  const at = (id) => made.find((x) => x.id === id).at;
  assert.equal((await save(r, { remove: [{ id: "old", at: at("old") }] })).status, 400);
  assert.equal((await save(r, { remove: [{ id: "new", at: at("new") }] })).status, 200);
  assert.deepEqual(files(r), ["old.json"]);
});

test("nothing odd is written, and nothing outside the folder", async () => {
  const r = await room();
  const w = newWork("X", "2027-01-01");
  for (const v of ["{", "null", "[]", { work: {} }, { work: [null] }, { work: [{ id: "../../out", at: null, work: w }] }, { work: [{ id: "x", at: null, work: { name: "no version" } }] }, { work: [{ id: "x", at: null, work: w }, { id: "y", at: null, work: null }] }]) assert.equal((await save(r, v)).status, 400, JSON.stringify(v));
  assert.deepEqual(files(r), []);
});

test("the window hears when the chat writes something down", async () => {
  const r = await room();
  const heard = new Promise((done) => {
    const req = request({ host: "127.0.0.1", port: r.at.port, path: `${r.at.pathname}live`, headers: { host: r.at.host } }, (res) => res.on("data", (d) => { if (/changed/.test(String(d))) { req.destroy(); done(true); } }));
    req.on("error", () => {});
    req.end();
  });
  await new Promise((w) => { setTimeout(w, 120); });
  openStore(r.folder).saveStrategy({ goal: "Said in the chat" });
  assert.equal(await heard, true);
});

test("it stops by itself when nobody is looking", async () => {
  let stopped;
  const gone = new Promise((done) => { stopped = done; });
  await room({ linger: 50, onStop: stopped });
  await gone;
});

test("what's in the files can't become part of the page", () => {
  const page = roomPage({ here: { folder: "/a/</script><script>alert(1)</script>" } });
  assert.ok(!page.includes("<script>alert(1)"));
  const script = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Script(`(async () => {${script}})`));
  assert.doesNotMatch(page, /\/\*(FONTS|RULES|HERE)\*\/|<!--HEAD-->/);
});

test("an assistant can open it, and the second time gets the same window", () => {
  const cwd = mkdtempSync(join(tmpdir(), "room-"));
  const run = (args) => spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8", env: { ...process.env, HOME: cwd, USERPROFILE: cwd, TMPDIR: cwd, npm_command: "", PLAYBOOK_NO_WINDOW: "1", PLAYBOOK_FOLDER: "" } });
  const one = run(["room"]);
  assert.equal(one.status, 0, one.stderr);
  const url = one.stdout.match(/http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{48}\//)[0];
  try {
    assert.ok(run(["room"]).stdout.includes(url));
    assert.match(run(["brief"]).stdout, /Run: playbook room/);
  } finally {
    const note = readdirSync(cwd).find((f) => f.startsWith("how-i-run-it-"));
    if (process.platform !== "win32") assert.equal((spawnSync("ls", ["-l", join(cwd, note)], { encoding: "utf8" }).stdout).slice(0, 10), "-rw-------");
    spawnSync("pkill", ["-TERM", "-f", `stay .*${join(cwd, "ai-playbook")}`]);
  }
});

test("it only opens a window where there's a screen", () => {
  assert.equal(hasScreen({}, "darwin"), true);
  assert.equal(hasScreen({ SSH_CONNECTION: "x" }, "darwin"), false);
  assert.equal(hasScreen({}, "linux"), false);
  assert.equal(hasScreen({ DISPLAY: ":0" }, "linux"), true);
  assert.equal(hasScreen({ DISPLAY: ":0", CI: "1" }, "linux"), false);
});

test("the typefaces come with their licence", () => {
  const licence = readFileSync(new URL("../FONTS", import.meta.url), "utf8");
  for (const t of ["IBM Corp.", "Space Grotesk Project Authors", "SIL OPEN FONT LICENSE"]) assert.ok(licence.includes(t), t);
});
