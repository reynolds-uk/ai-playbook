// How I run it: the rules.
//
// Strategy first, then a few decisions about each piece of work, then the jobs and dates that keep it moving.
// Plain functions: no files, no network, no clock and no AI model. Give them today's date when it matters.
import { nextQuestion as nextAboutStep, place, readSteps, report } from "./sort.mjs";

export const VERSION = "1.0.0";

// ---------- the words

/** What a business can want AI for. */
export const AIMS = {
  sell: "Win or sell more",
  serve: "Serve customers better",
  save: "Cost less to run",
  learn: "Teach people more",
};

/** The five stages, what happens in each, and what has to be shown before the work moves on. */
export const STAGES = [
  { id: "ideation", name: "Ideation", does: "Shaping the idea", show: "Would somebody pay for it, or do the people who'd use it say they would?" },
  { id: "design", name: "Design", does: "Testing it with the people who'd use it", show: "Has it been tried by those people, on their own work?" },
  { id: "execution", name: "Execution", does: "Building it and measuring it", show: "Is it better than what you did before, by your own measure?" },
  { id: "acceleration", name: "Acceleration", does: "Making it faster or cheaper", show: "Is it faster or cheaper, and just as good?" },
  { id: "scaling", name: "Scaling", does: "Taking it to the next team or market", show: "Did it work for the next team without being rebuilt?" },
];
export const STOPPED = "stopped";
const stageAt = (id) => STAGES.findIndex((s) => s.id === id);
export const stageName = (id) => (id === STOPPED ? "Stopped" : STAGES[stageAt(id)]?.name ?? "");

/** How much software does on its own. Each grade is earned. */
export const GRADES = {
  observe: "It watches, and its work is held back and compared",
  recommend: "It drafts, and a person decides",
  prepare: "It does the work, and a person approves it",
  act: "It acts, and nobody checks first",
};
const GRADE = Object.keys(GRADES);

export const PROOF = { accounts: "It's in the accounts", measured: "We measured it", said: "Somebody told me" };

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const text = (v) => (typeof v === "string" ? v.trim() : "");
const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const endless = (t) => text(t).replace(/[.\s]+$/, "");
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function isDate(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
export function daysOn(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function longDate(iso, year = false) {
  const [y, m, d] = iso.split("-").map(Number);
  const th = d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th";
  return `${d}${th} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]}${year ? ` ${y}` : ""}`;
}

// "the team", "IT", "tbc" and a tool's name aren't people who can answer for something.
const NOT_PEOPLE = new Set(["", "it", "ai", "tbc", "tba", "n/a", "na", "none", "nobody", "no one", "anyone", "everyone", "everybody", "someone", "somebody", "unknown", "us", "we", "me", "ops", "hr", "finance", "legal", "sales", "marketing", "operations", "management", "board", "claude", "chatgpt", "copilot", "gemini", "cursor", "codex", "assistant", "agent", "vendor", "supplier", "don't know", "dont know", "not sure"]);
export function isPerson(v) {
  const t = text(v).toLowerCase().replace(/^(the|our|my|your|an?)\s+/, "");
  return !NOT_PEOPLE.has(t) && /\p{L}/u.test(t) && !/\b(team|department|dept|committee|group|unknown|find out)\b/.test(t);
}

// ---------- the strategy

export const STRATEGY = [
  { id: "goal", kind: "text", ask: "What does the business have to get right this year?", why: "One line, in the words you'd use out loud. Everything else is compared with it." },
  { id: "want", kind: "rank", ask: "What do you want AI for?", why: "Put them in order, most wanted first. Leave out any you don't want.", options: AIMS },
  { id: "never", kind: "text", ask: "What should it never do here without a person?", why: "One line. For example: promise a customer money.", none: "Nobody has said" },
];

export function putStrategy(strategy, id, value) {
  const q = STRATEGY.find((x) => x.id === id);
  if (!q) return { problem: `There's no question called ${id}. They are: ${STRATEGY.map((x) => x.id).join(", ")}.` };
  const next = { playbook: 1, ...strategy };
  if (q.none && (value === "none" || value === null)) {
    next[id] = "";
    return { strategy: next };
  }
  if (q.kind === "rank") {
    const list = (Array.isArray(value) ? value : String(value).split(/[\s,]+/)).filter(Boolean);
    if (!list.length || list.some((x) => !Object.hasOwn(AIMS, x)) || new Set(list).size !== list.length) return { problem: `List what you want, most wanted first, from: ${Object.keys(AIMS).join(", ")}.` };
    next[id] = list;
  } else {
    if (!text(value)) return { problem: "Say it in one line." };
    next[id] = text(value);
  }
  return { strategy: next };
}
export const nextAboutStrategy = (s) => STRATEGY.find((q) => s?.[q.id] === undefined) ?? null;

// ---------- the questions about a piece of work

const built = (w) => stageAt(w.stage) >= 2;
const going = (w) => stageAt(w.stage) >= 3;
const live = (w) => w.stage !== STOPPED;
const usesAI = (w) => w.ai?.does !== "none";
const trusted = (w) => GRADE.indexOf(w.ai?.does) >= 2;
const choices = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));

