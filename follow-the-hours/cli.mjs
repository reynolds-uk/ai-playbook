#!/usr/bin/env node
// Follow the hours, from a terminal. No dependencies, no network, no AI model and no account.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

import { markdown, terminal } from "./format.mjs";
import { DECISIONS, GRADES, GRADE_TEXT, RULES_VERSION, WENT, emptyRecord, isPerson, read, sentences, since, snapshot } from "./rules.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const FOLDER = join("ai-playbook", "hours");
const colour = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR && process.env.TERM !== "dumb";
const c = (code, s) => (colour ? `\u001b[${code}m${s}\u001b[0m` : s);
const say = (s = "") => process.stdout.write(`${s}\n`);
const width = Math.min(88, Math.max(60, process.stdout.columns || 84));
// Somebody trying this through npx has no "hours" command, so tell them the one that will work.
const ME = process.env.npm_command === "exec" ? "npx github:reynolds-uk/ai-playbook" : "hours";
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const HELP = `
  ${c("1", "Follow the hours")}
  AI gave you some hours back. What did you do with them?

  hours demo              A made-up accountancy firm, over six months. Try this first.
  hours start             Answer some questions about one piece of work, and keep the record.
  hours check [file]      Read a record and say what to do first.
  hours decide [file]     Write down what you decided and who decided it.
  hours page [file]       Write the record out as a page to share, in Markdown.
  hours mcp               Let an AI assistant read your records. It can't change them.

  With check: --json for a program, --brief for less, --strict to fail on anything open.
  Without a file, it uses the record in ${FOLDER}/, if there's only one.

  check ends with 0 if nothing has to stop today, 1 if something does, and 2 if it can't
  read the record. Nothing you enter leaves this computer.
`;

class Trouble extends Error {}

function pick(file) {
  if (file) {
    if (!existsSync(file)) throw new Trouble(`There's no file at ${file}.`);
    if (statSync(file).isDirectory()) throw new Trouble(`${file} is a folder. Give the record's file name.`);
    return file;
  }
  const found = existsSync(FOLDER) ? readdirSync(FOLDER).filter((f) => f.endsWith(".json")) : [];
  if (found.length === 1) return join(FOLDER, found[0]);
  if (!found.length) throw new Trouble(`There's no record here yet. Make one with: ${ME} start\n  Or see how it works with: ${ME} demo`);
  throw new Trouble(`There's more than one record here. Say which:\n${found.map((f) => `    ${join(FOLDER, f)}`).join("\n")}`);
}

function load(file) {
  let record;
  try {
    record = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new Trouble(`${file} can't be read as a record: ${e.message}`);
  }
  const r = read(record);
  if (!r.ok) throw new Trouble(`${file} needs putting right first:\n${r.problems.map((p) => `    ${p.where}: ${p.what}`).join("\n")}`);
  return { record, r };
}

const save = (file, record) => writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
const example = (name) => load(join(HERE, "examples", name)).record;

function demo() {
  const scenes = [
    ["1-the-plan.json", "The plan", "A first-year associate works forty hours. The plan says AI gives back twenty-six of\n  them, and the business case has already spent the saving."],
    ["2-ninety-days.json", "Ninety days later", "The firm asked the people who got the hours what they did with them."],
    ["3-six-months.json", "Six months later", "They moved the assistant back to drafting, gave three hours a week of the work back to\n  the associate, and agreed with finance what counts."],
  ];
  let before = null;
  say(`\n  ${c("2", "A made-up firm with made-up figures. The answers are worked out as you watch, by the same\n  rules that will read your own.")}`);
  scenes.forEach(([file, title, intro], i) => {
    const r = read(example(file));
    say(`\n${c("2", "─".repeat(Math.min(width, 88)))}`);
    say(`\n  ${c("1", `${i + 1}. ${title}`)}\n  ${intro}\n`);
    say(terminal(r, { colour, width, brief: i === 0 }));
    const now = snapshot(r);
    if (i === 2) {
      say(`\n  ${c("1", "What changed in between")}`);
      for (const line of since(before, now)) say(`  · ${line}`);
    }
    before = now;
  });
  say(`\n${c("2", "─".repeat(Math.min(width, 88)))}`);
  say(`\n  Fewer hours came back, and the firm can show what it got for them.\n\n  Your turn:  ${c("1", `${ME} start`)}\n`);
}

