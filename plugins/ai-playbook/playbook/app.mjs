// The app a person sees. It draws and it asks. The rules work out the rest, and every answer is saved as it's given.
import { homedir } from "node:os";

import { AIMS, GRADES, STAGES, STOPPED, STRATEGY, addJob, checkField, closeJob, daysOn, decide, decisionWords, decisionsFor, flagsFor, inWords, isPerson, longDate, missingFor, newWork, nextAboutStrategy, nextQuestion, openJobs, progress, put, putStrategy, question, questionsFor, readAll, readSteps, stageName, stepToAsk, suggestedJob } from "./core.mjs";
import { TIMES, company } from "./example.mjs";
import { banner } from "./logo.mjs";
import { boardPage, workPage } from "./pages.mjs";
import { clip, fold, onScreen, pad, until, wide } from "./screen.mjs";
import { PILES, QUESTIONS as ABOUT_STEP, becauseFor, nextQuestion as nextAboutStep, report, todoFor } from "./sort.mjs";
import { folderIn, openStore } from "./store.mjs";

const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const SHORT = { sell: "selling more", serve: "better service", save: "cutting cost", learn: "teaching people" };
const W = (s) => Math.min(s.cols, 110) - 6;
const BACK = Symbol("back");

// ---------- drawing

function frame(s, { title, right = "", body, at = [0, 0], foot, scroll }) {
  const w = W(s);
  const room = Math.max(3, s.rows - 5);
  if (at[1] >= scroll.top + room) scroll.top = at[1] - room + 1;
  if (at[0] < scroll.top) scroll.top = at[0];
  scroll.top = Math.max(0, Math.min(scroll.top, body.length - room));
  scroll.room = room;
  const shown = body.slice(scroll.top, scroll.top + room);
  while (shown.length < room) shown.push("");
  const more = scroll.top + room < body.length ? s.ink.dim("↓ more") : "";
  const head = s.ink.bold(title);
  return ["", `   ${pad(clip(head, w - wide(right) - 2), w - wide(right))}${s.ink.dim(right)}`, `   ${s.ink.rule("─".repeat(w))}`, ...shown.map((l) => (l ? `   ${l}` : "")), `   ${more}`, `   ${foot.map(([k, t]) => `${s.ink.bold(k)} ${s.ink.dim(t)}`).join("   ")}`];
}
const heading = (s, ask, why) => [...fold(ask, W(s)).map(s.ink.bold), ...(why ? fold(why, W(s)).map(s.ink.dim) : []), ""];
const row = (s, label, text, out, colour = (x) => x) => fold(text, W(s) - 16).forEach((l, i) => out.push(`${s.ink.dim(pad(i ? "" : label, 16))}${colour(l)}`));

// ---------- asking

async function choose(s, { title, right, top = () => [], options, none, below = () => [], at: start = 0, foot = [] }) {
  const all = none ? [...options, { value: undefined, label: none, quiet: true }] : options;
  let at = Math.max(0, start);
  const scroll = { top: 0 };
  return until(s, () => {
    const body = [...top()];
    let where = [0, 0];
    all.forEach((o, i) => {
      const from = body.length;
      const on = i === at;
      body.push(`${on ? s.ink.bold("▸") : " "} ${on ? s.ink.bold(o.label) : o.quiet ? s.ink.dim(o.label) : o.label}`);
      if (o.note && on) for (const l of fold(o.note, W(s) - 4)) body.push(`    ${s.ink.dim(l)}`);
      if (on) where = [i ? from : 0, body.length - 1];
    });
    body.push(...below());
    return frame(s, { title, right, body, at: where, foot: [["↑↓", "choose"], ["enter", "pick"], ["esc", "back"], ...foot], scroll });
  }, (k) => {
    if (k.name === "up" || k.name === "backtab") at = (at + all.length - 1) % all.length;
    else if (k.name === "down" || k.name === "tab") at = (at + 1) % all.length;
    else if (k.name === "enter") return { value: all[at].value };
    else if (k.name === "text" && all[Number(k.text) - 1]) return { value: all[Number(k.text) - 1].value };
    else if (k.name === "esc" || k.name === "left") return BACK;
    return undefined;
  });
}

async function type(s, { title, right, ask, why, value = "", none, hint = "", check, optional }) {
  let v = String(value ?? "");
  let wrong = "";
  const scroll = { top: 0 };
  return until(s, () => {
    const w = W(s);
    const body = [...heading(s, ask, why), `${s.ink.bold("›")} ${[...v].slice(-(w - 6)).join("")}${s.ink.bold(s.depth ? "█" : "_")}${v ? "" : s.ink.dim(hint ? ` ${hint}` : "")}`, s.ink.rule("─".repeat(Math.min(w, 64))), ...(wrong ? fold(wrong, w).map(s.ink.pen) : [])];
    return frame(s, { title, right, body, at: [0, body.length - 1], foot: [["enter", !v && optional ? "skip" : "next"], ...(none ? [["tab", low(none)]] : []), ["esc", "back"]], scroll });
  }, (k) => {
    wrong = "";
    if (k.name === "text") v += k.text;
    else if (k.name === "back" || k.name === "delete") v = [...v].slice(0, -1).join("");
    else if (k.name === "clear") v = "";
    else if (k.name === "tab" && none) return { value: undefined };
    else if (k.name === "esc") return BACK;
    else if (k.name === "enter") {
      if (!v.trim() && optional) return { value: undefined };
      const got = check(v);
      if (!got.problem) return { value: got.value };
      wrong = got.problem;
    }
    return undefined;
  });
}