/** In the order they're asked. What isn't needed yet isn't asked yet. */
export const QUESTIONS = [
  { id: "stage", kind: "choice", ask: "Where has it got to?", why: "Ideas count. Choosing between them is most of the job.", short: "Stage", options: STAGES.map((s) => ({ value: s.id, label: `${s.name}. ${s.does}` })) },
  { id: "aim", kind: "choice", ask: "What's it mainly for?", why: "Pick one. If nobody can, settle that before anything else.", short: "For", options: choices(AIMS), none: "Nobody can say", when: live },
  { id: "owner", kind: "person", ask: "Who answers for it?", why: "One person. A team can't be on the hook.", short: "Answers for it", none: "Nobody does yet", when: live },
  { id: "steps", kind: "steps", ask: "How is the work done today? List the steps, roughly.", why: "One at a time, or several with commas. Include the waiting. Each step then gets two or three quick questions, to decide whether to delete it, automate it or keep a person on it.", short: "Steps", none: "It's new, so there are no steps yet", when: live },
  { id: "stopIf", kind: "text", ask: "What would make you stop?", why: "One line, written now while nobody is attached to it. For example: customers wait longer than they do today.", short: "Stop if", none: "Nobody has said", when: live },
  { id: "decideBy", kind: "date", ask: "When will you next decide whether it carries on?", why: "Pick a day. This will bring it back to you.", short: "Next decision", suggest: (w, today) => daysOn(today, 30), when: live },
  { id: "ai.does", kind: "choice", ask: "How much does the AI do on its own today?", why: "What it does now, whatever the plan says.", short: "The AI", options: [...choices(GRADES), { value: "none", label: "There's no AI in this one" }], none: "I don't know", when: (w) => live(w) && built(w) },
  { id: "ai.stoppedBy", kind: "person", ask: "Who can switch it off?", why: "The person who would do it tonight if they had to.", short: "Can switch it off", none: "Nobody, or I don't know", when: (w) => live(w) && built(w) && trusted(w) },
  { id: "ai.standard", kind: "group", ask: "How good does it have to be?", gate: "Have you written down how good it has to be?", why: "Write it before you test, so the result can't move it.", short: "The standard", none: "It isn't written down", when: (w) => live(w) && built(w) && usesAI(w), fields: [
    { id: "right", kind: "number", max: 100, ask: "What per cent has to be right?" },
    { id: "cases", kind: "number", whole: true, ask: "Over at least how many cases?" },
  ] },
  { id: "ai.test", kind: "group", ask: "How did it do?", gate: "Has it been tested on real cases of your own?", why: "The supplier's figures don't count. Yours do.", short: "The test", none: "It hasn't been tested", when: (w) => live(w) && built(w) && usesAI(w), fields: [
    { id: "of", kind: "number", whole: true, ask: "How many cases?" },
    { id: "right", kind: "number", whole: true, ask: "How many did it get right?" },
    { id: "serious", kind: "number", whole: true, ask: "How many of the mistakes were serious?" },
  ] },
  { id: "results", kind: "entries", ask: "What has it changed?", why: "Money only counts when finance can point to it. Anything else is still worth writing down as a claim.", short: "Changed", one: "result", none: "Nothing anybody can point to", when: (w) => live(w) && going(w), fields: [
    { id: "what", kind: "text", ask: "What's different, in a few words?" },
    { id: "proof", kind: "choice", ask: "How do you know?", options: choices(PROOF) },
    { id: "money", kind: "number", ask: "Worth how much a quarter?", optional: true },
    { id: "confirmedBy", kind: "person", ask: "Who in finance confirmed it?", optional: true, when: (e) => e.proof === "accounts" },
  ] },
];
export const question = (id) => QUESTIONS.find((q) => q.id === id) ?? null;

