#!/usr/bin/env node
// How I run it, from a terminal. No dependencies, no AI model, no account, and nothing sent anywhere.
import * as bot from "./assistant.mjs";
import { AIMS, VERSION, longDate, readAll } from "./core.mjs";
import { company } from "./example.mjs";
import { boardPage, calendar, workPage } from "./pages.mjs";
import { hasScreen, openRoom } from "./room.mjs";
import { Trouble, findFolder, folderIn, openStore, todayHere } from "./store.mjs";

const person = Boolean(process.stdin.isTTY && process.stdout.isTTY) && process.env.TERM !== "dumb";
const colour = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR && process.env.TERM !== "dumb";
const b = (s) => (colour ? `\u001b[1m${s}\u001b[0m` : s);
const say = (s = "") => process.stdout.write(`${s}\n`);
// "playbook | head" closes the pipe early. That's a normal way to stop reading.
process.stdout.on("error", (e) => process.exit(e.code === "EPIPE" ? 0 : 1));
// Somebody trying this through npx has no "playbook" command, so tell them the one that will work.
const ME = process.env.npm_command === "exec" ? "npx how-i-run-it" : "playbook";
const today = todayHere();

const HELP = `
  ${b("How I run it")}
  Decide where AI goes in your business, what to stop, and who does what next.

  ${b(ME)}                      Open it. This is the one to remember.
  ${ME} demo                 A made-up company, over a year.
  ${ME} add [name]           Add a piece of work.
  ${ME} open <work>          Go straight to one.

  ${b("To send or keep")}
  ${ME} board                A page for the board, ready to print.
  ${ME} page <work>          One piece of work as a page, in Markdown.
  ${ME} calendar             Every date you've promised, for your diary.

  ${b("For scripts")}
  ${ME} week                 What needs somebody this week. Ends with 1 if anything is late.

  ${b("If you'd rather stay in the terminal")}
  ${ME} --terminal           The same thing, without the window. Works after demo, add and open too.

  ${b("For an AI assistant")}
  ${ME} brief                Everything it needs to know, and what it can run.
  ${ME} room                 Open the window, and say where it is.
  ${ME} connect              How to connect Claude, Cursor, Codex and others.

  It's kept in plain files in ai-playbook/, here or in your home folder. Nothing leaves
  this computer.
`;

const CONNECT = `
  ${b("Any assistant that can use a terminal")}
  There's nothing to set up. Say this to it:

    Run npx how-i-run-it brief and take me through what it says.

  ${b("To have it there all the time")}

  Claude Code     claude mcp add how-i-run-it -- npx -y how-i-run-it mcp
  Codex           codex mcp add how-i-run-it -- npx -y how-i-run-it mcp
  Cursor, and     add this to its MCP settings:
  most others     { "mcpServers": { "how-i-run-it": { "command": "npx", "args": ["-y", "how-i-run-it", "mcp"] } } }

  It can ask you the questions, write down your answers and keep the jobs up to date. It can't
  decide anything: a decision needs a person's name and a reason. To let it read and nothing
  else, put --read-only after mcp.
`;

function store({ make = false } = {}) {
  const folder = findFolder();
  if (folder) return openStore(folder);
  if (make) return openStore(folderIn(process.cwd()));
  throw new Trouble(`There's nothing here yet. Start with: ${ME}\n  Or see how it works with: ${ME} demo`);
}
function pick(name) {
  const s = store();
  const ids = s.ids();
  if (!name && ids.length === 1) return { s, id: ids[0] };
  if (!name) throw new Trouble(ids.length ? `Say which one: ${ids.join(", ")}.` : `There's nothing here yet. Start with: ${ME} add`);
  return { s, id: s.find(name) };
}
const show = (out, flags) => say(flags.json ? JSON.stringify(out.data, null, 2) : out.text);
const terminalApp = async (start) => (await import("./app.mjs")).run({ folder: findFolder(), today, start });
/** The window when there's a screen to open it on, and the terminal when there isn't or they've asked for it. */
async function app(start, flags = {}) {
  if (flags.terminal || !hasScreen()) return terminalApp(start);
  const at = start?.sandbox ? "demo" : start?.open ? `work-${start.open}` : start?.add ? "add" : start?.strategy ? "strategy" : "";
  let room;
  try {
    room = await openRoom({ folder: findFolder(), at });
  } catch (e) {
    if (!(e instanceof Trouble)) throw e;
    return terminalApp(start);
  }
  return say(`\n  ${b("How I run it")} ${room.opened ? "is open in your browser." : "is ready. Open this in your browser:"}\n  ${room.url}\n\n  ${room.opened ? "Close the window when you've finished. To" : "To"} stay in the terminal instead: ${ME} --terminal\n`);
}

