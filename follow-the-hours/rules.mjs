// Follow the hours: the rules.
//
// One record goes in, one reading comes out. Plain functions: no network, no AI model, no files, no clock.
// The website, the command line, the MCP server and the Claude plugin all run this same file, so the same
// record gets the same answer everywhere. Every rule here is described in RULES.md and tested in test/.

export const RULES_VERSION = "1.0.1";
export const RECORD_VERSION = 1;

export const GRADES = ["observe", "recommend", "prepare", "act"];

export const GRADE_TEXT = {
  observe: "works beside a person, with its output held back",
  recommend: "drafts, and a person decides",
  prepare: "does the work, and a person approves it",
  act: "acts without a person checking first",
};

export const WENT = {
  sold: "Work a customer paid for",
  cost: "Spending that stopped",
  customers: "Better or faster for customers",
  learning: "People learning",
  other: "Something else",
};

export const PROOF = {
  accounts: "in the accounts",
  measured: "measured",
  said: "somebody said so",
};

export const DECISIONS = {
  more: "Let it do more",
  same: "Leave it as it is",
  less: "Move it back",
  stop: "Stop",
};

const TOOL = "https://github.com/reynolds-uk/ai-playbook/tree/main/tools/";
const READ = {
  columns: TOOL + "04-two-columns",
  testSet: TOOL + "05-test-set",
  grades: TOOL + "06-grades-and-gates",
  register: TOOL + "07-register",
  curriculum: TOOL + "08-curriculum",
  sort: TOOL + "02-delete-automate-augment",
};

// Lower comes first. The first finding is the one thing to do next, so the order is the policy.
// Anything that can hurt somebody today comes before anything about money or measurement.
const ORDER = [
  "acting-without-owner",
  "serious-mistake",
  "required-work-deleted",
  "cannot-be-stopped",
  "doing-more-than-tested",
  "people-getting-worse",
  "spent-twice",
  "no-owner",
  "checking-costs-more",
  "teaching-work-gone",
  "hours-nobody-can-show",
  "money-not-confirmed",
  "never-checked-people",
  "not-ready-for-more",
  "one-grade-at-a-time",
  "taught-not-known",
  "grade-not-known",
  "no-hours-back",
];

const LEVEL = {
  "acting-without-owner": "stop",
  "serious-mistake": "stop",
  "required-work-deleted": "stop",
  "cannot-be-stopped": "stop",
  "doing-more-than-tested": "stop",
};

// ---------- small helpers

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const text = (v) => (typeof v === "string" ? v.trim() : "");
const round = (n) => Math.round(n * 100) / 100;
const sum = (list, f) => round(list.reduce((n, x) => n + f(x), 0));
const isDate = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const hours = (n) => plural(round(n), "hour");

// "the team", "IT", "tbc" and a blank are all the same answer: nobody.
const NOBODY =
  /^(|-|\?|n\/?a|none|nobody|no one|no-one|unknown|unknown, find out|not sure|don'?t know|tb[acd]|to confirm|various|everyone|all of us|us|we|((the|our) )?(\w+ )?(team|department|committee)|((the|our) )?(board|business|company|vendor|supplier|staff)|it|hr|ops|operations|finance|legal|management|leadership)$/i;
export const isPerson = (v) => !NOBODY.test(text(v));

/**
 * How low the real rate could plausibly be, given this many right out of this many.
 * The exact one-sided 95% bound (Clopper and Pearson, 1934). It assumes the cases are a fair sample of the
 * real work. Cases picked because they are awkward are not, so read it as a caution and not as a promise.
 */
export function couldBeAsLowAs(right, of) {
  if (!isNum(right) || !isNum(of) || of <= 0 || right <= 0) return 0;
  if (of > 20000) {
    // With this many cases the exact sum is slow and Wilson's formula gives the same whole per cent.
    const z = 1.6449;
    const p = right / of;
    return (p + (z * z) / (2 * of) - z * Math.sqrt((p * (1 - p)) / of + (z * z) / (4 * of * of))) / (1 + (z * z) / of);
  }
  // P(X >= right) for X ~ Binomial(of, p), summed in logs so that large sets don't overflow.
  const logFact = [0];
  for (let i = 1; i <= of; i++) logFact[i] = logFact[i - 1] + Math.log(i);
  const tail = (p) => {
    let t = 0;
    for (let k = right; k <= of; k++) {
      t += Math.exp(logFact[of] - logFact[k] - logFact[of - k] + k * Math.log(p) + (k === of ? 0 : (of - k) * Math.log1p(-p)));
    }
    return t;
  };
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (tail(mid) > 0.05) hi = mid;
    else lo = mid;
  }
  return lo;
}

