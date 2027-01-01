// The room: the playbook in a browser window, on your own computer.
// It listens on this computer only, at an address nobody else can guess, and reads and writes the same files as
// everything else here. It makes no connections of its own. When the window has been closed for a while, it stops.
import { execFile, spawn } from "node:child_process";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, get } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { problemsWith } from "./core.mjs";
import { Trouble, folderIn, openStore, todayHere } from "./store.mjs";

const HERE = new URL("./", import.meta.url);
const read = (f) => readFileSync(new URL(f, HERE), "utf8");
const MAX = 2_000_000;
const LOOK = 400;
const LINGER = 10 * 60 * 1000;

// ---------- the page

/** One of our own files as a block of script, so the page is a single file with nothing else to load. */
function block(file, before = "") {
  const src = read(file).replace(/^import .*\n/gm, "");
  const names = [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
  for (const [, list] of src.matchAll(/^export \{(.*?)\};?$/gm)) names.push(...list.split(",").map((x) => x.trim()));
  const body = src.replace(/^export \{.*\n/gm, "").replace(/^export /gm, "").trimEnd();
  return `(() => {\n${before}${body}\nreturn { ${[...new Set(names)].join(", ")} };\n})()`;
}
const named = (file, from) => read(file).match(new RegExp(`^import \\{([^}]+)\\} from "\\./${from}";`, "m"))[1].replaceAll(" as ", ": ");

/** The whole page. `here` is set when it's running on somebody's computer, and left out for the website. */
export function roomPage({ here = null, head = "" } = {}) {
  const rules = [
    `const Sort = ${block("sort.mjs")};`,
    `const Core = ${block("core.mjs", `const {${named("core.mjs", "sort.mjs")}} = Sort;\n`)};`,
    `const Example = ${block("example.mjs")};`,
    `const Pages = ${block("pages.mjs", `const {${named("pages.mjs", "core.mjs")}} = Core;\nconst {${named("pages.mjs", "sort.mjs")}} = Sort;\n`)};`,
  ].join("\n");
  const parts = { "/*FONTS*/": read("fonts.css"), "<!--HEAD-->": head, "/*RULES*/": rules, "/*HERE*/null": JSON.stringify(here).replaceAll("<", "\\u003c") };
  return Object.entries(parts).reduce((page, [mark, text]) => page.split(mark).join(text), read("room.html"));
}

// ---------- the files

const print = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
function everything(store) {
  const { items, broken } = store.all();
  let strategy = {};
  try {
    strategy = store.strategy();
  } catch (e) {
    if (!(e instanceof Trouble)) throw e;
    broken.push({ id: "strategy", problem: e.message });
  }
  return { strategy, strategyAt: print(strategy), items: items.map(({ id, work }) => ({ id, work, at: print(work) })), broken, today: todayHere() };
}

/** Write what the page sends. Nothing is written if anything in it has changed underneath. */
export function saveFrom(store, body, made = new Set()) {
  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!isObj(body) || !Array.isArray(body.work ?? []) || !Array.isArray(body.remove ?? [])) throw new Trouble("That can't be read.");
  const now = everything(store);
  const at = (id) => now.items.find((x) => x.id === id)?.at ?? null;
  const work = body.work ?? [];
  const remove = body.remove ?? [];
  for (const x of [...work, ...remove]) {
    if (!isObj(x) || typeof x.id !== "string") throw new Trouble("That can't be read.");
    store.path(x.id);
  }
  const clash = (body.strategy !== undefined && body.strategyAt !== now.strategyAt) || work.some((x) => (x.at ?? null) !== at(x.id) || (at(x.id) === null && store.has(x.id))) || remove.some((x) => at(x.id) !== null && x.at !== at(x.id));
  if (clash) return { clash: true };
  if (body.strategy !== undefined && (!isObj(body.strategy) || (body.strategy.want !== undefined && !Array.isArray(body.strategy.want)))) throw new Trouble("That strategy can't be saved.");
  const wrong = work.flatMap((x) => problemsWith(x.work));
  if (wrong.length) throw new Trouble(`That can't be saved: ${wrong[0]}`);
  // Taking back something you've only just added removes its file. Anything older stays where it is.
  if (remove.some((x) => at(x.id) !== null && !made.has(x.id))) throw new Trouble("Only something added in this window can be taken back.");
  if (body.strategy !== undefined) store.saveStrategy(body.strategy);
  for (const x of work) {
    if (at(x.id) === null) made.add(x.id);
    store.save(x.id, x.work);
  }
  for (const x of remove) if (at(x.id) !== null) rmSync(store.path(x.id));
  return { clash: false };
}

// ---------- the server

/** Serve one folder. Resolves to { url, close }. */
export function serveRoom(folder, { linger = LINGER, look = LOOK, onStop = () => {} } = {}) {
  const store = openStore(folder);
  const key = randomBytes(24).toString("hex");
  const made = new Set();
  const windows = new Set();
  let last = "";
  let idle;
  let port;
  const shown = () => print(everything(store));
  const headers = {
    "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "cross-origin-resource-policy": "same-origin",
    "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  };
  const send = (res, status, type, body) => res.writeHead(status, { ...headers, "content-type": type }).end(body);
  const json = (res, status, v) => send(res, status, "application/json; charset=utf-8", JSON.stringify(v));
  const ours = (given) => given.length === key.length && timingSafeEqual(Buffer.from(given), Buffer.from(key));

  const server = createServer((req, res) => {
    const origin = `http://127.0.0.1:${port}`;
    const [, given = "", what = ""] = (req.url ?? "").split("?")[0].split("/");
    // The address has to be this one exactly, so a website can't reach it under another name.
    if (req.headers.host !== `127.0.0.1:${port}` || !ours(given)) return send(res, 404, "text/plain; charset=utf-8", "Nothing here.");
    try {
      if (req.method === "GET" && what === "") return send(res, 200, "text/html; charset=utf-8", roomPage({ here: { folder } }));
      if (req.method === "GET" && what === "state") return json(res, 200, everything(store));
      if (req.method === "GET" && what === "live") {
        res.writeHead(200, { ...headers, "content-type": "text/event-stream" });
        res.write("retry: 1000\n\n");
        windows.add(res);
        clearTimeout(idle);
        req.on("close", () => { windows.delete(res); if (!windows.size) wait(); });
        return undefined;
      }
      if (req.method === "POST" && what === "save") {
        if (req.headers.origin !== origin || !String(req.headers["content-type"]).startsWith("application/json")) return json(res, 403, { problem: "That didn't come from this window." });
        let body = "";
        req.setEncoding("utf8");
        req.on("data", (d) => { body += d; if (body.length > MAX) req.destroy(); });
        req.on("end", () => {
          try {
            const { clash } = saveFrom(store, JSON.parse(body), made);
            if (!clash) last = shown();
            json(res, clash ? 409 : 200, everything(store));
          } catch (e) {
            json(res, 400, { problem: e instanceof Trouble ? e.message : "That couldn't be saved." });
          }
        });
        return undefined;
      }
      return send(res, 404, "text/plain; charset=utf-8", "Nothing here.");
    } catch {
      return json(res, 500, { problem: "Something went wrong with that." });
    }
  });

  // Somebody else, usually an assistant, may be writing in the same folder. Tell the window when they do.
  const watch = setInterval(() => {
    if (!windows.size) return;
    const now = shown();
    if (now !== last) for (const w of windows) w.write("data: changed\n\n");
    last = now;
  }, look);
  const close = () => { clearInterval(watch); clearTimeout(idle); for (const w of windows) w.end(); server.close(); server.closeAllConnections?.(); onStop(); };
  const wait = () => { clearTimeout(idle); idle = setTimeout(close, linger); };
  last = shown();
  return new Promise((done, fail) => {
    server.on("error", fail);
    server.listen(0, "127.0.0.1", () => { ({ port } = server.address()); wait(); done({ url: `http://127.0.0.1:${port}/${key}/`, close }); });
  });
}

// ---------- opening it

/** Whether there's a screen here to open a window on. */
export function hasScreen(env = process.env, platform = process.platform) {
  if (env.PLAYBOOK_NO_WINDOW || env.CI || env.SSH_CONNECTION || env.SSH_TTY) return false;
  return platform === "darwin" || platform === "win32" || Boolean(env.DISPLAY || env.WAYLAND_DISPLAY);
}
function show(url) {
  const [command, ...args] = process.platform === "darwin" ? ["open", url] : process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler", url] : ["xdg-open", url];
  return new Promise((done) => { execFile(command, args, { timeout: 10_000 }, (e) => done(!e)); });
}
const noteFor = (folder) => join(tmpdir(), `how-i-run-it-${createHash("sha256").update(`${process.getuid?.() ?? ""}${folder}`).digest("hex").slice(0, 16)}.json`);
function running(folder) {
  const note = noteFor(folder);
  let url;
  try {
    const s = statSync(note);
    if (process.getuid && s.uid !== process.getuid()) return Promise.resolve(null);
    ({ url } = JSON.parse(readFileSync(note, "utf8")));
  } catch {
    return Promise.resolve(null);
  }
  if (!/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{48}\/$/.test(url)) return Promise.resolve(null);
  return new Promise((done) => {
    const req = get(`${url}state`, { timeout: 1500 }, (res) => { res.resume(); done(res.statusCode === 200 ? url : null); });
    req.on("error", () => done(null));
    req.on("timeout", () => { req.destroy(); done(null); });
  });
}

/** The long-running half. It's started in the background by openRoom, and by nobody else. */
export async function stay(folder) {
  const note = noteFor(folder);
  const room = await serveRoom(folder, { onStop: () => { rmSync(note, { force: true }); process.exit(0); } });
  rmSync(note, { force: true });
  writeFileSync(note, JSON.stringify({ url: room.url }), { mode: 0o600, flag: "wx" });
  process.on("SIGTERM", room.close);
}

/** Open the window, or bring up the one that's already running for this folder. Returns { url, opened } or throws Trouble. */
export async function openRoom({ folder, at = "", env = process.env, cwd = process.cwd() }) {
  const where = folder ?? folderIn(cwd);
  let url = await running(where);
  if (!url) {
    const child = spawn(process.execPath, [fileURLToPath(new URL("cli.mjs", HERE)), "room", "--stay", where], { detached: true, stdio: "ignore", windowsHide: true, cwd, env });
    child.on("error", () => {});
    child.unref();
    for (let i = 0; i < 40 && !url; i += 1) {
      await new Promise((r) => { setTimeout(r, 125); });
      if (existsSync(noteFor(where))) url = await running(where);
    }
  }
  if (!url) throw new Trouble("The window couldn't be opened here.");
  const full = at ? `${url}#${at}` : url;
  return { url: full, opened: hasScreen(env) ? await show(full) : false };
}