// ---------- asking

function asker() {
  const tty = Boolean(process.stdin.isTTY);
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: tty });
  // Lines are queued so that answers piped in from a file work as well as typed ones.
  const lines = [];
  const waiting = [];
  let closed = false;
  rl.on("line", (l) => (waiting.length ? waiting.shift()(l) : lines.push(l)));
  rl.on("close", () => {
    closed = true;
    while (waiting.length) waiting.shift()(null);
  });
  const line = async (q) => {
    process.stdout.write(`  ${q} `);
    const l = lines.length ? lines.shift() : closed ? null : await new Promise((res) => waiting.push(res));
    if (!tty) process.stdout.write("\n");
    if (l === null) throw new Trouble("Stopped before the end, so nothing was saved.");
    return l.trim();
  };
  const ask = {
    text: line,
    async must(q) {
      for (;;) {
        const v = await line(q);
        if (v) return v;
        say("  That one's needed.");
      }
    },
    async number(q, { whole = false, max = Infinity, blank = false } = {}) {
      for (;;) {
        const v = (await line(q)).replace(/[£$€,%\s]/g, "");
        if (!v && blank) return null;
        const x = Number(v);
        if (v && Number.isFinite(x) && x >= 0 && x <= max && (!whole || Number.isInteger(x))) return x;
        say(`  A ${whole ? "whole " : ""}number, please${blank ? ", or press Enter if you don't know" : ""}.`);
      }
    },
    async choice(q, options) {
      say(`\n  ${q}`);
      options.forEach(([, label], i) => say(`    ${i + 1}  ${label}`));
      for (;;) {
        const v = Number(await line(">"));
        if (Number.isInteger(v) && v >= 1 && v <= options.length) return options[v - 1][0];
        say(`  A number from 1 to ${options.length}, please.`);
      }
    },
    async yes(q) {
      for (;;) {
        const v = (await line(`${q} (y or n)`)).toLowerCase();
        if (["y", "yes"].includes(v)) return true;
        if (["n", "no", ""].includes(v)) return false;
      }
    },
    close: () => rl.close(),
  };
  return ask;
}

const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "work";
const DONT_KNOW = [null, "I don't know"];