const get = (o, path) => path.split(".").reduce((v, k) => (isObj(v) ? v[k] : undefined), o);
function set(o, path, value) {
  const [k, ...rest] = path.split(".");
  const next = { ...(isObj(o) ? o : {}) };
  if (rest.length) next[k] = set(next[k], rest.join("."), value);
  else if (value === undefined) delete next[k];
  else next[k] = value;
  return next;
}
const applies = (q, w) => !q.when || q.when(w);
export function current(q, w) {
  const v = get(w, q.id);
  return v === null || v === "" || (Array.isArray(v) && !v.length) ? undefined : v;
}
const asked = (q, w) => current(q, w) !== undefined || (w.noAnswer ?? []).includes(q.id);
/** The step still being asked about: { i, step, q }, or null when every step has a pile. */
export function stepToAsk(w) {
  const i = (w.steps ?? []).findIndex((s) => !s.moved && nextAboutStep(s.answers));
  return i < 0 ? null : { i, step: w.steps[i], q: nextAboutStep(w.steps[i].answers) };
}

export const questionsFor = (w) => QUESTIONS.filter((q) => applies(q, w)).map((q) => ({ q, answer: current(q, w), noAnswer: (w.noAnswer ?? []).includes(q.id) }));
export const nextQuestion = (w) => QUESTIONS.find((q) => applies(q, w) && (!asked(q, w) || (q.id === "steps" && stepToAsk(w)))) ?? null;
export function progress(w) {
  const all = QUESTIONS.filter((q) => applies(q, w));
  return { done: all.filter((q) => asked(q, w)).length, of: all.length };
}

/** Read one answer. Returns { value } or { problem }. */
export function checkField(f, raw) {
  const v = typeof raw === "string" ? raw.trim() : raw;
  if (f.kind === "text") return typeof v === "string" && v ? { value: v } : { problem: "Say it in a few words." };
  if (f.kind === "person") return isPerson(v) ? { value: v } : { problem: "One person's name, please. A team or a tool can't answer for it." };
  if (f.kind === "number") {
    const n = typeof v === "number" ? v : typeof v === "string" && /\d/.test(v) ? Number(v.replace(/[£$€,%\s]/g, "")) : NaN;
    if (!Number.isFinite(n) || n < 0) return { problem: "A number, please, nought or more." };
    if (f.whole && !Number.isInteger(n)) return { problem: "A whole number, please." };
    if (f.max !== undefined && n > f.max) return { problem: `${f.max} at most, please.` };
    return { value: n };
  }
  if (f.kind === "date") return isDate(v) ? { value: v } : { problem: "A date, please, written YYYY-MM-DD." };
  const s = String(v ?? "").toLowerCase();
  const hit = f.options?.find((o) => o.value === s || o.label.toLowerCase() === s);
  return hit ? { value: hit.value } : { problem: `One of: ${(f.options ?? []).map((o) => o.value).join(", ")}.` };
}
function readFields(q, raw) {
  if (!isObj(raw)) return { problem: `Give ${q.fields.map((f) => f.id).join(", ")}.` };
  const odd = Object.keys(raw).find((k) => !q.fields.some((f) => f.id === k));
  if (odd) return { problem: `There's no field called ${odd}. Use ${q.fields.map((f) => f.id).join(", ")}.` };
  const out = {};
  for (const f of q.fields) {
    if (f.when && !f.when(out)) continue;
    const v = raw[f.id];
    if (v === undefined || v === null || v === "") {
      if (f.optional) continue;
      return { problem: `${f.id} is missing. ${f.ask}` };
    }
    const got = checkField(f, v);
    if (got.problem) return { problem: `${f.id}: ${got.problem}` };
    out[f.id] = got.value;
  }
  if (out.of !== undefined && (out.right > out.of || (out.serious ?? 0) > out.of - out.right)) return { problem: "Those don't add up. Check how many were right and how many mistakes there were." };
  return { value: out };
}

