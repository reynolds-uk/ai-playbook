// Where it's kept: plain JSON files in a folder you can see, copy, commit or delete.
//   ai-playbook/strategy.json          what the business wants AI for
//   ai-playbook/work/<name>.json       one file for each piece of work
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";

import { problemsWith } from "./core.mjs";

const PLACE = "ai-playbook";
const MARKS = ["strategy.json", "work"];
const MAX = 1_000_000;

/** Something the person can put right. It's shown as a sentence, never as a stack trace. */
export class Trouble extends Error {}

/** The folder to use: the nearest one at or above where you are, then the one in your home folder. Null when there's none. */
export function findFolder(from = process.cwd(), home = homedir()) {
  if (process.env.PLAYBOOK_FOLDER) return resolve(process.env.PLAYBOOK_FOLDER);
  // The Claude plugin keeps its pages in a folder with the same name, so look for what this tool writes.
  const ours = (at) => MARKS.some((m) => existsSync(join(at, PLACE, m)));
  for (let at = resolve(from); ; at = dirname(at)) {
    if (ours(at)) return join(at, PLACE);
    if (dirname(at) === at) break;
  }
  return ours(home) ? join(home, PLACE) : null;
}
export const folderIn = (place) => join(place, PLACE);

function readJson(path, name) {
  if (statSync(path).size > MAX) throw new Trouble(`${name} is too big to be one of these.`);
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Trouble(`${name} can't be read: ${e.message}`);
  }
}

// Written beside the file and then moved over it, so a crash half-way can't leave half a record.
function writeWhole(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const part = `${path}.${process.pid}.part`;
  writeFileSync(part, text);
  renameSync(part, path);
}

export const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "") || "work";

/** An id is a file name without its ending, and can never point outside the folder. */
export function openStore(folder) {
  const dir = join(folder, "work");
  const path = (id) => {
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(id) || id.includes("..")) throw new Trouble(`"${id}" isn't the name of anything here.`);
    const p = join(dir, `${id}.json`);
    if (existsSync(p) && !realpathSync(p).startsWith(realpathSync(folder) + sep)) throw new Trouble(`"${id}" points outside this folder.`);
    return p;
  };
  const ids = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith(".")).map((f) => f.slice(0, -5)).sort() : []);
  const store = {
    folder,
    ids,
    path,
    has: (id) => ids().includes(id),
    /** Finds a piece of work by its id, its name, or the start of either. */
    find(name) {
      const all = ids();
      if (all.includes(name)) return name;
      const s = slug(name);
      const hits = all.includes(s) ? [s] : all.filter((id) => id.startsWith(s));
      if (hits.length === 1) return hits[0];
      throw new Trouble(hits.length ? `"${name}" could be: ${hits.join(", ")}.` : all.length ? `There's nothing called "${name}". There's: ${all.join(", ")}.` : `There's nothing called "${name}". Nothing has been added yet.`);
    },
    load(id) {
      const w = readJson(path(id), `${id}.json`);
      const wrong = problemsWith(w);
      if (wrong.length) throw new Trouble(`${id}.json needs putting right first:\n${wrong.map((p) => `    ${p}`).join("\n")}`);
      return w;
    },
    save(id, work) {
      const wrong = problemsWith(work);
      if (wrong.length) throw new Trouble(`That can't be saved:\n${wrong.map((p) => `    ${p}`).join("\n")}`);
      writeWhole(path(id), `${JSON.stringify(work, null, 2)}\n`);
    },
    newId(name) {
      const base = slug(name);
      const taken = ids();
      if (!taken.includes(base)) return base;
      let i = 2;
      while (taken.includes(`${base}-${i}`)) i += 1;
      return `${base}-${i}`;
    },
    /** Everything. A file that can't be read is still listed, with what's wrong. */
    all() {
      const items = [];
      const broken = [];
      for (const id of ids()) {
        try {
          items.push({ id, work: store.load(id) });
        } catch (e) {
          if (!(e instanceof Trouble)) throw e;
          broken.push({ id, problem: e.message });
        }
      }
      return { items, broken };
    },
    strategy() {
      const p = join(folder, "strategy.json");
      if (!existsSync(p)) return {};
      const v = readJson(p, "strategy.json");
      if (v === null || typeof v !== "object" || Array.isArray(v) || (v.want !== undefined && !Array.isArray(v.want))) throw new Trouble("strategy.json can't be read. want should be a list.");
      return v;
    },
    saveStrategy(v) {
      writeWhole(join(folder, "strategy.json"), `${JSON.stringify({ playbook: 1, ...v }, null, 2)}\n`);
    },
    write(name, body) {
      const p = join(folder, name);
      writeWhole(p, body);
      return p;
    },
  };
  return store;
}

export function todayHere(d = new Date()) {
  return process.env.PLAYBOOK_TODAY || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
