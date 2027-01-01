import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import * as C from "../core.mjs";
import { TIMES, company } from "../example.mjs";
import { boardPage, calendar, workPage } from "../pages.mjs";
import * as S from "../sort.mjs";

const TODAY = "2027-01-01";
const base = () => ({ playbook: 1, name: "Supplier invoices", stage: "execution", aim: "save", owner: "Sam Lee", stopIf: "we pay twice", decideBy: "2027-02-01", ai: { does: "prepare", stoppedBy: "Sam Lee", standard: { right: 95, cases: 40 }, test: { of: 40, right: 39, serious: 0 } } });
const ids = (w, today = TODAY) => C.flagsFor(w, today).map((f) => f.id);

// Walks every possible path through the questions about a step.
function paths() {
  const out = [];
  (function go(a) {
    const q = S.nextQuestion(a);
    if (!q) return out.push(a);
    for (const o of Object.keys(S.QUESTIONS[q].options)) go({ ...a, [q]: o });
  })({});
  return out;
}

test("every way of answering about a step ends in a pile, in four questions at most", () => {
  const all = paths();
  assert.ok(all.length > 30);
  for (const a of all) {
    const p = S.place(a);
    assert.ok(Object.hasOwn(S.PILES, p.pile), JSON.stringify(a));
    assert.ok(p.because && p.todo);
    assert.ok(Object.keys(a).length <= 4);
  }
});

test("nothing that's required is ever deleted, and nothing that takes judgement is automated", () => {
  for (const a of paths()) {
    const { pile } = S.place(a);
    if (a.required === "yes") assert.notEqual(pile, "delete");
    if (a.checkable === "no" || a.teaches === "yes") assert.equal(pile, "augment");
  }
});

test("a check nobody's sure about isn't stopped on a hunch", () => {
  assert.match(S.place({ why: "incident", caught: "unsure", required: "no" }).todo, /^Look back/);
});

test("steps can be typed in any of the ways people type them", () => {
  for (const t of ["Open it, key it in, file it", "1. Open it\n2) key it in\n- file it.", "open it then key it in; and file it"]) assert.deepEqual(S.readSteps(t), ["Open it", "Key it in", "File it"]);
});

test("one of each thing that can go wrong is caught, and a good one is left alone", () => {
  assert.deepEqual(ids({ ...base(), steps: company(2).items[0].work.steps }), []);
  const broken = {
    "acts-unowned": (w) => (w.owner = "The team"),
    "serious-mistake": (w) => (w.ai.test = { of: 40, right: 39, serious: 1 }),
    "cannot-be-stopped": (w) => delete w.ai.stoppedBy,
    "ahead-of-evidence": (w) => (w.ai.test = { of: 39, right: 39, serious: 0 }),
    "decision-due": (w) => (w.decideBy = TODAY),
    "no-aim": (w) => delete w.aim,
    "no-stop-line": (w) => delete w.stopIf,
    "steps-not-sorted": () => {},
    "only-claimed": (w) => ((w.stage = "scaling"), (w.results = [{ what: "Faster", proof: "said" }])),
    "no-owner": (w) => ((w.owner = ""), (w.ai = { does: "recommend" })),
  };
  assert.deepEqual(Object.keys(broken).sort(), [...C.FLAGS].sort());
  for (const [id, f] of Object.entries(broken)) {
    const w = base();
    f(w);
    assert.ok(ids(w).includes(id), id);
  }
});

test("the AI can't look ready when the test is missing, short or below the standard", () => {
  for (const ai of [{ standard: undefined }, { test: undefined }, { test: { of: 39, right: 39, serious: 0 } }, { test: { of: 40, right: 37, serious: 0 } }]) {
    const w = base();
    w.ai = { ...w.ai, ...ai };
    assert.ok(ids(w).includes("ahead-of-evidence"), JSON.stringify(ai));
    assert.ok(C.missingFor(w, "more").length);
  }
  assert.deepEqual(C.missingFor(base(), "more"), []);
});