async function tell(s, title, lines, foot = [["enter", "carry on"]]) {
  const scroll = { top: 0 };
  await until(s, () => frame(s, { title, body: lines(W(s)), at: [scroll.top, scroll.top], foot, scroll }), (k) => {
    if (k.name === "down") scroll.top += 1;
    else if (k.name === "up") scroll.top -= 1;
    else if (["enter", "esc", "left"].includes(k.name)) return true;
    return undefined;
  });
}

/** Typing a list. Enter adds a line, and Enter on an empty line finishes. */
async function list(s, { title, right, ask, why, value = [], none }) {
  const lines = [...value];
  let v = "";
  let wrong = "";
  const scroll = { top: 0 };
  return until(s, () => {
    const body = [...heading(s, ask, why), ...lines.map((l, i) => `${s.ink.dim(String(i + 1).padStart(2))}  ${l}`), `${s.ink.bold(" ›")}  ${[...v].slice(-(W(s) - 8)).join("")}${s.ink.bold(s.depth ? "█" : "_")}`, ...(wrong ? ["", s.ink.pen(wrong)] : [])];
    return frame(s, { title, right, body, at: [body.length - 1, body.length - 1], foot: [["enter", v || lines.length < 2 ? "add" : "that's all of them"], ["backspace", "undo"], ...(none && !lines.length ? [["tab", "it's new"]] : []), ["esc", "back"]], scroll });
  }, (k) => {
    wrong = "";
    if (k.name === "text") v += k.text;
    else if (k.name === "back") {
      if (v) v = [...v].slice(0, -1).join("");
      else if (lines.length) v = lines.pop();
    } else if (k.name === "clear") v = "";
    else if (k.name === "tab" && none && !lines.length && !v) return { value: undefined };
    else if (k.name === "esc") return BACK;
    else if (k.name === "enter") {
      const got = readSteps(v);
      v = "";
      if (got.length) lines.push(...got);
      else if (lines.length > 1) return { value: lines.slice(0, 20) };
      else wrong = "Give at least two steps.";
    }
    return undefined;
  });
}

/** Putting things in order: space adds the next one, or takes it back out. */
async function rank(s, { title, right, ask, why, options, value = [] }) {
  let order = [...value];
  let at = 0;
  const keys = Object.keys(options);
  const scroll = { top: 0 };
  return until(s, () => {
    const body = [...heading(s, ask, why), ...keys.map((k, i) => `${i === at ? s.ink.bold("▸") : " "} ${order.includes(k) ? s.ink.bold(String(order.indexOf(k) + 1)) : s.ink.dim("·")} ${i === at ? s.ink.bold(options[k]) : options[k]}`)];
    return frame(s, { title, right, body, at: [0, body.length - 1], foot: [["↑↓", "move"], ["space", "choose, in order"], ["enter", order.length ? "keep" : "choose"], ["esc", "back"]], scroll });
  }, (k) => {
    if (k.name === "up") at = (at + keys.length - 1) % keys.length;
    else if (k.name === "down" || k.name === "tab") at = (at + 1) % keys.length;
    else if (k.text === " " || (k.name === "enter" && !order.length)) order = order.includes(keys[at]) ? order.filter((x) => x !== keys[at]) : [...order, keys[at]];
    else if (k.name === "enter") return { value: order };
    else if (k.name === "esc") return BACK;
    return undefined;
  });
}

async function askFields(s, q, base, was = {}) {
  const out = { ...was };
  for (let i = 0; i < q.fields.length; ) {
    const f = q.fields[i];
    if (f.when && !f.when(out)) {
      delete out[f.id];
      i += 1;
      continue;
    }
    const got = f.kind === "choice"
      ? await choose(s, { ...base, top: () => heading(s, f.ask, ""), options: f.options, at: f.options.findIndex((o) => o.value === out[f.id]) })
      : await type(s, { ...base, ask: f.ask, why: f.optional ? "You can leave this one blank." : "", value: out[f.id] ?? "", optional: f.optional, check: (v) => checkField(f, v) });
    if (got === BACK) {
      if (!i) return BACK;
      do i -= 1; while (i > 0 && q.fields[i].when && !q.fields[i].when(out));
      continue;
    }
    if (got.value === undefined) delete out[f.id];
    else out[f.id] = got.value;
    i += 1;
  }
  return out;
}

/** Asks one question. Returns the piece of work with the answer on it, or BACK. */
async function askOne(s, q, w, { title, right, today }) {
  const base = { title, right };
  const now = questionsFor(w).find((x) => x.q.id === q.id)?.answer;
  const top = () => heading(s, q.ask, q.why);
  const done = (v) => put(w, q.id, v === undefined ? null : v);
  for (;;) {
    let got;
    if (q.kind === "choice") got = await choose(s, { ...base, top, options: q.options, none: q.none, at: q.options.findIndex((o) => o.value === now) });
    else if (q.kind === "steps") got = await list(s, { ...base, ask: q.ask, why: q.why, none: q.none, value: (now ?? []).map((x) => x.name) });
    else if (q.kind === "group") {
      if (now === undefined) {
        const yes = await choose(s, { ...base, top: () => heading(s, q.gate, q.why), options: [{ value: true, label: "Yes" }, { value: false, label: "No, or I don't know" }] });
        if (yes === BACK) return BACK;
        if (!yes.value) return done(undefined).work;
      }
      got = await askFields(s, q, base, now);
      if (got !== BACK) got = { value: got };
    } else if (q.kind === "entries") got = await entries(s, q, base, now ?? []);
    else got = await type(s, { ...base, ask: q.ask, why: q.why, none: q.none, value: now ?? (q.suggest ? q.suggest(w, today) : ""), hint: q.kind === "date" ? "YYYY-MM-DD" : "", check: (v) => checkField(q, v) });
    if (got === BACK) return BACK;
    const r = done(got.value);
    if (r.work) return r.work;
    await tell(s, title, (wd) => fold(r.problem, wd));
  }
}