// Always rounded down, because it's used for the lowest a rate could be.
export const percent = (x) => `${Math.floor(x * 100 + 1e-9)}%`;

// A score to one decimal place, never rounded up to a bar it didn't reach.
export function rate(right, of, bar = Infinity) {
  const x = (right * 100) / of;
  const near = Math.round(x * 10) / 10;
  return `${x < bar && near >= bar ? Math.floor(x * 10) / 10 : near}%`;
}

// ---------- is it a record at all?

/** Every problem that would make a reading wrong, in plain words. An empty list means it can be read. */
export function validate(record) {
  const out = [];
  const bad = (where, what) => out.push({ where, what });
  if (!isObj(record)) return [{ where: "the file", what: "This isn't a Follow the hours record." }];
  if (record.followTheHours !== RECORD_VERSION) {
    bad("followTheHours", `This should be ${RECORD_VERSION}. It says which version of the record this is.`);
  }
  if (!text(record.work)) bad("work", "Say what the work is, for example “Contract renewals”.");

  const date = (v, where) => {
    if (v !== undefined && v !== null && v !== "" && !isDate(v)) bad(where, "Write the date as YYYY-MM-DD.");
  };
  const amount = (v, where, what) => {
    if (!isNum(v) || v < 0) bad(where, `${what} should be a number, nought or more.`);
  };
  const list = (v, where) => {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) {
      bad(where, "This should be a list.");
      return [];
    }
    return v.map((x, i) => {
      if (!isObj(x)) bad(`${where}[${i}]`, "This should be an entry with named fields.");
      return isObj(x) ? x : null;
    });
  };
  const score = (v, where) => {
    if (!Number.isInteger(v.of) || v.of < 1) bad(`${where}.of`, "Say how many cases there were, as a whole number.");
    if (!Number.isInteger(v.right) || v.right < 0) bad(`${where}.right`, "Say how many were right, as a whole number.");
    else if (Number.isInteger(v.of) && v.right > v.of) bad(`${where}.right`, "More were right than there were cases.");
  };

  date(record.opened, "opened");
  date(record.nextReview, "nextReview");

  list(record.tasks, "tasks").forEach((t, i) => {
    if (!t) return;
    const at = `tasks[${i}]`;
    if (!text(t.name)) bad(`${at}.name`, "Name the task.");
    amount(t.before, `${at}.before`, "Hours before");
    amount(t.after, `${at}.after`, "Hours now");
    if (t.taught !== undefined && !["lot", "little", "unknown"].includes(t.taught)) bad(`${at}.taught`, "Use lot, little or unknown.");
    if (t.how !== undefined && !["automate", "assist", "delete", "keep"].includes(t.how)) bad(`${at}.how`, "Use automate, assist, delete or keep.");
    if (t.required !== undefined && typeof t.required !== "boolean") bad(`${at}.required`, "Use true or false.");
  });
  list(record.checking, "checking").forEach((c, i) => {
    if (c) amount(c.hours, `checking[${i}].hours`, "Hours spent checking");
  });
  list(record.went, "went").forEach((w, i) => {
    if (!w) return;
    const at = `went[${i}]`;
    if (!Object.hasOwn(WENT, w.to)) bad(`${at}.to`, `Use one of: ${Object.keys(WENT).join(", ")}.`);
    amount(w.hours, `${at}.hours`, "Hours");
    if (!Object.hasOwn(PROOF, w.proof)) bad(`${at}.proof`, `Use one of: ${Object.keys(PROOF).join(", ")}.`);
    if (w.money !== undefined && w.money !== null) amount(w.money, `${at}.money`, "Money");
  });
  if (record.aiCost !== undefined && record.aiCost !== null) amount(record.aiCost, "aiCost", "What the AI costs");

  if (record.ai !== undefined && record.ai !== null) {
    if (!isObj(record.ai)) bad("ai", "This should be an entry with named fields.");
    else {
      const ai = record.ai;
      for (const k of ["does", "wants"]) {
        if (ai[k] !== undefined && ai[k] !== null && !GRADES.includes(ai[k])) bad(`ai.${k}`, `Use one of: ${GRADES.join(", ")}.`);
      }
      if (ai.standard !== undefined && ai.standard !== null) {
        if (!isObj(ai.standard)) bad("ai.standard", "This should be an entry with named fields.");
        else {
          if (!isNum(ai.standard.right) || ai.standard.right <= 0 || ai.standard.right > 100) bad("ai.standard.right", "Give the per cent that must be right, from 1 to 100.");
          if (!Number.isInteger(ai.standard.cases) || ai.standard.cases < 1) bad("ai.standard.cases", "Say how many cases are enough, as a whole number.");
          date(ai.standard.writtenOn, "ai.standard.writtenOn");
        }
      }
      if (ai.test !== undefined && ai.test !== null) {
        if (!isObj(ai.test)) bad("ai.test", "This should be an entry with named fields.");
        else {
          score(ai.test, "ai.test");
          if (ai.test.serious !== undefined && ai.test.serious !== null && (!Number.isInteger(ai.test.serious) || ai.test.serious < 0)) bad("ai.test.serious", "Say how many mistakes were serious, as a whole number.");
          date(ai.test.on, "ai.test.on");
        }
      }
      date(ai.changedOn, "ai.changedOn");
    }
  }
  list(record.learning, "learning").forEach((l, i) => {
    if (!l) return;
    score(l, `learning[${i}]`);
    if (!isDate(l.on)) bad(`learning[${i}].on`, "Write the date as YYYY-MM-DD.");
  });
  list(record.reviews, "reviews").forEach((r, i) => {
    if (!r) return;
    if (!isDate(r.on)) bad(`reviews[${i}].on`, "Write the date as YYYY-MM-DD.");
    if (!Object.hasOwn(DECISIONS, r.decision)) bad(`reviews[${i}].decision`, `Use one of: ${Object.keys(DECISIONS).join(", ")}.`);
    if (!isPerson(r.by)) bad(`reviews[${i}].by`, "Name the person who decided.");
  });
  return out;
}