/** Put one answer on a piece of work. Returns { work } or { problem }, and never changes what it was given. */
export function put(w, id, raw) {
  const q = question(id);
  if (!q) return { problem: `There's no question called ${id}. They are: ${QUESTIONS.map((x) => x.id).join(", ")}.` };
  if (!applies(q, w)) return { problem: `${id} isn't needed for this one yet.` };
  const rest = (w.noAnswer ?? []).filter((x) => x !== id);
  const keep = (next, list) => (list.length ? { ...next, noAnswer: list } : set(next, "noAnswer", undefined));
  if (q.none && (raw === null || raw === undefined || (raw === "none" && !q.options?.some((o) => o.value === "none")))) return { work: keep(set(w, id, undefined), [...rest, id]) };
  let v = raw;
  if (["group", "entries"].includes(q.kind) && typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return { problem: "Write it as JSON." };
    }
  }
  let got;
  if (q.kind === "steps") {
    const list = Array.isArray(v) ? v.map((x) => (isObj(x) ? x : { name: String(x) })) : readSteps(v).map((name) => ({ name }));
    const was = w.steps ?? [];
    const steps = list.filter((x) => text(x.name)).slice(0, 20).map((x) => {
      const name = text(x.name);
      const old = was.find((s) => s.name === name);
      const answers = isObj(x.answers) ? x.answers : old?.answers ?? {};
      return { name, answers, ...(x.moved ?? old?.moved ? { moved: x.moved ?? old.moved } : {}) };
    });
    got = steps.length >= 2 ? { value: steps } : { problem: "Give at least two steps." };
  } else if (q.kind === "entries") {
    const read = (Array.isArray(v) ? v : [v]).map((e) => readFields(q, e));
    got = read.find((x) => x.problem) ?? { value: read.map((x) => x.value) };
  } else got = q.kind === "group" ? readFields(q, v) : checkField(q, v);
  return got.problem ? got : { work: keep(set(w, id, got.value), rest) };
}

export function inWords(q, v, currency = "£") {
  if (v === undefined) return "";
  if (q.kind === "choice") return q.options.find((o) => o.value === v)?.label ?? String(v);
  if (q.kind === "date") return longDate(v, true);
  if (q.id === "steps") {
    const c = report("", v).counts;
    return [c.delete && `${c.delete} to delete`, c.shrink && `${c.shrink} waiting`, c.automate && `${c.automate} to automate`, c.augment && `${c.augment} to augment`].filter(Boolean).join(", ") || plural(v.length, "step");
  }
  if (q.id === "ai.standard") return `${v.right}% right over ${v.cases} cases`;
  if (q.id === "ai.test") return `${v.right} of ${v.of} right, ${v.serious} serious`;
  if (q.id === "results") return v.map((r) => `${r.what}${r.money ? `, ${currency}${r.money.toLocaleString("en-GB")}` : ""}`).join("; ");
  return String(v);
}

// ---------- jobs

