// A made-up company running on the playbook for a year. The terminal, the website and the tests all use this one.

export const TIMES = [
  { title: "January", today: "2026-01-12", story: "Everybody has started something. They write down what AI is for, and put all of it in one place.", see: "An agent is paying invoices, and nobody answers for it." },
  { title: "April", today: "2026-04-13", story: "They went through the steps before buying anything else, and found eight that nobody needed.", see: "The board wants AI to win business. Most of the work is about cutting cost." },
  { title: "July", today: "2026-07-13", story: "They stopped two projects, and put the people on to quotes, which is what they wanted in the first place.", see: "The email assistant made a serious mistake in its test. It goes to the top of the list." },
  { title: "December", today: "2026-12-07", story: "Quotes go out the same day, and finance can point to the new business.", see: "Fewer things are running than anybody planned. The board can say what each one is for.", good: true },
];
export const STRATEGY = { playbook: 1, name: "Larkfield Supplies", goal: "Win back the trade customers who left over slow quotes", want: ["sell", "serve"], never: "Promise a customer money", madeUp: true };

const S = (name, ...a) => ({ name, answers: Object.fromEntries(a.map((x) => x.split(":"))) });
const ROUTINE = ["why:work", "checkable:yes", "teaches:no"];
const JUDGED = ["why:work", "checkable:no"];
const LEARNT = ["why:work", "checkable:yes", "teaches:yes"];
const STEPS = {
  quotes: [S("Read the request", ...ROUTINE), S("Key it into the quote system", "why:systems", "join:yes"), S("Look up what they paid before", ...ROUTINE), S("Set the price", ...JUDGED), S("Wait for a manager to sign it off", "why:waiting"), S("Print a copy for the file", "why:report", "read:no", "required:no"), S("Send it", ...ROUTINE)],
  invoices: [S("Open the post", ...ROUTINE), S("Key it into finance", "why:systems", "join:yes"), S("Match it to the order", ...ROUTINE), S("Second person checks the total", "why:incident", "caught:no", "required:no"), S("Chase differences", ...LEARNT), S("Email a copy to the manager", "why:report", "read:no", "required:no")],
  emails: [S("Read it", ...ROUTINE), S("Find the order", "why:systems", "join:unsure"), S("Write a reply", ...JUDGED), S("Copy it into the customer record", "why:systems", "join:yes")],
  contracts: [S("Print it", "why:unknown", "missed:no", "required:no"), S("Read every page", ...JUDGED), S("Log the dates", ...ROUTINE)],
};
const job = (id, what, who, by, done) => ({ id, what, who, by, ...(done ? { done } : {}) });

const WORK = [
  ["trade-quotes", "Quotes for trade customers", "2026-01-05", [
    { stage: "design", aim: "sell", owner: "Amara Osei", stopIf: "customers wait longer for a price than they do now", decideBy: "2026-02-09", noAnswer: ["steps"] },
    { stage: "execution", steps: "quotes", decideBy: "2026-04-17", ai: { does: "recommend", standard: { right: 95, cases: 60 }, test: { of: 60, right: 57, serious: 0 } }, jobs: [job(1, "Stop “Key it into the quote system”", "Leo Hart", "2026-04-15"), job(2, "Ask who reads the printed copies", "Amara Osei", "2026-03-06", "2026-03-04")] },
    { stage: "acceleration", steps: "quotes", decideBy: "2026-08-14", ai: { does: "prepare", stoppedBy: "Amara Osei", standard: { right: 95, cases: 60 }, test: { of: 60, right: 59, serious: 0 } }, results: [{ what: "Quotes we used to turn down", proof: "accounts", money: 24000, confirmedBy: "Martin Cole" }, { what: "Prices back the same day", proof: "measured" }], jobs: [job(3, "Show the Leeds branch how it works", "Leo Hart", "2026-07-16")] },
    { stage: "scaling", steps: "quotes", decideBy: "2026-12-11", ai: { does: "prepare", stoppedBy: "Amara Osei", standard: { right: 95, cases: 60 }, test: { of: 120, right: 118, serious: 0 } }, results: [{ what: "Quotes we used to turn down", proof: "accounts", money: 38000, confirmedBy: "Martin Cole" }, { what: "Prices back the same day", proof: "measured" }], jobs: [job(4, "Agree next year's target with Leeds", "Amara Osei", "2026-12-18")] },
  ]],
  ["supplier-invoices", "Supplier invoices", "2026-01-05", [
    { stage: "execution", aim: "save", stopIf: "a supplier is paid twice", decideBy: "2026-02-02", ai: { does: "act" }, noAnswer: ["owner", "steps", "ai.stoppedBy", "ai.standard", "ai.test"] },
    { stage: "execution", owner: "Tom Reilly", steps: "invoices", decideBy: "2026-05-04", ai: { does: "recommend", standard: { right: 98, cases: 100 } }, noAnswer: ["ai.test"], jobs: [job(1, "Mark a hundred real invoices for the test", "Tom Reilly", "2026-04-17")] },
    { stage: "acceleration", owner: "Tom Reilly", steps: "invoices", decideBy: "2026-08-03", ai: { does: "prepare", stoppedBy: "Tom Reilly", standard: { right: 98, cases: 100 }, test: { of: 120, right: 118, serious: 0 } }, results: [{ what: "One temp fewer", proof: "accounts", money: 6200, confirmedBy: "Martin Cole" }], jobs: [] },
    { stage: "acceleration", owner: "Tom Reilly", steps: "invoices", decideBy: "2027-01-11", ai: { does: "prepare", stoppedBy: "Tom Reilly", standard: { right: 98, cases: 100 }, test: { of: 200, right: 198, serious: 0 } }, results: [{ what: "One temp fewer", proof: "accounts", money: 6200, confirmedBy: "Martin Cole" }] },
  ]],
  ["customer-emails", "Answering customer emails", "2026-01-05", [
    { stage: "ideation", aim: "serve", owner: "Priya Shah", stopIf: "complaints go up", decideBy: "2026-01-30", noAnswer: ["steps"] },
    { stage: "design", steps: "emails", decideBy: "2026-05-11" },
    { stage: "execution", steps: "emails", decideBy: "2026-07-31", ai: { does: "prepare", stoppedBy: "Priya Shah", standard: { right: 95, cases: 80 }, test: { of: 80, right: 77, serious: 1 } } },
    { stage: "acceleration", steps: "emails", decideBy: "2027-01-08", ai: { does: "recommend", standard: { right: 95, cases: 80 }, test: { of: 80, right: 79, serious: 0 } }, results: [{ what: "Replies within the hour", proof: "measured" }], jobs: [job(1, "Ask ten customers what they think of the replies", "Priya Shah", "2026-12-04")] },
  ]],
  ["product-descriptions", "Product descriptions", "2026-01-05", [
    { stage: "execution", owner: "Leo Hart", decideBy: "2026-03-30", ai: { does: "recommend" }, noAnswer: ["aim", "steps", "stopIf", "ai.standard", "ai.test"] },
    { stage: "execution", owner: "Leo Hart", aim: "save", decideBy: "2026-05-29", ai: { does: "recommend" }, noAnswer: ["steps", "stopIf", "ai.standard", "ai.test"] },
    { stage: "stopped" }, { stage: "stopped" },
  ]],
  ["reading-contracts", "Reading supplier contracts", "2026-02-02", [
    null,
    { stage: "ideation", aim: "save", owner: "Tom Reilly", steps: "contracts", stopIf: "a lawyer still has to read every page", decideBy: "2026-05-08" },
    { stage: "stopped", steps: "contracts" }, { stage: "stopped", steps: "contracts" },
  ]],
  ["stock-forecasts", "Forecasting stock", "2026-06-15", [
    null, null,
    { stage: "ideation", aim: "sell", owner: "Nadia Karim", stopIf: "it's no better than the buyer's own guess", decideBy: "2026-08-10", noAnswer: ["steps"] },
    { stage: "execution", aim: "sell", owner: "Nadia Karim", stopIf: "it's no better than the buyer's own guess", decideBy: "2026-12-18", noAnswer: ["steps"], ai: { does: "observe", standard: { right: 85, cases: 50 }, test: { of: 50, right: 46, serious: 0 } } },
  ]],
];