// ---------- the three questions

/** Where did the hours go? */
export function readHours(record) {
  const tasks = record.tasks ?? [];
  const went = record.went ?? [];
  const before = sum(tasks, (t) => t.before);
  const after = sum(tasks, (t) => t.after);
  const back = round(before - after);
  const checking = sum(record.checking ?? [], (c) => c.hours);
  // An hour counts as shown when somebody measured it or finance can see it, and it says what the hour went on.
  const isShown = (w) => w.proof !== "said" && text(w.what) !== "";
  const shown = sum(went.filter(isShown), (w) => w.hours);
  const claimed = sum(went, (w) => w.hours);
  const said = round(claimed - shown);
  const byKind = Object.fromEntries(
    Object.keys(WENT).map((k) => [
      k,
      { shown: sum(went.filter((w) => w.to === k && isShown(w)), (w) => w.hours), said: sum(went.filter((w) => w.to === k && !isShown(w)), (w) => w.hours) },
    ]),
  );
  return { before, after, back, checking, net: round(back - checking), shown, said, unknown: Math.max(0, round(back - claimed)), over: Math.max(0, round(claimed - Math.max(0, back))), byKind };
}

/** What reached the accounts? Money is never added to hours, and income is never added to savings. */
export function readMoney(record) {
  const lines = (record.went ?? []).filter((w) => (w.to === "sold" || w.to === "cost") && isNum(w.money) && w.money > 0);
  const confirmed = (w) => w.proof === "accounts" && isPerson(w.confirmedBy);
  const total = (to, ok) => sum(lines.filter((w) => w.to === to && confirmed(w) === ok), (w) => w.money);
  return {
    currency: text(record.currency) || "£",
    per: text(record.moneyPer) || "quarter",
    income: total("sold", true),
    saved: total("cost", true),
    claimed: round(total("sold", false) + total("cost", false)),
    aiCost: isNum(record.aiCost) ? record.aiCost : null,
  };
}