test("a decision needs a person and a reason, and moves the work", () => {
  const w = base();
  for (const by of ["IT", "the team", "Claude", "ChatGPT", "an agent", "", "tbc"]) assert.ok(C.decide(w, { decision: "go", by, why: "x", today: TODAY }).problem, by);
  assert.ok(C.decide(w, { decision: "go", by: "Sam Lee", why: " ", today: TODAY }).problem);
  assert.ok(C.decide(w, { decision: "restart", by: "Sam Lee", why: "x", today: TODAY }).problem);
  const go = C.decide(w, { decision: "go", by: "Sam Lee", why: "It works", today: TODAY }).work;
  assert.equal(go.stage, "acceleration");
  assert.equal(go.decideBy, "2027-01-31");
  assert.equal(w.stage, "execution", "what it was given mustn't change");
  const stop = C.decide(go, { decision: "stop", by: "Sam Lee", why: "Nobody used it", today: TODAY }).work;
  assert.equal(stop.stage, C.STOPPED);
  assert.deepEqual(C.flagsFor(stop, TODAY), []);
  assert.equal(C.decide(w, { decision: "less", by: "Sam Lee", why: "x", today: TODAY }).work.ai.does, "recommend");
});

test("deciding against the evidence is allowed, and goes on the record", () => {
  const w = { ...base(), owner: undefined, ai: { does: "recommend" } };
  const { line } = C.decide(w, { decision: "more", by: "Jo Ng", why: "We can't wait", today: TODAY });
  assert.ok(line.missing.includes("nobody answers for it"));
  assert.ok(line.missing.includes("there's no written standard"));
});

test("an idea can be added in six answers, and isn't asked about tests or results", () => {
  const w = { ...C.newWork("An idea", TODAY), stage: "ideation" };
  const q = C.questionsFor(w).map((x) => x.q.id);
  assert.deepEqual(q, ["stage", "aim", "owner", "steps", "stopIf", "decideBy"]);
});

test("every question can be asked, answered with nothing and answered with sense", () => {
  const good = { stage: "scaling", aim: "sell", owner: "Sam Lee", steps: "a, b", stopIf: "x", decideBy: "2027-02-01", "ai.does": "act", "ai.stoppedBy": "Jo Ng", "ai.standard": { right: 95, cases: 40 }, "ai.test": { of: 40, right: 39, serious: 1 }, results: [{ what: "More sales", proof: "accounts", money: "£4,000", confirmedBy: "Jo Ng" }] };
  for (const fill of [(q) => good[q.id], (q) => (q.none ? "none" : good[q.id])]) {
    let w = C.newWork("Anything", TODAY);
    for (let i = 0; i < 30; i += 1) {
      const q = C.nextQuestion(w);
      if (!q) break;
      if (q.id === "steps" && w.steps) {
        w.steps = w.steps.map((s) => ({ ...s, answers: { why: "waiting" } }));
        continue;
      }
      const got = C.put(w, q.id, fill(q));
      assert.ok(got.work, `${q.id}: ${got.problem}`);
      w = got.work;
      assert.deepEqual(C.problemsWith(w), []);
    }
    assert.equal(C.nextQuestion(w), null);
  }
});

test("answers that don't make sense are refused, with a reason", () => {
  const w = { ...base(), stage: "scaling" };
  for (const [id, v] of [["owner", "Finance team"], ["decideBy", "soon"], ["decideBy", "2027-02-30"], ["ai.test", { of: 10, right: 12, serious: 0 }], ["ai.test", { of: 10, right: 9, serious: 2 }], ["ai.standard", { right: 101, cases: 4 }], ["ai.standard", { right: 95 }], ["steps", "one"], ["results", [{ what: "x", proof: "guess" }]], ["aim", "fun"], ["nonsense", "x"]]) {
    const got = C.put(w, id, v);
    assert.ok(got.problem && !got.work, `${id} ${JSON.stringify(v)}`);
  }
});

test("changing the list of steps keeps the answers for the ones that are still there", () => {
  let w = C.put({ ...C.newWork("x", TODAY), stage: "ideation" }, "steps", "a, b").work;
  w.steps[1].answers = { why: "waiting" };
  w = C.put(w, "steps", "B, c").work;
  assert.deepEqual(w.steps.map((s) => s.answers), [{ why: "waiting" }, {}]);
});

