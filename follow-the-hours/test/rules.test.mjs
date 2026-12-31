import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import { GRADES, couldBeAsLowAs, isPerson, rate, read, sentences, since, snapshot, validate } from "../rules.mjs";

const at = (f) => new URL(f, import.meta.url);
const load = (n) => JSON.parse(readFileSync(at(`../examples/${n}.json`), "utf8"));
const ids = (r) => r.findings.map((f) => f.id);
const base = () => load("3-six-months");
const proven = (does) => {
  const r = base();
  r.ai = { ...r.ai, does, wants: undefined };
  return r;
};

test("the three pages of the example say what the README says they say", () => {
  const [a, b, c] = ["1-the-plan", "2-ninety-days", "3-six-months"].map((n) => read(load(n)));
  assert.deepEqual([a.hours.before, a.hours.after, a.hours.back, a.hours.shown, a.hours.unknown], [40, 14, 26, 0, 26]);
  assert.deepEqual([b.hours.back, b.hours.shown, b.hours.said, b.hours.unknown, b.hours.net], [26, 9, 4, 13, 21]);
  assert.equal(b.first.id, "serious-mistake");
  assert.deepEqual([c.hours.back, c.hours.shown, c.hours.unknown], [23, 19, 4]);
  assert.equal(c.trust.verdict, "ready");
  assert.equal(c.people.direction, "better");
});

test("software acting with nobody's name on it comes before everything else", () => {
  const r = read(load("supplier-invoices"));
  assert.equal(r.first.id, "acting-without-owner");
  assert.equal(r.first.level, "stop");
  assert.ok(ids(r).includes("required-work-deleted"));
});

test("a good score never makes up for a missing owner, a missing standard or a serious mistake", () => {
  const break_ = {
    owner: (r) => (r.owner = "The team"),
    stop: (r) => (r.ai.stoppedBy = ""),
    standard: (r) => (r.ai.standard = null),
    test: (r) => (r.ai.test = null),
    late: (r) => (r.ai.standard.writtenOn = "2027-03-03"),
    undated: (r) => delete r.ai.standard.writtenOn,
    few: (r) => (r.ai.test = { ...r.ai.test, right: 39, of: 39 }),
    short: (r) => (r.ai.test.right = 56),
    serious: (r) => (r.ai.test.serious = 1),
    unsaid: (r) => delete r.ai.test.serious,
    changed: (r) => (r.ai.changedOn = "2027-03-09"),
  };
  for (const does of ["recommend", "prepare", "act"]) {
    assert.ok(["ready", "holds"].includes(read(proven(does)).trust.verdict), `${does} should stand when nothing is missing`);
    for (const [name, f] of Object.entries(break_)) {
      const r = proven(does);
      f(r);
      const out = read(r);
      assert.ok(out.ok, name);
      assert.ok(!["ready", "holds"].includes(out.trust.verdict), `${does} should not stand with: ${name}`);
      if (does !== "recommend") assert.equal(out.first.level, "stop", `${does} with ${name} should stop`);
    }
  }
});

test("a rate just short of the standard is short of it", () => {
  const r = proven("act");
  r.ai.standard.cases = 40;
  r.ai.test = { ...r.ai.test, right: 568, of: 600 }; // 94.67%, which rounds to 95
  assert.equal(read(r).trust.verdict, "ahead");
  assert.equal(rate(568, 600, 95), "94.7%");
  assert.equal(rate(9499, 10000, 95), "94.9%");
  assert.equal(rate(19, 20, 95), "95%");
});

test("observing and drafting need an owner, and nothing else, to carry on", () => {
  for (const does of ["observe", "recommend"]) {
    const r = { followTheHours: 1, work: "Anything", owner: "Priya Shah", ai: { does } };
    assert.equal(read(r).trust.verdict, "not-yet");
    assert.ok(!read(r).findings.some((f) => f.level === "stop"));
    assert.equal(read({ ...r, owner: "IT" }).trust.verdict, "unowned");
  }
});

test("autonomy goes up one grade at a time", () => {
  const r = proven("recommend");
  r.ai.wants = "act";
  assert.ok(ids(read(r)).includes("one-grade-at-a-time"));
});

test("not knowing is reported as not knowing", () => {
  const r = read({ followTheHours: 1, work: "Anything" });
  assert.equal(r.trust.verdict, "unplaced");
  assert.equal(r.first.id, "grade-not-known");
  const s = sentences(r);
  assert.match(s.people, /Nobody has checked/);
  assert.match(s.money, /Nothing has reached the accounts/);
  assert.equal(s.sample, "");
});

test("every hour is either shown, said or unknown", () => {
  for (const f of readdirSync(at("../examples/"))) {
    const { hours: h } = read(load(f.replace(".json", "")));
    assert.equal(h.shown + h.said + h.unknown, h.back, f);
    assert.equal(Object.values(h.byKind).reduce((n, k) => n + k.shown + k.said, 0), h.shown + h.said, f);
  }
});

test("the words say how many hours are only hearsay", () => {
  assert.equal(sentences(read(load("2-ninety-days"))).split, "6 hours: customers paid for. 3 hours: people learning. 4 hours: somebody said so, and nobody has measured it, so it isn't counted as shown. 13 hours: nobody can say.");
  assert.doesNotMatch(sentences(read(load("3-six-months"))).split, /somebody said/);
});