/** How far has the AI earned what it does today, and could it do more? A person decides. This says what is missing. */
export function readTrust(record) {
  const ai = isObj(record.ai) ? record.ai : {};
  const does = GRADES.includes(ai.does) ? ai.does : null;
  const wants = GRADES.includes(ai.wants) ? ai.wants : null;
  const std = isObj(ai.standard) ? ai.standard : null;
  const test = isObj(ai.test) ? ai.test : null;
  const checks = [];
  const add = (id, ok, yes, no) => checks.push({ id, ok, text: ok ? yes : no });

  add("owner", isPerson(record.owner), `${text(record.owner)} answers for it.`, "Nobody is named as answering for it. A team or a department doesn't count.");
  add("stop", isPerson(ai.stoppedBy), `${text(ai.stoppedBy)} can stop it.`, "Nobody is named who can stop it.");
  add("standard", Boolean(std), std ? `The standard is written down: ${std.right}% right over at least ${plural(std.cases, "case")}.` : "", "There's no written standard for how good is good enough.");
  add("test", Boolean(test), test ? `It got ${test.right} of ${test.of} right.` : "", "It hasn't been tested on your own cases.");
  if (std && test) {
    const early = !std.writtenOn || !test.on ? null : std.writtenOn <= test.on;
    add("standard-first", early === true, "The standard was written before the test.", early === false ? "The standard was written after the test, so it can't be used to pass it." : "Date the standard and the test, to show which came first.");
    add("enough", test.of >= std.cases, `${plural(test.of, "case")} is enough by your own standard.`, `${plural(test.of, "case")} isn't enough. Your standard says ${std.cases}.`);
    add("good-enough", test.right * 100 >= std.right * test.of, `${rate(test.right, test.of, std.right)} right meets your ${std.right}%.`, `${rate(test.right, test.of, std.right)} right is short of your ${std.right}%.`);
  }
  if (test) {
    const known = Number.isInteger(test.serious);
    add("serious", known && test.serious === 0, "None of the mistakes was serious.", known ? `${plural(test.serious, "mistake was", "mistakes were")} serious. One is enough to hold it back, however good the average.` : "Nobody has said whether any of the mistakes was serious.");
    if (ai.changedOn) {
      add("since-change", Boolean(test.on) && test.on >= ai.changedOn, "It has been tested since it last changed.", "It has changed since it was tested. Test it again.");
    }
  }

  const missing = checks.filter((c) => !c.ok);
  const level = does ? GRADES.indexOf(does) : -1;
  const next = level >= 0 && level < GRADES.length - 1 ? GRADES[level + 1] : null;
  // Observing and drafting are how evidence is gathered, so they need an owner and nothing more.
  // From Prepare up, the work counts as done, so everything has to be in place.
  const holds = level >= 2 ? missing.length === 0 : checks[0].ok;
  let verdict;
  if (level < 0) verdict = "unplaced";
  else if (!holds) verdict = level >= 2 ? "ahead" : "unowned";
  else if (next && missing.length === 0) verdict = "ready";
  else verdict = level === GRADES.length - 1 ? "holds" : "not-yet";

  return { name: text(ai.name) || "The AI", does, wants, next, checks, missing, verdict, lowest: test ? couldBeAsLowAs(test.right, test.of) : null, test: test ? { right: test.right, of: test.of } : null };
}

/** Can the people still do it, and did they keep the work that taught them? */
export function readPeople(record) {
  const tasks = record.tasks ?? [];
  const taught = tasks.filter((t) => t.taught === "lot");
  const before = sum(taught, (t) => t.before);
  const after = sum(taught, (t) => t.after);
  // Only a check done without the AI says anything about what a person has learned.
  const checks = (record.learning ?? []).filter((l) => l.withoutAI === true).slice().sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : 0));
  const first = checks[0] ?? null;
  const last = checks.length > 1 ? checks[checks.length - 1] : null;
  let direction = "unknown";
  if (first && last) {
    const d = last.right * first.of - first.right * last.of;
    direction = d > 0 ? "better" : d < 0 ? "worse" : "same";
  }
  return { taught: { before, after, gone: taught.filter((t) => t.before > 0 && t.after === 0).map((t) => t.name) }, notKnown: tasks.filter((t) => t.before > t.after && (t.taught === undefined || t.taught === "unknown")).map((t) => t.name), checks: checks.length, first, last, direction };
}

