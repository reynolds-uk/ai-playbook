// An MCP server over standard input and output, so an AI assistant can use the same rules.
// It reads records inside the folder it was started in. It can't write, send or decide anything.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline";

import { RULES_VERSION, read, sentences, since, snapshot } from "./rules.mjs";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const MAX = 1_000_000;
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const RECORD = {
  type: "object",
  description: "A Follow the hours record. Call how_to_ask for the fields and the questions.",
  additionalProperties: true,
};

const TOOLS = [
  {
    name: "how_to_ask",
    title: "How to ask",
    description: "The questions to ask somebody about one piece of work AI now helps with, and the shape of the record to put the answers in. Call this first.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: READ_ONLY,
  },
  {
    name: "check_hours",
    title: "Check the hours",
    description: "Read one record by fixed rules: where the hours AI gave back went, what reached the accounts, whether the AI has earned what it does, whether people can still do the work, and the one thing to do first. Give either record or file.",
    inputSchema: { type: "object", properties: { record: RECORD, file: { type: "string", description: "Path to a record inside the current folder." } }, additionalProperties: false },
    annotations: READ_ONLY,
  },
  {
    name: "what_changed",
    title: "What changed",
    description: "Compare a record with its last review, or with an earlier record, and say what changed.",
    inputSchema: { type: "object", properties: { record: RECORD, file: { type: "string" }, earlier: RECORD, earlierFile: { type: "string" } }, additionalProperties: false },
    annotations: READ_ONLY,
  },
  {
    name: "list_records",
    title: "List the records",
    description: "The records in ai-playbook/hours, with the headline and the next review date for each.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: READ_ONLY,
  },
];

export const HOW = `Ask one question at a time. "I don't know" is a useful answer: leave the field out and the rules will say so.
Never fill in a figure, a name or a date the person didn't give you.

1. The work: what it is, hours for how long (a week, a month, a case), and the one person who answers for it.
2. The tasks: hours before AI and hours now, for each. Did doing it teach people the job (lot, little, unknown)? Does a law, a contract or a client require it?
3. Checking: how many hours somebody now spends checking what the AI did.
4. Where the hours went. For each part: sold (a customer paid for it), cost (spending that stopped), customers (better or faster for them), learning (people learning) or other. Say what, how many hours, and the proof: accounts (finance can point to it), measured, or said (somebody told them). Money only for sold and cost, with the name of whoever confirmed it.
5. The AI: does it observe, recommend (draft), prepare (do it, for approval) or act (nobody checks first)? Who can stop it? Is there a written standard, dated? Has it been tested on their own cases, and were any mistakes serious?
6. People: has anyone done fresh cases without the AI, and had them marked?

{
  "followTheHours": 1,
  "work": "Contract renewals", "per": "a month", "owner": "one person's name",
  "tasks": [{ "name": "", "before": 0, "after": 0, "taught": "lot", "how": "automate", "required": false }],
  "checking": [{ "who": "", "hours": 0 }],
  "went": [{ "to": "sold", "what": "", "hours": 0, "proof": "accounts", "money": 0, "confirmedBy": "" }],
  "aiCost": 0, "currency": "£", "moneyPer": "quarter",
  "ai": { "name": "", "does": "recommend", "wants": "prepare", "stoppedBy": "",
          "standard": { "right": 95, "cases": 40, "writtenOn": "YYYY-MM-DD" },
          "test": { "right": 0, "of": 0, "serious": 0, "on": "YYYY-MM-DD" }, "changedOn": "YYYY-MM-DD" },
  "learning": [{ "on": "YYYY-MM-DD", "right": 0, "of": 0, "withoutAI": true }],
  "nextReview": "YYYY-MM-DD"
}

Then call check_hours. Give the person its words as they are. It says what's missing. They decide.`;

class Refused extends Error {}

function fromFile(file, root) {
  const path = resolve(root, file);
  if (!existsSync(path)) throw new Refused(`There's no file at ${file}.`);
  const real = realpathSync(path);
  const base = realpathSync(root);
  if (real !== base && !real.startsWith(base + sep)) throw new Refused("That file is outside the folder this was started in.");
  if (!real.endsWith(".json")) throw new Refused("A record is a .json file.");
  if (statSync(real).size > MAX) throw new Refused("That file is too big to be a record.");
  try {
    return JSON.parse(readFileSync(real, "utf8"));
  } catch {
    throw new Refused(`${file} isn't valid JSON.`);
  }
}