async function entries(s, q, base, was) {
  const all = [...was];
  for (;;) {
    const got = await choose(s, { ...base, top: () => heading(s, q.ask, q.why), at: all.length ? all.length + 1 : 0, options: [...all.map((e, i) => ({ value: i, label: inWords(q, [e]), note: "Enter takes it off the list." })), { value: "add", label: all.length ? `Add another ${q.one}` : `Add a ${q.one}` }, { value: "done", label: all.length ? "That's all of them" : q.none }] });
    if (got === BACK) return BACK;
    if (got.value === "done") return { value: all.length ? all : undefined };
    if (got.value === "add") {
      const e = await askFields(s, q, base);
      if (e !== BACK) all.push(e);
    } else all.splice(got.value, 1);
  }
}

// ---------- sorting the steps

function piles(s, steps, fresh) {
  const w = W(s);
  const r = report("", steps);
  const col = Math.floor((w - 6) / 4);
  if (col < 16) return r.piles.filter((p) => p.steps.length).map((p) => `${s.ink.bold(pad(p.name, 17))}${s.ink[p.id === "delete" ? "cut" : "dim"](cut(p.steps.map((x) => x.name).join(", "), w - 17))}`);
  const cols = r.piles.map((p) => [s.ink[p.steps.length ? "bold" : "rule"]("━".repeat(col)), s.ink[p.steps.length ? "bold" : "dim"](p.name), ...p.steps.flatMap((x) => fold(x.name, col).map((l) => (p.id === "delete" ? s.ink.cut(l) : x.i === fresh ? s.ink.bold(l) : l)))]);
  return Array.from({ length: Math.max(...cols.map((c) => c.length)) }, (_, i) => cols.map((c) => pad(c[i] ?? "", col)).join("  "));
}
const cut = (t, n) => (wide(t) <= n ? t : `${[...t].slice(0, n - 1).join("").trimEnd()}…`);

/** Asks about each step until every one has a pile. Returns the piece of work, or BACK if they left at the start. */
async function sortSteps(s, w, { title, save, trail = [] }) {
  let fresh = -1;
  for (;;) {
    const ask = stepToAsk(w);
    if (!ask) return w;
    const { i, step, q } = ask;
    const got = await choose(s, {
      title, right: `step ${i + 1} of ${w.steps.length}`,
      top: () => [...fold(step.name, W(s)).map(s.ink.bold), "", ABOUT_STEP[q].ask, ""],
      options: Object.entries(ABOUT_STEP[q].options).map(([value, label]) => ({ value, label })),
      below: () => ["", "", ...piles(s, w.steps, fresh)],
    });
    const steps = w.steps.map((x) => ({ ...x, answers: { ...x.answers } }));
    if (got === BACK) {
      const last = trail.pop();
      if (!last) return BACK;
      delete steps[last[0]].answers[last[1]];
      fresh = -1;
    } else {
      steps[i].answers[q] = got.value;
      trail.push([i, q]);
      fresh = nextAboutStep(steps[i].answers) ? -1 : i;
    }
    w = { ...w, steps };
    save(w);
  }
}

async function sortResult(s, w, { title, save, today }) {
  let at = 0;
  const scroll = { top: 0 };
  for (;;) {
    const r = report(w.name, w.steps);
    const flat = r.piles.flatMap((p) => p.steps);
    const job = suggestedJob(w);
    const act = await until(s, () => {
      const wd = W(s);
      const out = [...fold(r.headline, wd).map(s.ink.bold), ...r.notes.flatMap((x) => fold(x, wd))];
      let where = [0, 0];
      for (const p of r.piles.filter((x) => x.steps.length)) {
        out.push("", `${s.ink.bold(p.name)}${wide(p.name) + wide(p.means) + 2 <= wd ? `  ${s.ink.dim(p.means)}` : ""}`);
        for (const x of p.steps) {
          const on = flat[at] === x;
          const from = out.length;
          out.push(`${on ? s.ink.bold("▸") : " "} ${p.id === "delete" ? s.ink.cut(x.name) : on ? s.ink.bold(x.name) : x.name}`);
          if (on) {
            for (const l of fold(`${becauseFor(x)} ${todoFor(x)}`, wd - 4)) out.push(`    ${s.ink.dim(l)}`);
            where = [x === flat[0] ? 0 : from, out.length - 1];
          }
        }
      }
      return frame(s, { title, right: "the steps", body: out, at: where, foot: [["↑↓", "read why"], ["m", "move it"], ...(job ? [["enter", "make the first a job"]] : []), ["c", "change"], ["esc", "done"]], scroll });
    }, (k) => {
      if (k.name === "up") at = (at + flat.length - 1) % flat.length;
      else if (k.name === "down" || k.name === "tab") at = (at + 1) % flat.length;
      else if (k.text === "m") return "move";
      else if (k.text === "c") return "change";
      else if (k.name === "enter") return job ? "job" : "done";
      else if (k.name === "esc" || k.text === "q") return "done";
      return undefined;
    });
    if (act === "done") return w;
    if (act === "job") {
      const next = await newJob(s, w, { title, today, what: job.what, note: job.note });
      if (next !== BACK) {
        w = next;
        save(w);
        return w;
      }
    }
    if (act === "move") {
      const x = flat[at];
      const to = await choose(s, { title, top: () => heading(s, `Where should “${x.name}” go?`, "Your judgement beats the questions."), options: Object.entries(PILES).map(([value, p]) => ({ value, label: p.name, note: p.means })) });
      if (to !== BACK) {
        w = { ...w, steps: w.steps.map((y, i) => (i === x.i ? { name: y.name, answers: y.answers, ...(to.value === x.rule?.pile ? {} : { moved: to.value }) } : y)) };
        save(w);
      }
    }
    if (act === "change") {
      const which = await choose(s, { title, top: () => heading(s, "Which step?", "Its questions will be asked again."), options: w.steps.map((x, i) => ({ value: i, label: x.name })) });
      if (which !== BACK) {
        const before = w;
        const asked = { ...w, steps: w.steps.map((x, i) => (i === which.value ? { name: x.name, answers: {} } : x)) };
        const next = await sortSteps(s, asked, { title, save });
        w = next === BACK ? before : next;
        save(w);
      }
    }
  }
}