// ---------- the reading

/**
 * Read one record. Returns every figure, every finding in order, and the one thing to do first.
 * It never says that something is safe, and it never makes the decision.
 */
export function read(record) {
  const problems = validate(record);
  if (problems.length) return { ok: false, problems };

  const h = readHours(record);
  const m = readMoney(record);
  const t = readTrust(record);
  const p = readPeople(record);
  const found = [];
  const find = (id, part, title, next, more) => found.push({ id, part, level: LEVEL[id] ?? "fix", title, next, more });
  const level = t.does ? GRADES.indexOf(t.does) : -1;
  const lacks = (id) => t.missing.some((c) => c.id === id);
  const serious = record.ai?.test?.serious;

  // Trust
  if (level >= 2 && lacks("owner")) {
    find("acting-without-owner", "trust", `${t.name} ${GRADE_TEXT[t.does]}, and nobody answers for it`, "Put one person's name against it today, or move it back to drafting until you can.", READ.register);
  } else if (level >= 0 && lacks("owner")) {
    find("no-owner", "trust", "Nobody is named as answering for this work", "Name one person. A team can't be on the hook.", READ.register);
  }
  if (level >= 2 && Number.isInteger(serious) && serious > 0) {
    find("serious-mistake", "trust", `${serious === 1 ? "A serious mistake" : `${serious} serious mistakes`} in the test, and it's still ${t.does === "act" ? "acting on its own" : "doing the work"}`, "Move it back to drafting, find out why, and run the same cases again.", READ.grades);
  }
  if (level >= 2 && lacks("stop")) {
    find("cannot-be-stopped", "trust", "Nobody is named who can stop it", "Name the person who can switch it off, and have them practise doing it.", READ.register);
  }
  const gaps = t.missing.filter((c) => !["owner", "stop", "serious"].includes(c.id) || (c.id === "serious" && !Number.isInteger(serious)));
  if (level >= 2 && gaps.length) {
    find("doing-more-than-tested", "trust", `${t.name} is doing more than the evidence supports`, `${gaps[0].text} Move it back to drafting until that's put right.`, gaps[0].id === "test" ? READ.testSet : READ.grades);
  }
  if (level >= 0 && level < 2 && t.wants && GRADES.indexOf(t.wants) > level && t.missing.length) {
    find("not-ready-for-more", "trust", `Not ready to do more yet: ${plural(t.missing.length, "thing is", "things are")} missing`, t.missing[0].text, t.missing[0].id === "test" ? READ.testSet : READ.grades);
  }
  if (t.wants && level >= 0 && GRADES.indexOf(t.wants) > level + 1) {
    find("one-grade-at-a-time", "trust", "That skips a step", `Autonomy is earned one grade at a time. The next one is ${t.next}: it ${GRADE_TEXT[t.next]}.`, READ.grades);
  }
  if (level < 0) {
    find("grade-not-known", "trust", "The record doesn't say how much the AI does on its own", "Find out whether it drafts, does the work for approval, or acts without anyone checking.", READ.grades);
  }

  // People
  if (p.direction === "worse") {
    find("people-getting-worse", "people", `Without the AI, people got ${p.last.right} of ${p.last.of} right. It was ${p.first.right} of ${p.first.of}`, "Give some of the work back to people, with somebody experienced marking it. Then check again.", READ.curriculum);
  }
  if (p.taught.gone.length) {
    find("teaching-work-gone", "people", `Work that taught people has gone completely: ${p.taught.gone.join(", ")}`, "Keep a share of it for people, and call it training.", READ.curriculum);
  }
  if (!p.checks && h.back > 0) {
    find("never-checked-people", "people", "Nobody has checked what people can do without the AI", "Give someone a fresh case and no AI. Have a senior mark it. Put a date in to do it again.", READ.curriculum);
  }
  if (p.notKnown.length) {
    find("taught-not-known", "people", `Nobody has said whether this work taught people anything: ${p.notKnown.join(", ")}`, "Ask the people who did it five years ago what they learned from it.", READ.curriculum);
  }
  const deleted = (record.tasks ?? []).filter((x) => x.how === "delete" && x.required === true).map((x) => x.name);
  if (deleted.length) {
    find("required-work-deleted", "people", `Work that somebody requires has been deleted: ${deleted.join(", ")}`, "Put it back, then ask whoever requires it whether it can change.", READ.sort);
  }

  // Hours and money
  if (h.over > 0) {
    find("spent-twice", "hours", `${hours(h.over)} more went out than came back`, "Something has been counted twice. Go through the list and take it out.", READ.columns);
  }
  if (h.back > 0 && h.checking >= h.back) {
    find("checking-costs-more", "hours", `Checking the AI's work takes ${hours(h.checking)}. It gives back ${round(h.back)}`, "Look at what's being checked and why. It may be the wrong work to give it.", READ.sort);
  }
  if (h.back <= 0 && (record.tasks ?? []).length) {
    find("no-hours-back", "hours", h.back < 0 ? `The work takes ${hours(-h.back)} more than it did` : "No hours have come back", "That can be right, if the work got better. Say what got better and how you know.", READ.columns);
  }
  const loose = round(h.unknown + h.said);
  if (loose > 0) {
    find("hours-nobody-can-show", "hours", h.shown > 0 ? `Nobody can show where ${loose} of the ${hours(h.back)} went` : `Nobody can show where any of the ${hours(h.back)} went`, "Ask the people who got the time back what they did with it. Write down what they say, then measure one of them.", READ.columns);
  }
  if (m.claimed > 0) {
    find("money-not-confirmed", "money", `${m.currency}${m.claimed.toLocaleString("en-GB")} a ${m.per} has been claimed and isn't confirmed`, "Ask finance to point to it in the accounts. Until they can, leave it out of the total.", READ.columns);
  }

  found.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  return { ok: true, rules: RULES_VERSION, work: text(record.work), per: text(record.per), madeUp: record.madeUp === true, hours: h, money: m, trust: t, people: p, findings: found, first: found[0] ?? null };
}

