// Turns a reading into a page: for a terminal, or as Markdown for a file. No rules in here, only layout.
import { DECISIONS, WENT, sentences } from "./rules.mjs";

const CREDIT = "Made with Follow the hours, by David Reynolds · ai.valuecreator.io";

const MARKS = { sold: ["■", "32"], cost: ["■", "36"], customers: ["■", "34"], learning: ["■", "35"], other: ["■", "33"] };
const SHORT = { sold: "customers paid for", cost: "spending that stopped", customers: "better for customers", learning: "people learning", other: "something else" };

const n = (x) => Math.round(x * 100) / 100;

/** One square an hour, up to 60 of them. Above that, a square stands for more, and the page says so. */
export function squares(h) {
  const size = h.back > 60 ? Math.ceil(h.back / 60) : 1;
  const groups = Object.entries(h.byKind)
    .filter(([, v]) => v.shown > 0)
    .map(([k, v]) => ({ kind: k, hours: v.shown, label: SHORT[k] }));
  if (h.said > 0) groups.push({ kind: "said", hours: h.said, label: "somebody said so" });
  if (h.unknown > 0) groups.push({ kind: "unknown", hours: h.unknown, label: "nobody can say" });
  return { size, groups: groups.map((g) => ({ ...g, count: Math.max(1, Math.round(g.hours / size)) })) };
}

function wrap(text, width, indent) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && (line + " " + word).length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.join(`\n${indent}`);
}

export function terminal(r, { colour = false, width = 84, brief = false } = {}) {
  const c = (code, s) => (colour ? `\u001b[${code}m${s}\u001b[0m` : s);
  const s = sentences(r);
  const out = [];
  const put = (t = "") => out.push(t ? `  ${t}` : "");
  const row = (label, text) => put(`${c("2", label.padEnd(9))}${wrap(text, width - 13, " ".repeat(11))}`);

  put(c("1", r.work) + (r.madeUp ? c("2", "  (made-up example)") : ""));
  put();
  put(wrap(s.headline, width - 4, "  "));
  if (r.hours.back > 0) {
    const q = squares(r.hours);
    put();
    put(q.groups.map((g) => (g.kind === "unknown" ? c("2", "□".repeat(g.count)) : g.kind === "said" ? c("33", "▒".repeat(g.count)) : c(MARKS[g.kind][1], MARKS[g.kind][0].repeat(g.count)))).join(" "));
    put(c("2", wrap(q.groups.map((g) => `${n(g.hours)} ${g.label}`).join(" · ") + (q.size > 1 ? ` · one square is ${q.size} hours` : ""), width - 4, "  ")));
  }
  put();
  row("Checking", s.checking);
  row("Money", s.money);
  row("Trust", [s.trust, s.sample].filter(Boolean).join(" "));
  row("People", s.people);
  put();
  put(c("1", "Do this first"));
  put(wrap(s.first, width - 4, "  "));
  const rest = r.findings.slice(1);
  if (rest.length && !brief) {
    put();
    put(c("1", "Then"));
    for (const f of rest) put(`· ${wrap(f.title + ".", width - 6, "    ")}`);
  }
  return out.join("\n");
}

const cell = (t) => String(t ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

export function markdown(r, record) {
  const s = sentences(r);
  const out = [`# ${r.work}`, ""];
  if (r.madeUp) out.push("*A made-up example.*", "");
  out.push(`**${s.headline}**`, "");
  if (r.hours.back > 0) {
    out.push("| Where the hours went | Hours |", "| --- | ---: |");
    for (const g of squares(r.hours).groups) out.push(`| ${g.kind === "said" ? "Somebody said so, and nobody has measured it" : g.kind === "unknown" ? "Nobody can say" : WENT[g.kind]} | ${n(g.hours)} |`);
    out.push("");
  }
  out.push(`- **Checking.** ${s.checking}`, `- **Money.** ${s.money}`, `- **Trust.** ${[s.trust, s.sample].filter(Boolean).join(" ")}`, `- **People.** ${s.people}`, "", "## Do this first", "", s.first, "");
  if (r.first) out.push(`How: ${r.first.more}`, "");
  if (r.findings.length > 1) {
    out.push("## Then", "");
    for (const f of r.findings.slice(1)) out.push(`- **${f.title}.** ${f.next}`);
    out.push("");
  }
  out.push("## What the AI has shown", "", "| | |", "| --- | --- |");
  for (const k of r.trust.checks) out.push(`| ${k.ok ? "Yes" : "**No**"} | ${cell(k.text)} |`);
  out.push("");
  if (record?.reviews?.length) {
    out.push("## What was decided", "", "| When | Decision | Who | Why |", "| --- | --- | --- | --- |");
    for (const v of record.reviews) out.push(`| ${v.on} | ${DECISIONS[v.decision]} | ${cell(v.by)} | ${cell(v.why)} |`);
    out.push("");
  }
  if (record?.nextReview) out.push(`Next review: ${record.nextReview}`, "");
  out.push("Hours, income and savings are never added together. This page says what's missing. A person decides.", "", CREDIT, "");
  return out.join("\n");
}