// ---------- jobs and decisions

async function newJob(s, w, { title, today, what = "", note = "" }) {
  const job = await type(s, { title, ask: "What's the job?", why: note, value: what, check: (v) => checkField({ kind: "text" }, v) });
  if (job === BACK) return BACK;
  const who = await type(s, { title, ask: "Who'll do it?", why: "One person's name.", value: w.owner ?? "", check: (v) => checkField({ kind: "person" }, v) });
  if (who === BACK) return BACK;
  const by = await type(s, { title, ask: "By when?", why: "", value: daysOn(today, 7), check: (v) => checkField({ kind: "date" }, v) });
  if (by === BACK) return BACK;
  return addJob(w, { what: job.value, who: who.value, by: by.value }).work;
}

async function jobScreen(s, w, id, { title, today }) {
  const j = w.jobs.find((x) => x.id === id);
  const got = await choose(s, { title, top: () => heading(s, j.what, `${j.who}, by ${longDate(j.by)}${j.moved ? `. Put off ${j.moved === 1 ? "once" : `${j.moved} times`} already` : ""}`), options: [{ value: "done", label: "It's done" }, { value: "later", label: "Put it off a week", note: `It moves to ${longDate(daysOn(today, 7))}.` }, { value: "dropped", label: "Drop it", note: "It doesn't need doing any more." }] });
  if (got === BACK) return BACK;
  return closeJob(w, id, got.value === "later" ? daysOn(today, 7) : got.value, today).work;
}

async function decideScreen(s, w, { title, today }) {
  const stage = STAGES.find((x) => x.id === w.stage);
  const got = await choose(s, {
    title,
    top: () => [...heading(s, stage ? stage.show : "It's stopped. What now?", ""), ...(w.stopIf && stage ? [...fold(`You said you'd stop if ${low(w.stopIf)}.`, W(s)).map(s.ink.pen), ""] : [])],
    options: decisionsFor(w).map((o) => {
      const missing = missingFor(w, o.id);
      return { value: o.id, label: o.label, note: [o.note ? `${o.note}.` : "", missing.length ? `Still missing: ${missing.join("; ")}. You can decide it anyway, and that goes on the record.` : ""].filter(Boolean).join(" ") };
    }),
  });
  if (got === BACK) return BACK;
  const by = await type(s, { title, ask: "Who decided?", why: "One person's name.", value: w.owner ?? "", check: (v) => checkField({ kind: "person" }, v) });
  if (by === BACK) return BACK;
  const why = await type(s, { title, ask: "Why?", why: "One sentence, for whoever reads this in a year.", check: (v) => checkField({ kind: "text" }, v) });
  if (why === BACK) return BACK;
  let next;
  if (got.value !== "stop") {
    const d = await type(s, { title, ask: "When will you decide again?", why: "", value: daysOn(today, 30), check: (v) => checkField({ kind: "date" }, v) });
    if (d === BACK) return BACK;
    next = d.value;
  }
  const r = decide(w, { decision: got.value, by: by.value, why: why.value, next, today });
  if (["less", "stop"].includes(got.value) && w.ai?.does && w.ai.does !== "none") await tell(s, title, (wd) => ["It's written down.", "", ...fold(got.value === "stop" ? "Somebody still has to switch it off." : "Somebody still has to change what the AI does.", wd)]);
  return r.work;
}

// ---------- one piece of work