// ---------- in words

const VERDICT = {
  unplaced: () => "Nobody has said how much it does on its own.",
  unowned: () => "Nobody answers for it, so it can't be trusted with more.",
  ahead: (t) => `${t.name} ${GRADE_TEXT[t.does]}, and the evidence doesn't support that yet.`,
  "not-yet": (t) => `${t.name} ${GRADE_TEXT[t.does]}. It isn't ready to do more.`,
  ready: (t) => `${t.name} ${GRADE_TEXT[t.does]}. The evidence is there to ask whether it should do more, and that's for a person to decide.`,
  holds: (t) => `${t.name} ${GRADE_TEXT[t.does]}, and the evidence on record supports it. Keep testing.`,
};

const SPLIT = { sold: "customers paid for", cost: "spending that stopped", customers: "better or faster for customers", learning: "people learning", other: "something else" };

/** The reading as a few plain sentences. Used by every way in, so the words match as well as the numbers. */
export function sentences(r) {
  if (!r.ok) return null;
  const { hours: h, money: m, trust: t, people: p } = r;
  const per = r.per ? ` ${r.per}` : "";
  const cash = (n) => `${m.currency}${n.toLocaleString("en-GB")}`;
  const out = {};
  out.headline = h.back > 0 ? `${hours(h.back)}${per} came back. You can show where ${h.shown === 0 ? "none of them" : h.shown >= h.back ? "all of them" : round(h.shown)} went.` : h.back < 0 ? `This work takes ${hours(-h.back)}${per} more than it did.` : r.hours.before === 0 ? "No hours have been written down yet." : "No hours have come back.";
  // Where they went, in words, for anyone who can't see the squares. What somebody said is always kept apart from what's shown.
  out.split = h.back > 0 ? [...Object.keys(SPLIT).filter((k) => h.byKind[k].shown > 0).map((k) => `${hours(h.byKind[k].shown)}: ${SPLIT[k]}.`), h.said > 0 ? `${hours(h.said)}: somebody said so, and nobody has measured it, so it isn't counted as shown.` : "", h.unknown > 0 ? `${hours(h.unknown)}: nobody can say.` : ""].filter(Boolean).join(" ") : "";
  out.checking = h.checking > 0 ? `It now takes ${hours(h.checking)} to check the AI's work, so the business is ${h.net > 0 ? `${hours(h.net)} up` : h.net < 0 ? `${hours(-h.net)} down` : "no better off"}.` : "Nobody has written down how long it takes to check the AI's work.";
  const banked = [m.income > 0 ? `${cash(m.income)} of new income` : "", m.saved > 0 ? `${cash(m.saved)} of spending that stopped` : ""].filter(Boolean);
  out.money = banked.length ? `In the accounts, each ${m.per}: ${banked.join(", and ")}.${m.aiCost !== null ? ` The AI costs ${cash(m.aiCost)}.` : " Nobody has written down what the AI costs."}` : "Nothing has reached the accounts yet.";
  out.trust = VERDICT[t.verdict](t);
  out.sample = t.test ? `It got ${t.test.right} of ${t.test.of} right. With that many cases, the real rate could be as low as ${percent(t.lowest)}.` : "";
  out.people = p.last ? `Without the AI, people got ${p.last.right} of ${p.last.of} right, against ${p.first.right} of ${p.first.of} the first time. These are small numbers, so read the reasons as well as the score.` : p.first ? `Without the AI, people got ${p.first.right} of ${p.first.of} right. That's the starting point. Check again to see which way it's going.` : "Nobody has checked what people can do without the AI.";
  out.first = r.first ? `${r.first.title}. ${r.first.next}` : "Nothing on this record needs putting right. Check that it's true, then put the next review in the diary.";
  return out;
}