export function addJob(w, { what, who, by }) {
  if (!text(what)) return { problem: "Say what the job is." };
  if (!isPerson(who)) return { problem: "Name the person who'll do it. A team can't." };
  if (!isDate(by)) return { problem: "Say when it will be done, as YYYY-MM-DD." };
  const jobs = w.jobs ?? [];
  const id = jobs.reduce((n, j) => Math.max(n, j.id), 0) + 1;
  return { work: { ...w, jobs: [...jobs, { id, what: text(what), who: text(who), by }] }, id };
}
/** `how` is done, dropped or a new date. */
export function closeJob(w, id, how, today) {
  const job = (w.jobs ?? []).find((j) => String(j.id) === String(id));
  if (!job) return { problem: `There's no job ${id} here.` };
  if (how !== "done" && how !== "dropped" && !isDate(how)) return { problem: "Say done, dropped, or a new date as YYYY-MM-DD." };
  const next = isDate(how) ? { ...job, by: how, moved: (job.moved ?? 0) + 1 } : { ...job, [how]: today };
  return { work: { ...w, jobs: w.jobs.map((j) => (j === job ? next : j)) } };
}
export const openJobs = (w) => (w.stage === STOPPED ? [] : (w.jobs ?? []).filter((j) => !j.done && !j.dropped)).sort((a, b) => (a.by < b.by ? -1 : 1));

/** The first thing the sort says to do, if it isn't a job already. */
export function suggestedJob(w) {
  if (!w.steps?.length || stepToAsk(w)) return null;
  const first = report("", w.steps).first;
  if (!first) return null;
  const what = first.title;
  return (w.jobs ?? []).some((j) => j.what === what) ? null : { what, note: first.todo };
}

// ---------- what's wrong

const GITHUB = "https://github.com/reynolds-uk/ai-playbook/tree/main/tools/";
const more = (folder) => `${GITHUB}${folder}`;
/** In order of how much it matters. The first five can't wait. */
export const FLAGS = ["acts-unowned", "serious-mistake", "cannot-be-stopped", "ahead-of-evidence", "decision-due", "no-owner", "no-aim", "no-stop-line", "steps-not-sorted", "only-claimed"];