async function workScreen(s, store, id, today, fixed) {
  let button = 0;
  const scroll = { top: 0 };
  for (;;) {
    const w = fixed ?? store.load(id);
    const title = w.name;
    const save = (x) => store.save(id, x);
    const left = nextQuestion(w);
    const p = progress(w);
    const jobs = openJobs(w);
    const flags = flagsFor(w, today);
    const sorted = w.steps?.length && !stepToAsk(w);
    const late = flags.some((f) => f.level === "now");
    const idea = flags.length || left ? null : suggestedJob(w);
    const buttons = fixed ? [] : [
      ...(left ? [["ask", p.of === p.done ? "Sort the steps" : `Carry on (${p.of - p.done} to answer)`]] : []),
      ...(idea ? [["idea", "Make it a job"]] : []),
      ["decide", "Decide"],
      ...(w.stage === STOPPED ? [] : [["job", "Add a job"]]),
      ...(jobs.length ? [["jobs", `Jobs (${jobs.length})`]] : []),
      ...(sorted ? [["steps", "The steps"]] : []),
      ["change", "Change"],
      ["page", "Page"],
    ];
    button = Math.min(button, Math.max(0, buttons.length - 1));
    const act = await until(s, () => {
      const wd = W(s);
      const out = [];
      if (w.stage === STOPPED) out.push(s.ink.dim("Stopped"), "");
      else {
        out.push(STAGES.map((x) => (x.id === w.stage ? (s.depth ? s.ink.bold(x.name) : `[${x.name}]`) : s.ink.dim(x.name))).join("   "), "");
        if (flags.length) {
          const f = flags[0];
          const c = f.level === "now" ? s.ink.pen : s.ink.bold;
          out.push(c(late ? "Sort this out first" : "Next"), ...fold(`${f.title}.`, wd).map(s.ink.bold), ...fold(f.next, wd));
          for (const g of flags.slice(1)) fold(`${g.title}.`, wd - 2).forEach((l, i) => out.push(`${i ? "  " : s.ink.dim("· ")}${g.level === "now" ? s.ink.pen(l) : l}`));
          out.push("");
        } else if (idea) out.push(s.ink.bold("Next"), ...fold(`${idea.what}.`, wd).map(s.ink.bold), ...fold(idea.note, wd), "");
      }
      row(s, "For", w.aim ? AIMS[w.aim] : "Nobody has said", out, w.aim ? undefined : s.ink.pen);
      row(s, "Answers for it", isPerson(w.owner) ? w.owner : "Nobody yet", out, isPerson(w.owner) ? undefined : s.ink.pen);
      if (w.stage !== STOPPED) {
        row(s, "Stop if", w.stopIf || "Nobody has said", out, w.stopIf ? undefined : s.ink.pen);
        if (w.decideBy) row(s, "Next decision", longDate(w.decideBy, true), out);
      }
      if (w.ai?.does && w.ai.does !== "none") row(s, "The AI", [`${GRADES[w.ai.does]}.`, w.ai.test ? `It got ${w.ai.test.right} of ${w.ai.test.of} right, with ${w.ai.test.serious || "no"} serious ${w.ai.test.serious === 1 ? "mistake" : "mistakes"}.` : ""].join(" "), out);
      if (jobs.length) {
        out.push("", s.ink.bold("To do"));
        for (const j of jobs) out.push(`${j.by < today ? s.ink.pen("□") : s.ink.dim("□")} ${j.what}${s.ink.dim(`, ${j.who}, ${longDate(j.by)}`)}`);
      }
      if (sorted) {
        const r = report(w.name, w.steps);
        out.push("", s.ink.bold("The steps"), ...fold(r.headline, wd), ...piles(s, w.steps, -1));
      }
      if (w.results?.length) {
        out.push("", s.ink.bold("What it has changed"));
        for (const r of w.results) out.push(...fold(`${r.what}${r.money ? `, £${r.money.toLocaleString("en-GB")} a quarter` : ""}`, wd - 2).map((l, i) => `${i ? "  " : r.proof === "said" ? s.ink.dim("□ ") : "■ "}${l}${i ? "" : s.ink.dim({ accounts: r.confirmedBy ? `, ${r.confirmedBy} confirmed it` : ", in the accounts", measured: ", measured", said: ", a claim" }[r.proof])}`));
      }
      if (w.decisions?.length) {
        out.push("", s.ink.bold("What was decided"));
        for (const d of [...w.decisions].reverse().slice(0, 6)) {
          out.push(`${s.ink.dim(pad(longDate(d.on), 16))}${s.ink.bold(decisionWords(d))}${s.ink.dim(`, ${d.by}`)}`);
          for (const l of fold(d.why, wd - 16)) out.push(`${" ".repeat(16)}${s.ink.dim(l)}`);
        }
      }
      const lines = frame(s, { title, right: fixed ? "a made-up company" : "", body: out, at: [scroll.top, scroll.top], foot: fixed ? [["↑↓", "read"], ["esc", "back"]] : [["←→", "choose"], ["enter", "do it"], ["↑↓", "read"], ["esc", "back"]], scroll });
      if (buttons.length) lines[lines.length - 2] = `   ${buttons.map(([, t], i) => (i === button ? (s.depth ? s.ink.reverse(` ${t} `) : `[${t}]`) : ` ${s.ink.dim(t)} `)).join("")}${scroll.top + scroll.room < out.length ? s.ink.dim(" ↓ more") : ""}`;
      return lines;
    }, (k) => {
      if (k.name === "down") scroll.top += 1;
      else if (k.name === "up") scroll.top = Math.max(0, scroll.top - 1);
      else if (k.name === "pagedown" || k.text === " ") scroll.top += scroll.room - 2;
      else if (k.name === "pageup") scroll.top = Math.max(0, scroll.top - scroll.room + 2);
      else if (k.name === "esc" || k.text === "q") return "back";
      else if (buttons.length && (k.name === "right" || k.name === "tab")) button = (button + 1) % buttons.length;
      else if (buttons.length && (k.name === "left" || k.name === "backtab")) button = (button + buttons.length - 1) % buttons.length;
      else if (k.name === "enter") return buttons[button]?.[0] ?? "back";
      return undefined;
    });
    if (act === "back") return;
    scroll.top = 0;
    button = 0;
    const ctx = { title, today, save };
    if (act === "ask") await askRest(s, w, ctx);
    if (act === "steps") await sortResult(s, w, ctx);
    if (["decide", "job", "idea"].includes(act)) {
      const next = await (act === "decide" ? decideScreen : newJob)(s, w, act === "idea" ? { ...ctx, ...idea } : ctx);
      if (next !== BACK) save(next);
    }
    if (act === "jobs") {
      const which = jobs.length === 1 ? { value: jobs[0].id } : await choose(s, { title, top: () => heading(s, "Which job?", ""), options: jobs.map((j) => ({ value: j.id, label: `${j.what}, ${j.who}, ${longDate(j.by)}` })) });
      const next = which === BACK ? BACK : await jobScreen(s, w, which.value, ctx);
      if (next !== BACK) save(next);
    }
    if (act === "change") await change(s, w, ctx);
    if (act === "page") {
      const path = store.write(`${id}.md`, workPage(w, today));
      await tell(s, title, () => ["Written, ready to share:", "", s.ink.bold(path)]);
    }
  }
}