/** What a review keeps, so that the next one has something to be compared with. */
export function snapshot(r) {
  return { back: r.hours.back, shown: r.hours.shown, checking: r.hours.checking, income: r.money.income, saved: r.money.saved, does: r.trust.does, right: r.trust.test?.right ?? null, of: r.trust.test?.of ?? null, people: r.people.last ?? r.people.first ? { right: (r.people.last ?? r.people.first).right, of: (r.people.last ?? r.people.first).of } : null, open: r.findings.map((f) => f.id) };
}

/** What has changed since a review, in plain words. */
export function since(was, now) {
  const out = [];
  const move = (a, b, say) => {
    if (a !== b) out.push(say(a, b));
  };
  move(was.back, now.back, (a, b) => `Hours back: ${a}, now ${b}.`);
  move(was.shown, now.shown, (a, b) => `Hours you can show: ${a}, now ${b}.`);
  move(was.checking, now.checking, (a, b) => `Hours spent checking: ${a}, now ${b}.`);
  move(was.income, now.income, (a, b) => `New income in the accounts: ${a}, now ${b}.`);
  move(was.saved, now.saved, (a, b) => `Spending that stopped: ${a}, now ${b}.`);
  move(was.does, now.does, (a, b) => `What the AI does: ${a ?? "not known"}, now ${b ?? "not known"}.`);
  if (now.of !== null && (was.right !== now.right || was.of !== now.of)) out.push(was.of === null ? `Tested for the first time: ${now.right} of ${now.of} right.` : `Test: ${was.right} of ${was.of}, now ${now.right} of ${now.of}.`);
  if (now.people && (!was.people || was.people.right !== now.people.right || was.people.of !== now.people.of)) out.push(was.people ? `People without the AI: ${was.people.right} of ${was.people.of}, now ${now.people.right} of ${now.people.of}.` : `People checked without the AI for the first time: ${now.people.right} of ${now.people.of}.`);
  const closed = was.open.filter((id) => !now.open.includes(id));
  const opened = now.open.filter((id) => !was.open.includes(id));
  if (closed.length) out.push(`${plural(closed.length, "thing")} put right.`);
  if (opened.length) out.push(`${plural(opened.length, "new thing")} to look at.`);
  return out;
}

export function emptyRecord() {
  return { followTheHours: RECORD_VERSION, work: "", per: "a week", owner: "", tasks: [], checking: [], went: [], ai: {}, learning: [], reviews: [] };
}