test("an hour with no words beside it isn't shown, whatever the proof says", () => {
  const r = base();
  r.went = [{ to: "sold", hours: 10, proof: "accounts" }];
  assert.equal(read(r).hours.shown, 0);
  assert.equal(read(r).hours.said, 10);
});

test("spending more hours than came back is caught", () => {
  const r = base();
  r.went.push({ to: "other", what: "More", hours: 10, proof: "measured" });
  assert.equal(read(r).hours.over, 6);
  assert.ok(ids(read(r)).includes("spent-twice"));
});

test("money counts only when it's in the accounts and a person confirmed it, and income is kept apart from savings", () => {
  const r = base();
  const m = read(r).money;
  assert.deepEqual([m.income, m.saved, m.claimed], [4900, 1900, 0]);
  r.went[0].confirmedBy = "Finance";
  assert.deepEqual([read(r).money.income, read(r).money.claimed], [0, 4900]);
  r.went[0].confirmedBy = "Martin Cole";
  r.went[0].proof = "measured";
  assert.equal(read(r).money.income, 0);
  assert.ok(ids(read(r)).includes("money-not-confirmed"));
});

test("only checks done without the AI say anything about people", () => {
  const r = base();
  r.learning = r.learning.map((l) => ({ ...l, withoutAI: false }));
  assert.equal(read(r).people.checks, 0);
  assert.ok(ids(read(r)).includes("never-checked-people"));
});

test("the checks on people are read in date order, whatever order they were typed in", () => {
  const r = base();
  r.learning.reverse();
  assert.equal(read(r).people.direction, "better");
});

test("teams, departments and blanks are nobody", () => {
  for (const n of ["", " ", "IT", "the team", "Our finance team", "Ops", "tbc", "Unknown", "unknown, find out", "Everyone", "the board", "vendor", "don't know", null, undefined, 4]) assert.equal(isPerson(n), false, String(n));
  for (const n of ["Priya Shah", "Sam", "Ian Board", "Itai Levy", "Usha", "Will Teams"]) assert.equal(isPerson(n), true, n);
});

test("the lowest plausible rate matches the published formula", () => {
  // With no failures in n cases the exact answer is 0.05^(1/n).
  for (const n of [10, 50, 200]) assert.ok(Math.abs(couldBeAsLowAs(n, n) - 0.05 ** (1 / n)) < 1e-9);
  assert.ok(Math.abs(couldBeAsLowAs(38, 41) - 0.8216) < 1e-3);
  assert.equal(couldBeAsLowAs(0, 10), 0);
  assert.ok(couldBeAsLowAs(9500, 10000) > 0.945);
});

test("a broken record is refused with the place and the reason, and never throws", () => {
  const junk = [null, 4, "x", [], {}, { followTheHours: 2, work: "a" }, { followTheHours: 1 }, { followTheHours: 1, work: "a", tasks: 3 }, { followTheHours: 1, work: "a", tasks: [null] }, { followTheHours: 1, work: "a", tasks: [{ name: "t", before: "5", after: 1 }] }, { followTheHours: 1, work: "a", went: [{ to: "constructor", hours: 1, proof: "toString" }] }, { followTheHours: 1, work: "a", ai: { does: "fly" } }, { followTheHours: 1, work: "a", ai: { test: { right: 5, of: 4 } } }, { followTheHours: 1, work: "a", learning: [{ right: 1, of: 2 }] }, { followTheHours: 1, work: "a", opened: "2026-02-30" }, { followTheHours: 1, work: "a", checking: [{ hours: -1 }] }, { followTheHours: 1, work: "a", ai: { standard: { right: Infinity, cases: 1 } } }];
  for (const j of junk) {
    const r = read(j);
    assert.equal(r.ok, false, JSON.stringify(j));
    assert.ok(r.problems.every((p) => p.where && p.what));
  }
  assert.deepEqual(validate(base()), []);
});

test("the comparison with last time names what moved and nothing else", () => {
  const a = snapshot(read(load("2-ninety-days")));
  const b = snapshot(read(load("3-six-months")));
  assert.deepEqual(since(a, a), []);
  const lines = since(a, b).join(" ");
  assert.match(lines, /Hours you can show: 9, now 19\./);
  assert.match(lines, /prepare, now recommend/);
  assert.match(lines, /4 of 10, now 7 of 10/);
});

test("nothing in the wording tells anyone it's safe", () => {
  for (const does of GRADES) {
    const s = Object.values(sentences(read(proven(does)))).join(" ");
    assert.doesNotMatch(s, /\bsafe\b|guarantee|approved for/i);
  }
});

test("every finding the rules can make is described in RULES.md", () => {
  const src = readFileSync(at("../rules.mjs"), "utf8");
  const doc = readFileSync(at("../RULES.md"), "utf8");
  const order = [...src.match(/const ORDER = \[([\s\S]*?)\];/)[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
  const made = new Set([...src.matchAll(/find\("([a-z-]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...made].sort(), [...order].sort());
  const described = [...doc.matchAll(/^\| \d+ \| `([a-z-]+)`/gm)].map((m) => m[1]);
  assert.deepEqual(described, order, "RULES.md should list the findings in the order the rules use");
});

test("the words are plain: no em dashes anywhere a person reads", () => {
  for (const f of ["rules.mjs", "format.mjs", "cli.mjs", "mcp.mjs", "README.md", "RULES.md"]) assert.doesNotMatch(readFileSync(at(`../${f}`), "utf8"), /\u2014/, f);
});