function plainDemo() {
  say("\n  Larkfield Supplies, a made-up company, over one year.");
  for (let i = 0; i < 4; i += 1) {
    const c = company(i);
    const all = readAll(c.items, c.strategy, c.today);
    say(`\n  ${b(c.title)}\n  ${c.story}\n  ${c.see}\n`);
    if (!i) say(`  This year: ${c.strategy.goal}\n  AI is for: ${all.want.map((w) => AIMS[w].toLowerCase()).join(", then ")}\n`);
    for (const x of all.week) say(`  This week   ${x.name}. ${x.title}.`);
    for (const col of all.board.filter((x) => x.work.length)) say(`  ${col.name.padEnd(12)}${col.work.map((x) => x.name).join(", ")}`);
    if (all.notes[0]) say(`\n  ${all.notes[0].title}. ${all.notes[0].next}`);
  }
  say(`\n  Your turn: ${b(ME)}\n`);
}

// Which options each command takes. Anything else is a mistake, and is said to be one.
const TAKES = {
  "": ["plain", "json", "terminal"], demo: ["plain", "terminal"], open: ["terminal"], room: ["stay="], brief: ["json"], week: ["json"], strategy: ["json", "terminal"], add: ["json", "id=", "terminal"], ask: ["json"], answer: ["json"], show: ["json"],
  job: ["json", "who=", "by="], decide: ["json", "by=", "why=", "next="], board: [], page: [], calendar: [], connect: [], mcp: ["read-only"], help: [], version: [],
};
function options(command, rest) {
  const flags = {};
  const words = [];
  const takes = TAKES[command];
  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    if (!a.startsWith("--")) {
      words.push(a);
      continue;
    }
    const [name, inline] = a.slice(2).split(/=(.*)/s);
    if (takes.includes(name)) flags[name] = true;
    else if (takes.includes(`${name}=`)) {
      const v = inline ?? rest[(i += 1)];
      if (v === undefined) throw new Trouble(`--${name} needs something after it.`);
      flags[name] = v;
    } else throw new Trouble(`${command || ME} doesn't take --${name}.${takes.length ? ` It takes ${takes.map((t) => `--${t.replace("=", "")}`).join(", ")}.` : ""}`);
  }
  return { flags, words };
}
const readMaybe = (v) => {
  if (!/^\s*[[{]/.test(v)) return v;
  try {
    return JSON.parse(v);
  } catch (e) {
    throw new Trouble(`That looks like JSON, and it can't be read: ${e.message}`);
  }
};

async function main() {
  let [command = "", ...rest] = process.argv.slice(2);
  if (["--help", "-h"].includes(command)) command = "help";
  if (["--version", "-v"].includes(command)) command = "version";
  if (command.startsWith("--")) [command, rest] = ["", process.argv.slice(2)];
  if (!Object.hasOwn(TAKES, command)) throw new Trouble(`I don't know "${command}". Try: ${ME} help`);
  const { flags, words } = options(command, rest);
  const [first, ...others] = words;
  switch (command) {
    case "":
    case "brief": {
      if (!command && person && !flags.plain && !flags.json) return app(undefined, flags);
      const folder = findFolder();
      const s = folder ? openStore(folder) : null;
      if (flags.json) return say(JSON.stringify({ how: bot.MANNERS, ...bot.deskText(s ?? openStore(folderIn(process.cwd())), today).data }, null, 2));
      return say(flags.plain && s ? bot.deskText(s, today).text : bot.brief(s, today, ME));
    }
    case "demo":
      return person && !flags.plain ? app({ sandbox: true }, flags) : plainDemo();
    case "strategy": {
      if (!first) return person ? app({ strategy: true }, flags) : show(bot.askStrategy(findFolder() ? store().strategy() : {}), flags);
      const v = others.length ? { [first]: first === "want" ? others.flatMap((x) => x.split(",")) : others.join(" ") } : readMaybe(first);
      if (typeof v === "string") throw new Trouble(`What's the answer to ${v}?`);
      return show(bot.tellStrategy(store({ make: true }), v), flags);
    }
    case "add": {
      if (!first && person) return app({ add: true }, flags);
      if (!first) throw new Trouble(`Give it a name: ${ME} add "Supplier invoices"`);
      const out = bot.add(store({ make: true }), { name: first, id: flags.id, answers: others[0] ? readMaybe(others[0]) : {} }, today);
      if (person && !flags.json) return app({ open: out.data.work }, flags);
      return show(out, flags);
    }
    case "open": {
      const { s, id } = pick(first);
      return person ? app({ open: id }, flags) : say(bot.show(s.load(id), id, today).text);
    }
    case "ask": {
      const { s, id } = pick(first);
      return show(bot.ask(s.load(id), id, today, others[0]), flags);
    }
    case "answer": {
      if (!first || !others.length) throw new Trouble(`Like this: ${ME} answer <work> <question> <answer>`);
      const { s, id } = pick(first);
      const [q, ...v] = others;
      const many = v.length ? { [q]: readMaybe(v.join(" ")) } : readMaybe(q);
      if (typeof many === "string") throw new Trouble(`What's the answer to ${q}?`);
      const out = bot.answer(s, id, many, today);
      if (out.data.problems.length) process.exitCode = 2;
      return show(out, flags);
    }
    case "show": {
      const { s, id } = pick(first);
      return show(bot.show(s.load(id), id, today), flags);
    }
    case "job": {
      const { s, id } = pick(first);
      const close = /^\d+$/.test(others[0] ?? "");
      if (!others.length || (close && !others[1])) throw new Trouble(`Like this: ${ME} job ${id} "<what>" --who "<name>" --by YYYY-MM-DD\n  Or: ${ME} job ${id} <number> done`);
      return show(bot.job(s, id, close ? { close: others[0], how: others[1] } : { what: others.join(" "), who: flags.who, by: flags.by }, today), flags);
    }
    case "decide": {
      const { s, id } = pick(first);
      if (!others[0] && person) return app({ open: id });
      if (!others[0]) return say(bot.show(s.load(id), id, today).text);
      return show(bot.decideOn(s, id, { decision: others[0], by: flags.by, why: flags.why, next: flags.next }, today), flags);
    }
    case "week": {
      const out = bot.deskText(store(), today).data;
      if (flags.json) say(JSON.stringify(out.week, null, 2));
      else say(out.week.length ? out.week.map((x) => `${x.late ? "late  " : "      "}${x.name}: ${x.title}${x.who ? ` (${x.who}${x.on ? `, ${longDate(x.on)}` : ""})` : ""}`).join("\n") : "Nothing needs anybody this week.");
      process.exitCode = out.broken.length ? 2 : out.week.some((x) => x.late) ? 1 : 0;
      return undefined;
    }
    case "board": {
      const s = store();
      return say(`Written to ${s.write(`board-${today}.html`, boardPage(s.all().items, s.strategy(), today))}`);
    }
    case "calendar": {
      const s = store();
      return say(`Written to ${s.write("dates.ics", calendar(s.all().items, today))}\nOpen it to put the dates in your diary.`);
    }
    case "page": {
      const { s, id } = pick(first);
      return say(`Written to ${s.write(`${id}.md`, workPage(s.load(id), today))}`);
    }
    case "room": {
      if (flags.stay) return (await import("./room.mjs")).stay(flags.stay);
      const room = await openRoom({ folder: findFolder() });
      return say(room.opened ? `It's open in their browser. What you write down appears there as you go.\n${room.url}` : `There's no screen to open it on from here. If they're at this computer, they can open this in a browser:\n${room.url}\nIf not, carry on in the chat.`);
    }
    case "connect":
      return say(CONNECT);
    case "mcp":
      return (await import("./mcp.mjs")).serve({ readOnly: Boolean(flags["read-only"]) });
    case "version":
      return say(VERSION);
    default:
      return say(HELP);
  }
}

main().catch((e) => {
  if (!(e instanceof Trouble)) throw e;
  process.stderr.write(`\n  ${e.message}\n\n`);
  process.exitCode = 2;
});