/** Asks whatever hasn't been asked, saving each answer. Esc goes back one, and then out. */
async function askRest(s, w, { today, save, title }) {
  const trail = [];
  for (;;) {
    const q = nextQuestion(w);
    if (!q) return w;
    const p = progress(w);
    const ctx = { title: title ?? w.name, today, right: `${Math.min(p.done + 1, p.of)} of ${p.of}` };
    let got;
    if (q.id === "steps" && w.steps?.length) {
      got = await sortSteps(s, w, { title: ctx.title, save });
      if (got !== BACK) got = await sortResult(s, got, { ...ctx, save });
    } else got = await askOne(s, q, w, ctx);
    if (got === BACK) {
      if (!trail.length) return w;
      w = trail.pop();
      save(w);
      continue;
    }
    trail.push(w);
    w = got;
    save(w);
  }
}

async function change(s, w, { title, today, save }) {
  let at = 0;
  for (;;) {
    const all = questionsFor(w);
    const got = await choose(s, { title, top: () => heading(s, "What do you want to change?", "Everything is saved as you go. To move it to another stage, use Decide, so there's a record of why."), at, options: all.map(({ q, answer, noAnswer }, i) => ({ value: i, quiet: answer === undefined, label: `${pad(q.short, 18)}${cut(answer === undefined ? (noAnswer ? q.none : "Not asked yet") : inWords(q, answer), Math.max(12, W(s) - 22))}` })) });
    if (got === BACK) return;
    at = got.value;
    let next = await askOne(s, all[at].q, w, { title, today });
    if (next === BACK) continue;
    save(next);
    if (stepToAsk(next)) {
      const sorted = await sortSteps(s, next, { title, save });
      if (sorted !== BACK) next = sorted;
    }
    w = next;
  }
}

// ---------- the desk

function deskBody(s, all, chosen, { story, part = 1 } = {}) {
  const w = W(s);
  const out = [];
  if (story) out.push(...fold(story.story, w), ...fold(story.see, w).map(story.good ? (l) => l : s.ink.pen), "");
  if (all.strategy.goal) row(s, "This year", all.strategy.goal, out, s.ink.bold);
  if (all.want.length) out.push(`${s.ink.dim(pad("AI is for", 16))}${all.want.map((k) => low(AIMS[k])).join(", then ")}`);
  const aimed = all.aimed.filter((a) => a.n);
  const unsaid = all.work.filter((x) => x.stage !== STOPPED && !x.aim).length;
  const doing = aimed.map((a) => `${"■".repeat(Math.ceil(a.n * part))} ${s.ink.dim(`${a.n} for ${SHORT[a.aim]}`)}`).concat(unsaid ? [s.ink.pen(`${"□".repeat(unsaid)} ${unsaid} nobody can say`)] : []);
  const lines = [""];
  for (const d of doing) {
    if (lines.at(-1) && wide(lines.at(-1)) + 3 + wide(d) > w - 16) lines.push("");
    lines.push([lines.pop(), d].filter(Boolean).join("   "));
  }
  if (doing.length) lines.forEach((l, i) => out.push(`${s.ink.dim(pad(i ? "" : "You're doing", 16))}${l}`));
  if (all.banked || all.claimed) row(s, "It's brought in", [all.banked ? `${all.currency}${all.banked.toLocaleString("en-GB")} a quarter, in the accounts` : "", all.claimed ? `${all.currency}${all.claimed.toLocaleString("en-GB")} claimed` : ""].filter(Boolean).join(", and "), out);
  if (all.notes[0]) row(s, "Ask yourself", `${all.notes[0].title}. ${all.notes[0].next}`, out);

  const flat = [];
  let at = [0, 0];
  const pick = (entry, from) => {
    if (flat.length === chosen) at = [flat.length ? from : 0, out.length - 1];
    flat.push(entry);
  };
  out.push("", s.ink.bold("This week"), s.ink.rule("─".repeat(w)));
  if (!all.week.length) out.push(all.work.length ? "Nothing needs you this week." : "Nothing yet. Add the first piece of work.");
  for (const x of all.week) {
    const on = flat.length === chosen;
    const from = out.length;
    const colour = s.ink.pen;
    const room = Math.min(30, Math.floor(w * 0.34));
    const tail = [x.who, x.kind === "job" ? longDate(x.on) : ""].filter(Boolean).join(", ");
    const words = `${x.title}${x.others ? `, and ${x.others} more` : ""}`;
    const body = fold(words, w - room - 4);
    body.forEach((l, i) => out.push(`${i ? " " : on ? s.ink.bold("▸") : " "} ${pad(i ? "" : on ? s.ink.bold(cut(x.name, room)) : cut(x.name, room), room + 2)}${colour(l)}`));
    if (on) for (const l of fold([x.next, tail].filter(Boolean).join(" "), w - room - 4)) out.push(`${" ".repeat(room + 4)}${s.ink.dim(l)}`);
    pick({ week: x, open: x.id }, from);
  }

  if (all.work.length) {
    out.push("", s.ink.bold("Everything"), s.ink.rule("─".repeat(w)));
    const name = Math.min(30, Math.floor(w * 0.34));
    const top = out.length;
    for (const c of all.board) for (const x of c.work) {
      const on = flat.length === chosen;
      const from = out.length;
      const last = x.work.decisions?.at(-1);
      const gone = c.id === STOPPED;
      const label = cut(x.name, name);
      const beside = gone ? (last ? `${last.by}: ${low(last.why)}` : "Stopped") : [c.name, x.owner].filter(Boolean).join(", ");
      out.push(`${on ? s.ink.bold("▸") : " "} ${gone ? s.ink.cut(label) : on ? s.ink.bold(label) : label}${" ".repeat(name + 2 - wide(label))}${s.ink[gone ? "pen" : "dim"](cut(beside, w - name - 4))}`);
      flat.push({ open: x.id });
      if (on) at = [from === top ? top - 2 : from, from];
    }
  }
  return { out, at, flat };
}