export function flagsFor(w, today) {
  if (w.stage === STOPPED) return [];
  const out = [];
  const flag = (id, level, title, next, tool) => out.push({ id, level, title, next, more: more(tool) });
  const ai = w.ai ?? {};
  const owner = isPerson(w.owner);
  if (trusted(w) && !owner) flag("acts-unowned", "now", "The AI is doing the work and nobody answers for it", "Put one person's name against it today, or move it back to drafting until you can.", "07-register");
  if (trusted(w) && ai.test?.serious > 0) flag("serious-mistake", "now", `${ai.test.serious === 1 ? "A serious mistake" : `${ai.test.serious} serious mistakes`} in the test, and it's still doing the work`, "Move it back to drafting, find out why, and run the same cases again.", "06-grades-and-gates");
  if (trusted(w) && !isPerson(ai.stoppedBy)) flag("cannot-be-stopped", "now", "Nobody is named who can switch it off", "Name the person, and have them practise.", "07-register");
  if (trusted(w) && !(ai.test?.serious > 0)) {
    const gap = !ai.standard ? "Nobody has written down how good it has to be." : !ai.test ? "It hasn't been tested on your own cases." : ai.test.of < ai.standard.cases ? `It's been tested on ${plural(ai.test.of, "case")}. Your standard says ${ai.standard.cases}.` : ai.test.right * 100 < ai.standard.right * ai.test.of ? `It got ${ai.test.right} of ${ai.test.of} right. Your standard is ${ai.standard.right}%.` : "";
    if (gap) flag("ahead-of-evidence", "now", "The AI is doing more than it has earned", `${gap} Move it back to drafting until that's put right.`, "06-grades-and-gates");
  }
  if (today && isDate(w.decideBy) && w.decideBy <= today) flag("decision-due", "now", w.decideBy === today ? "You said you'd decide today" : `You said you'd decide by ${longDate(w.decideBy)}`, `${STAGES[stageAt(w.stage)]?.show ?? "Carry on or stop?"}${endless(w.stopIf) ? ` You said you'd stop if ${low(endless(w.stopIf))}.` : ""}`, "03-stages-and-gates");
  if (!owner && !trusted(w)) flag("no-owner", "later", "Nobody answers for it", "Name one person. A team can't be on the hook.", "11-who-owns-it");
  if (!w.aim) flag("no-aim", "later", "Nobody has said what it's for", "Pick one thing. If you can't, it isn't ready.", "01-four-questions");
  if (!text(w.stopIf)) flag("no-stop-line", "later", "Nothing is written down that would make you stop", "Write one line, now.", "03-stages-and-gates");
  if (built(w) && !w.steps?.length) flag("steps-not-sorted", "later", "It's being built, and nobody has asked which steps should go", "List the steps and sort them. Delete first.", "02-delete-automate-augment");
  if (going(w) && !(w.results ?? []).some((r) => r.proof !== "said")) flag("only-claimed", "later", "Everything it's said to have done is still a claim", "Pick one result and ask finance, or measure it.", "04-two-columns");
  return out.sort((a, b) => FLAGS.indexOf(a.id) - FLAGS.indexOf(b.id));
}

// ---------- deciding

/** What can be decided about a piece of work where it stands. */
export function decisionsFor(w) {
  if (w.stage === STOPPED) return [{ id: "restart", label: "Start it again", note: "It goes back to ideation." }];
  const at = stageAt(w.stage);
  const grade = GRADE.indexOf(w.ai?.does);
  const out = [];
  if (at < STAGES.length - 1) out.push({ id: "go", label: `Go on to ${low(STAGES[at + 1].name)}` });
  out.push({ id: "stay", label: `Stay in ${low(STAGES[at].name)}` });
  if (at >= 2 && grade >= 0 && grade < 3) out.push({ id: "more", label: "Let the AI do more", note: GRADES[GRADE[grade + 1]] });
  if (at >= 2 && grade > 0) out.push({ id: "less", label: "Move the AI back", note: GRADES[GRADE[grade - 1]] });
  out.push({ id: "stop", label: "Stop" });
  return out;
}
/** What's missing if they want to go on, or let it do more. It doesn't prevent the decision. It goes on the record. */
export function missingFor(w, decision) {
  const out = [];
  if (decision !== "go" && decision !== "more") return out;
  if (!isPerson(w.owner)) out.push("nobody answers for it");
  if (!text(w.stopIf)) out.push("nothing is written down that would make you stop");
  if (decision === "more" || (w.stage === "execution" && usesAI(w))) {
    const { standard: s, test: t } = w.ai ?? {};
    if (!s) out.push("there's no written standard");
    if (!t) out.push("it hasn't been tested on your own cases");
    else {
      if (t.serious > 0) out.push("the test had a serious mistake");
      if (s && t.of < s.cases) out.push(`the test had ${t.of} cases and your standard says ${s.cases}`);
      if (s && t.right * 100 < s.right * t.of) out.push("the test fell short of your standard");
    }
  }
  return out;
}
export function decide(w, { decision, by, why, next, today }) {
  const options = decisionsFor(w);
  if (!options.some((o) => o.id === decision)) return { problem: `The decision is one of: ${options.map((o) => o.id).join(", ")}.` };
  if (!isPerson(by)) return { problem: "Name the person who decided. A team or an assistant can't." };
  if (!text(why)) return { problem: "Say why, in their own words." };
  if (next && !isDate(next)) return { problem: "Write the next date as YYYY-MM-DD." };
  const out = { ...w };
  const line = { on: today, decision, by: text(by), why: text(why), stage: w.stage };
  const missing = missingFor(w, decision);
  if (missing.length) line.missing = missing;
  const at = stageAt(w.stage);
  const grade = GRADE.indexOf(w.ai?.does);
  if (decision === "go") out.stage = STAGES[at + 1].id;
  if (decision === "restart") out.stage = STAGES[0].id;
  if (decision === "stop") out.stage = STOPPED;
  if (decision === "more" || decision === "less") out.ai = { ...w.ai, does: GRADE[grade + (decision === "more" ? 1 : -1)] };
  if (out.stage !== w.stage) line.to = out.stage;
  if (out.ai?.does !== w.ai?.does) line.ai = out.ai.does;
  if (decision === "stop") delete out.decideBy;
  else out.decideBy = next || daysOn(today, 30);
  out.decisions = [...(w.decisions ?? []), line];
  return { work: out, line };
}
export function decisionWords(d) {
  return { go: `Go on to ${low(stageName(d.to) || "the next stage")}`, stay: `Stay in ${low(stageName(d.stage))}`, more: "Let the AI do more", less: "Move the AI back", stop: "Stop", restart: "Start it again" }[d.decision] ?? d.decision;
}

// ---------- everything at once

/** `items` is [{ id, work }]. Works out this week, the board, what the work is aimed at and what it has brought in. */
export function readAll(items, strategy = {}, today) {
  const week = [];
  const soon = daysOn(today, 6);
  const all = items.map(({ id, work }) => {
    const flags = flagsFor(work, today);
    const sorted = work.steps?.length && !stepToAsk(work) ? report(work.name, work.steps) : null;
    // One line for each piece of work, with the worst thing first. The rest are on its own screen.
    const urgent = flags.filter((x) => x.level === "now" && x.id !== "decision-due");
    const due = flags.find((x) => x.id === "decision-due");
    for (const f of [urgent[0], due].filter(Boolean)) week.push({ kind: f.id === "decision-due" ? "decide" : "flag", id, name: work.name, title: f.title, next: f.next, others: f === urgent[0] ? urgent.length - 1 : 0, who: isPerson(work.owner) ? work.owner : null, on: f.id === "decision-due" ? work.decideBy : null, late: f.id !== "decision-due" || work.decideBy < today, rank: FLAGS.indexOf(f.id) });
    if (work.stage !== STOPPED && isDate(work.decideBy) && work.decideBy > today && work.decideBy <= soon) week.push({ kind: "decide", id, name: work.name, title: `Decide by ${longDate(work.decideBy)}`, next: STAGES[stageAt(work.stage)].show, who: work.owner || null, on: work.decideBy, late: false, rank: 20 });
    for (const j of openJobs(work).filter((x) => x.by <= soon)) week.push({ kind: "job", id, job: j.id, name: work.name, title: j.what, next: "", who: j.who, on: j.by, late: j.by < today, rank: j.by < today ? 10 : 20 });
    return { id, work, name: work.name, stage: work.stage ?? "ideation", aim: work.aim ?? null, owner: isPerson(work.owner) ? work.owner : null, flags, sorted, jobs: openJobs(work), left: nextQuestion(work) ? progress(work) : null };
  });
  week.sort((a, b) => a.rank - b.rank || ((a.on ?? "") < (b.on ?? "") ? -1 : 1));
  const open = all.filter((x) => x.stage !== STOPPED);
  const want = Array.isArray(strategy.want) ? strategy.want.filter((x) => Object.hasOwn(AIMS, x)) : [];
  const aimed = Object.keys(AIMS).map((aim) => ({ aim, n: open.filter((x) => x.aim === aim).length }));
  const results = open.flatMap((x) => (x.work.results ?? []).map((r) => ({ ...r, name: x.name })));
  const money = (ok) => results.filter((r) => ok === (r.proof === "accounts" && isPerson(r.confirmedBy))).reduce((n, r) => n + (r.money ?? 0), 0);
  const steps = all.filter((x) => x.sorted).reduce((n, x) => ({ of: n.of + x.work.steps.length, gone: n.gone + x.sorted.counts.delete }), { of: 0, gone: 0 });
  return {
    strategy, want, today, work: all, week: week.map(({ rank, ...x }) => x),
    board: [...STAGES.map((s) => s.id), STOPPED].map((id) => ({ id, name: stageName(id), work: all.filter((x) => x.stage === id) })),
    aimed, steps, results, banked: money(true), claimed: money(false), currency: text(strategy.currency) || "£",
    notes: notesOn({ all, open, want, today }),
  };
}

/** What only shows when you look at everything together: a fact, then a question to ask. */
function notesOn({ all, open, want, today }) {
  const out = [];
  const note = (id, title, next) => out.push({ id, title, next });
  if (want.length && open.length >= 2) {
    const first = open.filter((x) => x.aim === want[0]).length;
    if (!first) note("aim-missed", `You want AI for ${aimVerb(want[0])} first, and nothing you're doing is for that`, "Swap one of these for something that is.");
    else if (first * 2 < open.length) {
      const top = Object.keys(AIMS).map((a) => [a, open.filter((x) => x.aim === a).length]).sort((a, b) => b[1] - a[1])[0];
      note("aim-thin", `You want AI for ${aimVerb(want[0])} first. ${first === 1 ? "One" : first} of the ${open.length} things you're doing ${first === 1 ? "is" : "are"} for that${top[0] !== want[0] && top[1] > first ? `, and ${top[1]} are for ${aimVerb(top[0])}` : ""}`, "Is that the mix you'd choose today?");
    }
  }
  const busy = new Map();
  for (const x of open) if (x.owner) busy.set(x.owner, (busy.get(x.owner) ?? 0) + 1);
  const [who, n] = [...busy].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (n >= 4) note("one-person", `${who} answers for ${n} of the ${open.length} things you're doing`, "What would wait if they were off for a fortnight?");
  const oldest = all.map((x) => x.work.opened).filter(isDate).sort()[0];
  if (oldest && daysOn(oldest, 120) < today && all.length >= 4 && all.length === open.length) note("nothing-stopped", `You've started ${all.length} things and stopped none`, "Which one would you miss least?");
  const moved = open.flatMap((x) => x.jobs.filter((j) => (j.moved ?? 0) >= 2).map((j) => ({ ...j, name: x.name })))[0];
  if (moved) note("keeps-moving", `“${moved.what}” has been put off ${moved.moved} times`, "Does it still need doing? If not, drop it.");
  return out;
}
export const aimVerb = (a) => ({ sell: "winning business", serve: "serving customers better", save: "cutting cost", learn: "teaching people" })[a];

export function newWork(name, today) {
  return { playbook: 1, name: text(name), opened: today };
}
/** What has to be right about a file before it's used. */
export function problemsWith(w) {
  if (!isObj(w)) return ["This isn't a piece of work."];
  const out = [];
  if (w.playbook !== 1) out.push("playbook should be 1. It says which version of the file this is.");
  if (!text(w.name)) out.push("It needs a name.");
  if (w.stage !== undefined && w.stage !== STOPPED && stageAt(w.stage) < 0) out.push(`stage should be one of: ${[...STAGES.map((s) => s.id), STOPPED].join(", ")}.`);
  for (const k of ["steps", "jobs", "decisions", "results", "noAnswer"]) if (w[k] !== undefined && !Array.isArray(w[k])) out.push(`${k} should be a list.`);
  if (out.length) return out;
  if ((w.steps ?? []).some((s) => !isObj(s) || !text(s.name) || !isObj(s.answers))) out.push("Each step needs a name and its answers.");
  if ((w.jobs ?? []).some((j) => !isObj(j) || !text(j.what) || !isDate(j.by))) out.push("Each job needs to say what it is and when it's due, as YYYY-MM-DD.");
  if ((w.decisions ?? []).some((d) => !isObj(d) || !isDate(d.on) || !isPerson(d.by))) out.push("Each decision needs a date and the name of the person who decided.");
  if ((w.results ?? []).some((r) => !isObj(r) || !text(r.what) || !Object.hasOwn(PROOF, r.proof))) out.push("Each result needs to say what changed and how you know.");
  if (w.ai !== undefined && (!isObj(w.ai) || (w.ai.does !== undefined && w.ai.does !== "none" && !GRADE.includes(w.ai.does)))) out.push(`ai.does should be one of: ${GRADE.join(", ")}, none.`);
  return out;
}
export { place, report, readSteps, nextAboutStep };