const D = (id, on, decision, by, why, stage, to, ai) => ({ id, line: { on, decision, by, why, stage, ...(to ? { to } : {}), ...(ai ? { ai } : {}) } });
const DECIDED = [
  D("supplier-invoices", "2026-01-14", "less", "Tom Reilly", "It was paying invoices nobody had looked at.", "execution", null, "recommend"),
  D("customer-emails", "2026-02-02", "go", "Priya Shah", "Six of the team asked to use it.", "ideation", "design"),
  D("trade-quotes", "2026-02-09", "go", "Amara Osei", "Two branches used it for a week and wanted it back.", "design", "execution"),
  D("trade-quotes", "2026-04-17", "go", "Amara Osei", "57 of 60 right, and customers get a price the same day.", "execution", "acceleration"),
  D("reading-contracts", "2026-05-08", "stop", "Tom Reilly", "A lawyer would still have to read every page.", "ideation", "stopped"),
  D("product-descriptions", "2026-05-29", "stop", "Leo Hart", "Nobody could say what it was for.", "execution", "stopped"),
  D("supplier-invoices", "2026-06-10", "more", "Tom Reilly", "118 of 120 right, against our standard of 98%.", "execution", null, "prepare"),
  D("customer-emails", "2026-07-14", "less", "Priya Shah", "It promised a refund we don't give.", "execution", null, "recommend"),
  D("trade-quotes", "2026-09-04", "go", "Amara Osei", "Leeds used it without changing anything.", "acceleration", "scaling"),
  D("stock-forecasts", "2026-10-05", "go", "Nadia Karim", "It beat the buyer on 31 lines out of 50.", "design", "execution"),
];

/** The company at one of the four times. */
export function company(n) {
  const t = TIMES[n];
  const items = [];
  for (const [id, name, opened, at] of WORK) {
    if (!at[n]) continue;
    const w = { playbook: 1, name, opened };
    // What was known before is still known, unless this time says something newer.
    for (const s of at.slice(0, n + 1)) {
      if (!s) continue;
      const { noAnswer, steps, jobs, ...rest } = s;
      Object.assign(w, rest, steps ? { steps: STEPS[steps] } : {});
      if (jobs) w.jobs = jobs;
      if (noAnswer) w.noAnswer = noAnswer;
      else delete w.noAnswer;
    }
    if (w.stage === "stopped") delete w.decideBy;
    const decisions = DECIDED.filter((d) => d.id === id && d.line.on <= t.today).map((d) => d.line);
    if (decisions.length) w.decisions = decisions;
    items.push({ id, work: structuredClone(w) });
  }
  return { ...t, strategy: STRATEGY, items };
}