/** Moving up and down the desk. */
function moveOn(flat, at, k) {
  if (!flat.length) return at;
  if (k.name === "down" || k.name === "tab") return (at + 1) % flat.length;
  if (k.name === "up" || k.name === "backtab") return (at + flat.length - 1) % flat.length;
  return at;
}

async function desk(s, store, today) {
  let at = 0;
  let first = true;
  const scroll = { top: 0 };
  for (;;) {
    const { items, broken } = store.all();
    const strategy = store.strategy();
    const all = readAll(items, strategy, today);
    let view;
    const act = await until(s, (part) => {
      view = deskBody(s, all, at, { part });
      for (const b of broken) view.out.push("", ...b.problem.split("\n").map(s.ink.pen));
      return frame(s, { title: strategy.name || "How I run it", right: longDate(today, true), body: view.out, at: view.at, foot: [["enter", "open"], ["a", "add work"], ["s", "strategy"], ["b", "board page"], ["?", "help"], ["q", "quit"]], scroll });
    }, (k) => {
      if (k.name === "esc" || k.text === "q") return { quit: true };
      if (k.name === "enter") return view.flat[at] ?? { add: true };
      if (["a", "s", "b", "?"].includes(k.text)) return { [{ a: "add", s: "strategy", b: "board", "?": "help" }[k.text]]: true };
      at = moveOn(view.flat, at, k);
      return undefined;
    }, first ? 12 : 0);
    first = false;
    if (act.quit) return;
    if (act.week?.kind === "job") {
      const w = store.load(act.open);
      const next = await jobScreen(s, w, act.week.job, { title: w.name, today });
      if (next !== BACK) store.save(act.open, next);
      at = 0;
    } else if (act.open) await workScreen(s, store, act.open, today);
    if (act.add) await add(s, store, today);
    if (act.strategy) await strategyScreen(s, store, true);
    if (act.board) {
      const path = store.write(`board-${today}.html`, boardPage(items, strategy, today));
      await tell(s, "The page for the board", (wd) => ["Written, ready to print or send:", "", s.ink.bold(path), "", ...fold("What needs a decision, where everything is, what it has brought in and what was decided. It's all taken from your answers.", wd)]);
    }
    if (act.help) await help(s);
  }
}

async function add(s, store, today) {
  const name = await type(s, { title: "New work", ask: "What's the work?", why: "One thing, such as “Supplier invoices”. Not “AI”.", check: (v) => checkField({ kind: "text" }, v) });
  if (name === BACK) return null;
  const w = newWork(name.value, today);
  const id = store.newId(w.name);
  const first = await askOne(s, question("stage"), w, { title: w.name, today, right: "" });
  if (first === BACK) return null;
  store.save(id, first);
  await askRest(s, first, { today, save: (x) => store.save(id, x), title: w.name });
  await workScreen(s, store, id, today);
  return id;
}

/** The three questions about the business. `all` asks every one again. */
async function strategyScreen(s, store, all) {
  let v = store.strategy();
  const ask = all ? [...STRATEGY] : STRATEGY.filter((q) => v[q.id] === undefined);
  for (let i = 0; i < ask.length; ) {
    const q = ask[i];
    const base = { title: "The strategy", right: `${i + 1} of ${ask.length}`, ask: q.ask, why: q.why };
    const got = q.kind === "rank" ? await rank(s, { ...base, options: q.options, value: v[q.id] ?? [] }) : await type(s, { ...base, value: v[q.id] ?? "", none: q.none, check: (x) => checkField({ kind: "text" }, x) });
    if (got === BACK) {
      if (!i) return false;
      i -= 1;
      continue;
    }
    v = putStrategy(v, q.id, got.value === undefined ? null : got.value).strategy;
    store.saveStrategy(v);
    i += 1;
  }
  return true;
}

// ---------- the made-up company

