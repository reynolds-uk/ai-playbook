// Delete, automate or augment. Sorts the steps in one piece of work by asking why each one exists.
// Plain functions: no files, no network and no AI model. The same answers always give the same result.

/** What a step can be there for. The first one is real work. The rest have to earn their place. */
export const REASONS = {
  work: "It moves the work forward",
  systems: "Two systems don't talk to each other",
  incident: "Something went wrong once",
  report: "Somebody asked for a report or a copy",
  waiting: "It isn't work, it's waiting",
  unknown: "Nobody's sure",
};

const YES = { yes: "Yes", no: "No", unsure: "I don't know" };

// Each reason has its own awkward question.
export const QUESTIONS = {
  why: { ask: "Why is this step there?", options: REASONS },
  join: { ask: "Could the second system take it straight from the first?", options: { yes: "Yes", no: "No", unsure: "I'd have to ask" } },
  caught: { ask: "Has it caught anything in the last year?", options: YES },
  read: { ask: "Did the last one change what anybody did?", options: YES },
  missed: { ask: "If it stopped tomorrow, would anybody notice?", options: YES },
  required: { ask: "Does a law, a contract or a customer require it?", options: YES },
  checkable: { ask: "Can you tell it's right without doing it all again?", options: { yes: "Yes, quickly", no: "No, it takes judgement" } },
  teaches: { ask: "Is it how people learn the job?", options: { yes: "Yes", no: "Not really" } },
};

export const PILES = {
  delete: { name: "Delete", means: "Stop doing it." },
  shrink: { name: "Shrink the wait", means: "There's no work here to automate. Find out what it's waiting for." },
  automate: { name: "Automate", means: "Software does it. Start with it only watching, and compare." },
  augment: { name: "Augment", means: "Software drafts. A person decides." },
};

/** The next question for a step, or null when there's enough to place it. */
export function nextQuestion({ why, join, caught, read, missed, required, checkable, teaches } = {}) {
  if (!why) return "why";
  if (why === "waiting") return null;
  if (why === "systems") {
    if (!join) return "join";
    if (join !== "no") return null;
  }
  // A check that still catches things, a report people use and a step people would miss are real work after all.
  const test = { incident: ["caught", caught], report: ["read", read], unknown: ["missed", missed] }[why];
  if (test) {
    if (!test[1]) return test[0];
    if (test[1] !== "yes") return required ? null : "required";
  }
  if (!checkable) return "checkable";
  if (checkable === "yes" && !teaches) return "teaches";
  return null;
}

/** Which pile a step belongs in, why, and what to do about it. Null while there's still a question to ask. */
export function place(a = {}) {
  if (nextQuestion(a)) return null;
  const to = (pile, because, todo) => ({ pile, because, todo });
  if (a.why === "waiting") return to("shrink", "Nobody is working on it. It's sitting in a queue.", "Ask what it's waiting for, and who could let it go sooner.");
  if (a.why === "systems" && a.join !== "no") return to("delete", "It's only there because two systems don't talk.", a.join === "yes" ? "Join the two systems, and stop doing it by hand." : "Ask whoever looks after the systems whether the second can take it from the first.");
  if (a.required) {
    const idle = { incident: "It hasn't caught anything that you know of.", report: "Nobody can point to anything it changed.", unknown: "Nobody can say who'd miss it." }[a.why];
    if (a.required === "yes") return to("automate", `${idle} It's required, though.`, "Cut it down to what the rule really asks for, then let software do that much.");
    // A check that might still be catching something isn't stopped on a hunch.
    if (a.why === "incident" && a.caught === "unsure") return to("delete", "It was added after something went wrong, and nobody knows whether it still helps.", "Look back over the last year first. If it caught nothing and no law, contract or customer needs it, stop it.");
    if (a.why === "incident" && a.required === "no") return to("delete", "It hasn't caught anything in a year.", "Ask whoever it was added for. If they agree, stop it.");
    return to("delete", idle, a.required === "no" ? "Stop it for two weeks and see who asks." : "Check that no law, contract or customer needs it. Write down who told you. Then stop it.");
  }
  if (a.checkable === "no") return to("augment", "It takes judgement.", "Let software do the first draft. Keep a named person deciding.");
  if (a.teaches === "yes") return to("augment", "It's how people learn the job.", "Let software take the volume. Keep a share of it for the people who are learning.");
  return to("automate", "It's real work, it's routine, and you can check it.", "Collect thirty real cases with the right answers marked. Let the software do them alongside a person, and compare.");
}

/** Turns "key it in, match it, chase differences" or a list into steps. */
export function readSteps(text) {
  const parts = String(text ?? "").split(/\r?\n|[,;]|→|->|\bthen\b/i).map((s) => s.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, "").replace(/^and\s+/i, "").replace(/[.\s]+$/, "").trim()).filter(Boolean);
  return parts.slice(0, 20).map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}

const START = { delete: "Stop", shrink: "Shorten", automate: "Try software on", augment: "Get a first draft of" };
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The whole list, deleted first. `steps` is [{ name, answers, moved }], where `moved` is a pile somebody chose instead. */
export function report(work, steps) {
  const placed = steps.map((s, i) => ({ ...s, i, rule: place(s.answers), pile: s.moved ?? place(s.answers)?.pile ?? null }));
  const piles = Object.keys(PILES).map((id) => ({ id, ...PILES[id], steps: placed.filter((s) => s.pile === id) }));
  const n = Object.fromEntries(piles.map((p) => [p.id, p.steps.length]));
  const left = placed.filter((s) => !s.pile).length;
  const headline = n.delete ? `${n.delete === placed.length ? "All" : n.delete} of the ${count(placed.length, "step")} can go, before you buy anything.` : "Nothing was deleted.";
  const out = [];
  if (!n.delete && !left) out.push("That's rare. Go through it again with the people who do the work, and ask them which step they'd drop.");
  if (n.shrink) out.push(`${count(n.shrink, "step is", "steps are")} waiting. A faster tool won't touch that.`);
  if (n.automate + n.augment) out.push(`AI could ${[n.automate ? `do ${n.automate} of the rest` : "", n.augment ? `draft ${n.automate ? n.augment : `${n.augment} of the rest`}, with a person deciding` : ""].filter(Boolean).join(" and ")}.`);
  const first = piles.flatMap((p) => p.steps)[0];
  return { work, piles, counts: n, left, headline, notes: out, first: first ? { title: `${START[first.pile]} “${first.name}”`, todo: todoFor(first) } : null };
}
// When somebody moves a step, the rule's advice no longer fits, so it gets the pile's own.
export const todoFor = (s) => (s.moved && s.moved !== s.rule?.pile ? PILES[s.moved].means : s.rule?.todo ?? "");
export const becauseFor = (s) => (s.moved && s.moved !== s.rule?.pile ? "You moved it here." : s.rule?.because ?? "");

/** The result as plain text, to paste anywhere. */
export function asText(r) {
  const out = [r.work, "", r.headline, ...r.notes];
  for (const p of r.piles.filter((x) => x.steps.length)) out.push("", p.name.toUpperCase(), ...p.steps.map((s) => `- ${s.name}. ${becauseFor(s)} ${todoFor(s)}`));
  if (r.first) out.push("", `Do this first. ${r.first.title}. ${r.first.todo}`);
  return out.join("\n");
}

export const EXAMPLE = {
  work: "Paying a supplier",
  steps: "Open the email, key it into finance, match it to the order, chase differences, wait for approval, email a copy to the manager",
};