function good(record) {
  const r = read(record);
  if (!r.ok) throw new Refused(`The record needs putting right first:\n${r.problems.map((p) => `${p.where}: ${p.what}`).join("\n")}`);
  return r;
}

/** Run one tool. Exported so it can be tested without starting a server. */
export function call(name, args = {}, root = process.cwd()) {
  const get = (rec, file, which) => {
    if (rec && file) throw new Refused(`Give the ${which} record or its file, not both.`);
    if (rec) return rec;
    if (file) return fromFile(String(file), root);
    return null;
  };
  if (name === "how_to_ask") return { text: HOW };
  if (name === "check_hours") {
    const record = get(args.record, args.file, "");
    if (!record) throw new Refused("Give a record or a file.");
    const r = good(record);
    const s = sentences(r);
    return { text: [s.headline, s.split, s.checking, s.money, s.trust, s.sample, s.people, "", `Do this first: ${s.first}`, ...(r.findings.length > 1 ? ["", "Then:", ...r.findings.slice(1).map((f) => `- ${f.title}. ${f.next}`)] : [])].filter((l, i, a) => l || a[i - 1]).join("\n"), data: r };
  }
  if (name === "what_changed") {
    const record = get(args.record, args.file, "current");
    if (!record) throw new Refused("Give a record or a file.");
    const now = snapshot(good(record));
    const earlier = get(args.earlier, args.earlierFile, "earlier");
    const was = earlier ? snapshot(good(earlier)) : record.reviews?.at(-1)?.at;
    if (!was) throw new Refused("There's no earlier review on this record to compare it with.");
    const lines = since(was, now);
    return { text: lines.length ? lines.join("\n") : "Nothing on the record has changed.", data: { was, now, changed: lines } };
  }
  if (name === "list_records") {
    const dir = join(root, "ai-playbook", "hours");
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : [];
    const list = files.map((f) => {
      const file = relative(root, join(dir, f));
      try {
        const record = fromFile(file, root);
        return { file, work: record.work, headline: sentences(good(record)).headline, nextReview: record.nextReview ?? null };
      } catch (e) {
        return { file, problem: e.message };
      }
    });
    return { text: list.length ? list.map((x) => `${x.file}: ${x.problem ?? `${x.work}. ${x.headline}${x.nextReview ? ` Next review ${x.nextReview}.` : ""}`}`).join("\n") : "There are no records in ai-playbook/hours yet.", data: { records: list } };
  }
  throw new Refused(`There's no tool called ${name}.`);
}

/** Answer one message. Returns null when no answer is due. */
export function answer(msg, root = process.cwd()) {
  const reply = (result) => ({ jsonrpc: "2.0", id: msg.id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id: msg?.id ?? null, error: { code, message } });
  if (msg === null || typeof msg !== "object" || Array.isArray(msg) || typeof msg.method !== "string") return msg && typeof msg === "object" && ("result" in msg || "error" in msg) ? null : fail(-32600, "Not a request.");
  if (msg.id === undefined) return null;
  switch (msg.method) {
    case "initialize":
      return reply({
        protocolVersion: VERSIONS.includes(msg.params?.protocolVersion) ? msg.params.protocolVersion : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "follow-the-hours", title: "Follow the hours", version: RULES_VERSION },
        instructions: "Follows the hours AI gives back on one piece of work: where they went, what reached the accounts, whether the AI has earned what it does, and whether people can still do it. The answers come from fixed rules. Read only.",
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      if (!TOOLS.some((t) => t.name === msg.params?.name)) return fail(-32602, `There's no tool called ${msg.params?.name}.`);
      try {
        const { text, data } = call(msg.params.name, msg.params.arguments ?? {}, root);
        return reply({ content: [{ type: "text", text }], ...(data ? { structuredContent: data } : {}) });
      } catch (e) {
        if (!(e instanceof Refused)) return fail(-32603, "Something went wrong reading that.");
        return reply({ content: [{ type: "text", text: e.message }], isError: true });
      }
    }
    default:
      return fail(-32601, `${msg.method} isn't supported.`);
  }
}

export function serve() {
  const rl = createInterface({ input: process.stdin });
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Not valid JSON." } })}\n`);
      return;
    }
    const out = answer(msg);
    if (out) process.stdout.write(`${JSON.stringify(out)}\n`);
  });
}