async function sandbox(s) {
  let t = 0;
  let at = 0;
  let fresh = true;
  const scroll = { top: 0 };
  for (;;) {
    const c = company(t);
    const all = readAll(c.items, c.strategy, c.today);
    let view;
    const act = await until(s, (part) => {
      view = deskBody(s, all, at, { part, story: c });
      view.out.unshift(TIMES.map((x, i) => (i === t ? (s.depth ? s.ink.reverse(` ${x.title} `) : `[${x.title}]`) : ` ${s.ink.dim(x.title)} `)).join(" "), "");
      if (view.at[0]) view.at = view.at.map((n) => n + 2);
      return frame(s, { title: c.strategy.name, right: "a made-up company", body: view.out, at: view.at, foot: [["←→", "move through the year"], ["↑↓", "choose"], ["enter", "open"], ["esc", "back"]], scroll });
    }, (k) => {
      if (k.name === "right" && t < TIMES.length - 1) return { go: 1 };
      if (k.name === "left" && t > 0) return { go: -1 };
      if (k.name === "enter") return view.flat[at];
      if (k.name === "esc" || k.text === "q") return { back: true };
      if (k.name === "up" || k.name === "down" || k.name === "tab") at = moveOn(view.flat, at, k);
      return undefined;
    }, fresh ? 12 : 0);
    fresh = false;
    if (act.back) return;
    if (act.go) {
      t += act.go;
      at = 0;
      scroll.top = 0;
      fresh = true;
    } else await workScreen(s, null, act.open, c.today, c.items.find((x) => x.id === act.open).work);
  }
}

// ---------- the way in

const help = (s) => tell(s, "How this works", (w) => {
  const out = [];
  const p = (head, t) => out.push(s.ink.bold(head), ...fold(t, w).map(s.ink.dim), "");
  p("Start with what you want", "What the business has to get right this year, what you want AI for, and what it should never do on its own. Three questions. Look at them again every quarter.");
  p("Add a piece of work", "What it's for, who answers for it, which steps to delete, automate or keep a person on, and what would make you stop. Two or three minutes.");
  p("Take it through the stages", "Ideation, design, execution, acceleration, scaling. At each one it asks a single question, and somebody decides: go on, stay or stop.");
  p("Open it every Monday", "The decisions and jobs that need you this week are at the top.");
  p("Once a quarter", "Press b for a page for the board. Check that what you're doing still matches what you want.");
  p("Where it's kept", "In plain files on this computer. Nothing is sent anywhere, and there's no AI in it, so the same answers always give the same result.");
  p("With an AI assistant", "Say to it: “Run npx how-i-run-it brief and take me through what it says.” It can ask you the questions and write down your answers. It can't decide anything.");
  return out;
}, [["↑↓", "read"], ["enter", "back"]]);

async function welcome(s) {
  const options = [["see", "See it running", "a made-up company, over a year"], ["start", "Start", "three questions about the business, then your first piece of work"], ["help", "How it works", ""]];
  let at = 0;
  return until(s, (part) => {
    const small = s.rows < 20 || s.cols < 78;
    const logo = small ? [s.ink.bold("How I run it")] : banner(s.ink, Math.min(1, part * 1.15));
    const lines = ["", "", ...logo.map((l) => `   ${l}`), "", ...fold("Decide where AI goes in your business, what to stop, and who does what next.", Math.min(W(s), 76)).map((l) => `   ${l}`), ""];
    options.forEach(([, label, more], i) => lines.push(`   ${i === at ? s.ink.bold("▸") : " "} ${pad(i === at ? s.ink.bold(label) : label, 17)}${s.ink.dim(more)}`));
    while (lines.length < s.rows - 2) lines.push("");
    lines.push(`   ${[["↑↓", "choose"], ["enter", "go"], ["q", "quit"]].map(([k, t]) => `${s.ink.bold(k)} ${s.ink.dim(t)}`).join("   ")}`);
    return lines;
  }, (k) => {
    if (k.name === "up") at = (at + options.length - 1) % options.length;
    else if (k.name === "down" || k.name === "tab") at = (at + 1) % options.length;
    else if (k.name === "enter" || k.name === "right") return options[at][0];
    else if (k.name === "esc" || k.text === "q") return "quit";
    return undefined;
  }, 24);
}

async function whereToKeep(s) {
  if (homedir() === process.cwd()) return folderIn(homedir());
  const got = await choose(s, { title: "Before you start", top: () => heading(s, "Where should it be kept?", "It's a folder of plain files. Nothing is sent anywhere."), options: [{ value: homedir(), label: "In my home folder", note: `${folderIn(homedir())}. You can open it from anywhere.` }, { value: process.cwd(), label: "In this folder", note: `${folderIn(process.cwd())}. Best if a team shares it.` }] });
  return got === BACK ? null : folderIn(got.value);
}

/** Opens the app. `start` can go straight to one part of it. */
export async function run({ folder, today, start }) {
  await onScreen(async (s) => {
    if (start?.sandbox) return sandbox(s);
    let store = folder ? openStore(folder) : null;
    if (start?.open) await workScreen(s, store, start.open, today);
    else if (start?.strategy && store) await strategyScreen(s, store, true);
    else if (start?.add && store) await add(s, store, today);
    while (!store) {
      const pick = start ? "start" : await welcome(s);
      start = null;
      if (pick === "quit") return undefined;
      if (pick === "see") await sandbox(s);
      if (pick === "help") await help(s);
      if (pick === "start") {
        const place = await whereToKeep(s);
        if (!place) continue;
        const next = openStore(place);
        if (!(await strategyScreen(s, next, false))) continue;
        store = next;
        await add(s, store, today);
      }
    }
    if (nextAboutStrategy(store.strategy()) && !store.ids().length) await strategyScreen(s, store, false);
    return desk(s, store, today);
  });
}