async function start() {
  const ask = asker();
  try {
    const record = emptyRecord();
    record.opened = today();
    say(`\n  One piece of work, about ten minutes. "I don't know" is a good answer: it's usually\n  the thing to find out. Nothing you type leaves this computer.\n`);
    record.work = await ask.must("What's the work? For example, contract renewals:");
    record.per = (await ask.text("Hours for how long? Press Enter for a week, or type a month, a case...")) || "a week";
    if (!/^(a|an|each|every|per)\b/i.test(record.per)) record.per = `a ${record.per}`;
    record.owner = await ask.text("Who answers for it? One person's name, or press Enter if nobody does:");

    say(`\n  ${c("1", "1. The work.")} List the main tasks. Press Enter on an empty line when you're done.`);
    for (;;) {
      const name = await ask.text("\n  Task:");
      if (!name) {
        if (record.tasks.length) break;
        say("  At least one, please.");
        continue;
      }
      const before = await ask.number(`Hours ${record.per} before AI:`);
      const after = await ask.number(`Hours ${record.per} now:`);
      const taught = (await ask.choice("Did doing it teach people the job?", [["lot", "Yes, a lot"], ["little", "Not much"], ["unknown", "I don't know"]]));
      record.tasks.push({ name, before, after, taught });
    }
    const back = Math.round(record.tasks.reduce((n, t) => n + t.before - t.after, 0) * 100) / 100;
    say(`\n  That's ${back} hours ${record.per} back.`);
    const checking = await ask.number("How many hours do people now spend checking what the AI did? Enter if you don't know:", { blank: true });
    if (checking) record.checking.push({ hours: checking });

    if (back > 0) {
      say(`\n  ${c("1", "2. Where they went.")} Only what you know. The rest can stay blank.`);
      while (await ask.yes("\n  Do you know where some of the hours went?")) {
        const to = await ask.choice("What did they go on?", Object.entries(WENT));
        const line = { to, what: await ask.must("Say what, in a few words:"), hours: await ask.number(`How many hours ${record.per}?`), proof: await ask.choice("How do you know?", [["accounts", "Finance can point to it in the accounts"], ["measured", "We measured it"], ["said", "Somebody told me"]]) };
        if (to === "sold" || to === "cost") {
          const money = await ask.number("Worth how much a quarter? Enter if you don't know:", { blank: true });
          if (money !== null) line.money = money;
          if (line.proof === "accounts") line.confirmedBy = await ask.text("Who in finance confirmed it?");
        }
        record.went.push(line);
      }
      const cost = await ask.number("\n  What does the AI cost a quarter? Enter if you don't know:", { blank: true });
      if (cost !== null) record.aiCost = cost;
    }

    say(`\n  ${c("1", "3. How far you trust it.")}`);
    const name = await ask.text("What do you call the AI doing this? Enter to skip:");
    if (name) record.ai.name = name;
    const does = await ask.choice("How much does it do on its own?", [...GRADES.map((g) => [g, `It ${GRADE_TEXT[g]}`]), DONT_KNOW]);
    if (does) record.ai.does = does;
    record.ai.stoppedBy = await ask.text("Who can stop it? A name, or Enter if nobody can:");
    if (await ask.yes("Is there a written standard for how good is good enough?")) {
      record.ai.standard = { right: await ask.number("What per cent has to be right?", { max: 100 }), cases: await ask.number("Over at least how many cases?", { whole: true }), writtenOn: (await ask.text("When was it written? YYYY-MM-DD, or Enter:")) || undefined };
    }
    if (await ask.yes("Has it been tested on your own cases, with the right answers marked?")) {
      const of = await ask.number("How many cases?", { whole: true });
      record.ai.test = { of, right: await ask.number("How many did it get right?", { whole: true, max: of }), serious: await ask.number("How many mistakes were serious? Enter if you don't know:", { whole: true, blank: true }), on: (await ask.text("When? YYYY-MM-DD, or Enter for today:")) || today() };
    }

    say(`\n  ${c("1", "4. What people can do without it.")}`);
    if (await ask.yes("Has anyone been given fresh cases to do without the AI, and had them marked?")) {
      const of = await ask.number("How many cases?", { whole: true });
      record.learning.push({ on: (await ask.text("When? YYYY-MM-DD, or Enter for today:")) || today(), of, right: await ask.number("How many did they get right?", { whole: true, max: of }), withoutAI: true });
    }
    const d = new Date();
    d.setDate(d.getDate() + 90);
    record.nextReview = d.toISOString().slice(0, 10);

    mkdirSync(FOLDER, { recursive: true });
    let file = join(FOLDER, `${slug(record.work)}.json`);
    for (let i = 2; existsSync(file); i++) file = join(FOLDER, `${slug(record.work)}-${i}.json`);
    save(file, record);
    const r = read(record);
    if (!r.ok) throw new Trouble(`Saved to ${file}, but something needs putting right:\n${r.problems.map((p) => `    ${p.where}: ${p.what}`).join("\n")}`);
    say(`\n${terminal(r, { colour, width })}\n`);
    say(`  Saved to ${file}. Look again on ${record.nextReview}.\n  Write down what you decide with: ${c("1", `${ME} decide`)}\n`);
  } finally {
    ask.close();
  }
}