test("jobs need a person and a date, and a job that keeps being put off is noticed", () => {
  const w = base();
  assert.ok(C.addJob(w, { what: "x", who: "the team", by: TODAY }).problem);
  assert.ok(C.addJob(w, { what: "x", who: "Sam Lee", by: "Friday" }).problem);
  let { work, id } = C.addJob(w, { what: "Ask finance", who: "Sam Lee", by: TODAY });
  for (const d of ["2027-01-08", "2027-01-15"]) work = C.closeJob(work, id, d, TODAY).work;
  const all = C.readAll([{ id: "a", work }], {}, TODAY);
  assert.ok(all.notes.some((x) => x.id === "keeps-moving"));
  assert.equal(C.openJobs(C.closeJob(work, id, "done", TODAY).work).length, 0);
});

test("money is only counted when it's in the accounts and a person confirmed it", () => {
  const w = { ...base(), stage: "scaling", results: [{ what: "a", proof: "accounts", money: 100, confirmedBy: "Jo Ng" }, { what: "b", proof: "accounts", money: 10 }, { what: "c", proof: "said", money: 1 }] };
  const all = C.readAll([{ id: "a", work: w }], {}, TODAY);
  assert.deepEqual([all.banked, all.claimed], [100, 11]);
});

test("the made-up company's year says what it's described as saying", () => {
  const read = TIMES.map((t, i) => { const c = company(i); return C.readAll(c.items, c.strategy, c.today); });
  for (const [i, c] of TIMES.map((_, n) => company(n)).entries()) for (const x of c.items) {
    assert.deepEqual(C.problemsWith(x.work), [], x.id);
    assert.equal(C.nextQuestion(x.work), null, `${TIMES[i].title}: ${x.id} has questions left`);
  }
  assert.match(read[0].week[0].title, /nobody answers for it/);
  assert.equal(read[1].steps.gone, 8);
  assert.equal(read[1].notes[0].id, "aim-thin");
  assert.equal(read[1].aimed.find((a) => a.aim === "save").n, 3);
  assert.equal(read[2].board.at(-1).work.length, 2);
  assert.match(read[2].week[0].title, /serious mistake/);
  assert.equal(read[3].banked, 44200);
  assert.ok(read[3].board.slice(0, -1).flatMap((b) => b.work).length < read[1].board.slice(0, -1).flatMap((b) => b.work).length);
  for (const i of [0, 1, 2, 3]) assert.ok(company(i).items.every((x) => (x.work.decisions ?? []).every((d) => d.on <= TIMES[i].today)));
});

test("the pages can't be broken by what somebody types", () => {
  const w = { ...base(), name: `<script>alert("x")</script>`, decisions: [{ on: TODAY, decision: "stay", by: "Sam <b>", why: "a & b", stage: "execution" }] };
  const html = boardPage([{ id: "a", work: w }], { goal: "<img>", want: ["sell"] }, TODAY);
  assert.doesNotMatch(html, /<script>alert|<img>|Sam <b>/);
  assert.match(workPage(w, TODAY), /Answers for it/);
  const ics = calendar([{ id: "a", work: { ...w, jobs: [{ id: 1, what: "One; two, three\nfour", who: "Sam Lee", by: TODAY }] } }], TODAY);
  assert.match(ics.replace(/\r\n /g, ""), /One\\; two\\, three\\nfour/);
  assert.ok(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75 * 2));
});

test("nothing says that anything is safe, and nothing reads like a machine wrote it", () => {
  for (const f of ["core.mjs", "sort.mjs", "app.mjs", "assistant.mjs", "cli.mjs", "mcp.mjs", "pages.mjs", "example.mjs", "README.md"]) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /\u2014/, `${f} has an em dash`);
    assert.doesNotMatch(src, /\b(leverage|seamless|robust|empower|unlock|streamline|holistic|delve|elevate|supercharge|game.chang|cutting.edge|best.in.class)/i, f);
    if (f !== "README.md") assert.doesNotMatch(src, /\bis safe\b|guarantee/i, f);
  }
});
