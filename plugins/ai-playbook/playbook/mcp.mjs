// An MCP server over standard input and output, so an AI assistant can use the same questions and the same rules.
// It reads and writes the files in one folder and nothing else. It can't decide anything: a decision needs a person's
// name and their reason. Started with --read-only, it can't write at all.
import { createInterface } from "node:readline";

import * as bot from "./assistant.mjs";
import { AIMS, VERSION } from "./core.mjs";
import { boardPage } from "./pages.mjs";
import { Trouble, findFolder, folderIn, openStore, todayHere } from "./store.mjs";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const READS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITES = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const WORK = { type: "string", description: "The id of the piece of work, as this_week lists it. Its name works too." };
const ANSWERS = { type: "object", description: "Answers by question id, such as { \"owner\": \"Sam Lee\", \"steps\": \"Open it, key it in, file it\" }. next_question says how each one is answered. Use \"none\" when they were asked and there's no answer. For the questions about a single step, use \"step\", with one value or a list of values in the order asked.", additionalProperties: true };
const DAY = { type: "string", description: "YYYY-MM-DD" };
const tool = (name, title, description, properties, required, annotations) => ({ name, title, description, inputSchema: { type: "object", properties, ...(required.length ? { required } : {}), additionalProperties: false }, annotations });

const TOOLS = [
  tool("this_week", "What needs somebody this week", "The strategy, what needs a decision or a job doing this week, and everything by stage. Call this first.", {}, [], READS),
  tool("next_question", "The next question", "The next question to put to the person, in the words to use, with how to answer it. Leave work out to ask about the business itself. Ask one at a time.", { work: WORK, question: { type: "string", description: "A question id, to ask one again." } }, [], READS),
  tool("show_work", "Where one piece of work stands", "What's wrong with it and what to do first, the sorted steps, the jobs, and what can be decided.", { work: WORK }, ["work"], READS),
  tool("set_strategy", "Write the strategy down", "Write down what the business has to get right this year, what it wants AI for in order, and what AI must never do without a person. Only what they told you.", { goal: { type: "string" }, want: { type: "array", items: { type: "string", enum: Object.keys(AIMS) }, description: Object.entries(AIMS).map(([k, v]) => `${k}: ${v}`).join(". ") }, never: { type: "string" } }, [], WRITES),
  tool("add_work", "Add a piece of work", "Add one piece of work, such as Supplier invoices. Only put in answers the person gave you. Returns the next question to ask.", { name: { type: "string", description: "What they call it." }, id: { type: "string", description: "The file name, without .json. Leave it out and one is made from the name." }, answers: ANSWERS }, ["name"], WRITES),
  tool("answer_questions", "Write answers down", "Write down one or more of the person's answers. Never put in a name, a figure or a date they didn't give you. Returns the next question.", { work: WORK, answers: ANSWERS }, ["work", "answers"], WRITES),
  tool("add_job", "Add a job", "Add something to do, with the person who'll do it and when. Ask for both.", { work: WORK, what: { type: "string" }, who: { type: "string", description: "One person's name." }, by: DAY }, ["work", "what", "who", "by"], WRITES),
  tool("close_job", "Finish, drop or move a job", "Mark a job done or dropped, or give it a new date.", { work: WORK, job: { type: "integer" }, how: { type: "string", description: "done, dropped, or a new date as YYYY-MM-DD." } }, ["work", "job", "how"], WRITES),
  tool("record_decision", "Write a decision down", "Write down a decision a person has made and told you about. You can't decide, suggest a name or make up a reason. If they haven't said who decided and why, ask. show_work lists what can be decided.", { work: WORK, decision: { type: "string", enum: ["go", "stay", "more", "less", "stop", "restart"] }, by: { type: "string", description: "The name of the person who decided." }, why: { type: "string", description: "Their reason, in their words." }, next: { type: "string", description: "When they'll decide again, YYYY-MM-DD. Thirty days on if left out." } }, ["work", "decision", "by", "why"], WRITES),
  tool("board_page", "The page for the board", "Writes one page for the board beside the files, and says where it is.", {}, [], WRITES),
];
const listed = (readOnly) => TOOLS.filter((t) => !readOnly || t.annotations.readOnlyHint);