async function decide(file) {
  const path = pick(file);
  const { record, r } = load(path);
  const ask = asker();
  try {
    say(`\n${terminal(r, { colour, width })}\n`);
    const last = record.reviews?.at(-1);
    if (last?.at) {
      const changed = since(last.at, snapshot(r));
      say(`  ${c("1", `Since the last review, on ${last.on}`)}`);
      say(changed.length ? changed.map((l) => `  · ${l}`).join("\n") : "  · Nothing on the record has changed.");
    }
    const decision = await ask.choice("What have you decided?", Object.entries(DECISIONS));
    if (decision === "more" && r.trust.verdict !== "ready") {
      say(`\n  ${sentences(r).trust}`);
      for (const m of r.trust.missing) say(`  · ${m.text}`);
      if (!(await ask.yes("  You can still decide it. Go ahead?"))) {
        say("\n  Nothing was written down.\n");
        return;
      }
    }
    let by;
    do {
      by = await ask.must("Who decided? One person's name:");
      if (!isPerson(by)) say("  A person, not a team.");
    } while (!isPerson(by));
    const why = await ask.must("Why, in a sentence:");
    const next = await ask.text("When will you look again? YYYY-MM-DD, or Enter for ninety days:");
    const d = new Date();
    d.setDate(d.getDate() + 90);
    record.nextReview = /^\d{4}-\d{2}-\d{2}$/.test(next) ? next : d.toISOString().slice(0, 10);
    record.reviews = [...(record.reviews ?? []), { on: today(), by, decision, why, at: snapshot(r) }];
    save(path, record);
    say(`\n  Written down in ${path}. Next look: ${record.nextReview}.`);
    if (decision === "less" || decision === "stop") say("  This keeps the decision. It doesn't change what the AI does, so somebody still has to do that.");
    say();
  } finally {
    ask.close();
  }
}

function check(file, flags) {
  const path = pick(file);
  const { r } = load(path);
  if (flags.has("--json")) say(JSON.stringify({ file: path, ...r, words: sentences(r) }, null, 2));
  else say(`\n${terminal(r, { colour, width, brief: flags.has("--brief") })}\n`);
  const stops = r.findings.some((f) => f.level === "stop");
  process.exitCode = stops || (flags.has("--strict") && r.findings.length) ? 1 : 0;
}

function page(file) {
  const path = pick(file);
  const { record, r } = load(path);
  const out = path.replace(/\.json$/i, "") + ".md";
  writeFileSync(out, markdown(r, record));
  say(`  Written to ${relative(process.cwd(), out) || out}`);
}

const KNOWN = { check: ["--json", "--brief", "--strict"] };

async function main() {
  const [command = "help", ...rest] = process.argv.slice(2);
  const flags = new Set(rest.filter((a) => a.startsWith("--")));
  const files = rest.filter((a) => !a.startsWith("--"));
  const odd = [...flags].find((f) => !(KNOWN[command] ?? []).includes(f));
  if (odd && KNOWN[command]) throw new Trouble(`${command} doesn't take ${odd}. It takes ${KNOWN[command].join(", ")}.`);
  if (files.length > 1) throw new Trouble("One record at a time, please.");
  if (command === "demo") return demo();
  if (command === "start") return start();
  if (command === "check") return check(files[0], flags);
  if (command === "decide") return decide(files[0]);
  if (command === "page") return page(files[0]);
  if (command === "mcp") return (await import("./mcp.mjs")).serve();
  if (["help", "--help", "-h"].includes(command)) return say(HELP);
  if (["version", "--version", "-v"].includes(command)) return say(`rules ${RULES_VERSION}`);
  throw new Trouble(`I don't know "${command}". Try: ${ME} help`);
}

main().catch((e) => {
  if (!(e instanceof Trouble)) throw e;
  process.stderr.write(`\n  ${e.message}\n\n`);
  process.exitCode = 2;
});