/** Run one tool. Exported so it can be tested without starting a server. */
export function call(name, args = {}, { root = process.cwd(), readOnly = false, today = todayHere() } = {}) {
  const store = openStore(findFolder(root) ?? folderIn(root));
  const at = () => store.find(String(args.work ?? ""));
  if (!listed(readOnly).some((t) => t.name === name)) throw new Trouble(TOOLS.some((t) => t.name === name) ? "This was started read-only, so it can't write anything down." : `There's no tool called ${name}.`);
  switch (name) {
    case "this_week": {
      const out = bot.deskText(store, today);
      const q = bot.askStrategy(store.strategy());
      const next = !q.data.done ? `Nothing has been said about ${store.ids().length ? "part of the strategy" : "the business"} yet. Ask this, then call set_strategy:\n\n${q.text}` : !store.ids().length ? "There's no work here yet. Ask what they're using AI for, or thinking of, then call add_work." : "";
      return { ...out, text: [out.text, next].filter(Boolean).join("\n\n") };
    }
    case "next_question": {
      if (!args.work) return bot.askStrategy(store.strategy());
      const id = at();
      return bot.ask(store.load(id), id, today, args.question);
    }
    case "show_work": {
      const id = at();
      return bot.show(store.load(id), id, today);
    }
    case "set_strategy": {
      const given = Object.fromEntries(["goal", "want", "never"].filter((k) => args[k] !== undefined).map((k) => [k, args[k]]));
      if (!Object.keys(given).length) throw new Trouble("Give goal, want or never.");
      return bot.tellStrategy(store, given);
    }
    case "add_work":
      return bot.add(store, { name: args.name, id: args.id, answers: args.answers }, today);
    case "answer_questions":
      return bot.answer(store, at(), args.answers, today);
    case "add_job":
      return bot.job(store, at(), { what: args.what, who: args.who, by: args.by }, today);
    case "close_job":
      return bot.job(store, at(), { close: args.job, how: args.how }, today);
    case "record_decision":
      return bot.decideOn(store, at(), { decision: args.decision, by: args.by, why: args.why, next: args.next }, today);
    default: {
      const file = store.write(`board-${today}.html`, boardPage(store.all().items, store.strategy(), today));
      return { text: `Written to ${file}`, data: { file } };
    }
  }
}

/** Answer one message. Returns null when no answer is due. */
export function answer(msg, options = {}) {
  const reply = (result) => ({ jsonrpc: "2.0", id: msg.id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id: msg?.id ?? null, error: { code, message } });
  if (msg === null || typeof msg !== "object" || Array.isArray(msg) || typeof msg.method !== "string") return msg && typeof msg === "object" && ("result" in msg || "error" in msg) ? null : fail(-32600, "Not a request.");
  if (msg.id === undefined) return null;
  switch (msg.method) {
    case "initialize":
      return reply({
        protocolVersion: VERSIONS.includes(msg.params?.protocolVersion) ? msg.params.protocolVersion : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "how-i-run-it", title: "How I run it", version: VERSION },
        instructions: `A playbook for deciding where AI goes in a business: the strategy, a few decisions about each piece of work, and the jobs and dates that keep it moving. Fixed rules work out what's wrong and what to do first. Start with this_week.\n${bot.MANNERS.map((m) => `- ${m}`).join("\n")}`,
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: listed(options.readOnly) });
    case "tools/call": {
      if (!TOOLS.some((t) => t.name === msg.params?.name)) return fail(-32602, `There's no tool called ${msg.params?.name}.`);
      try {
        const { text, data } = call(msg.params.name, msg.params.arguments ?? {}, options);
        return reply({ content: [{ type: "text", text }], ...(data ? { structuredContent: data } : {}) });
      } catch (e) {
        if (!(e instanceof Trouble)) return fail(-32603, "Something went wrong with that.");
        return reply({ content: [{ type: "text", text: e.message }], isError: true });
      }
    }
    default:
      return fail(-32601, `${msg.method} isn't supported.`);
  }
}

export function serve(options = {}) {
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
    const out = answer(msg, options);
    if (out) process.stdout.write(`${JSON.stringify(out)}\n`);
  });
}
