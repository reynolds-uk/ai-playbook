// Pages to send or keep: one for the board, one for a single piece of work, and every date for a diary.
import { AIMS, GRADES, PROOF, STAGES, STOPPED, daysOn, decisionWords, longDate, openJobs, plural, readAll, stageName, stepToAsk } from "./core.mjs";
import { PILES, becauseFor, report, todoFor } from "./sort.mjs";

const CREDIT = "Made with How I run it, by David Reynolds, ai.valuecreator.io";
const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function decisionsSince(items, from) {
  return items.flatMap(({ id, work }) => (work.decisions ?? []).filter((d) => d.on >= from).map((d) => ({ id, name: work.name, ...d }))).sort((a, b) => (a.on < b.on ? 1 : -1));
}

/** One page to print or send. It needs nothing from the internet. */
export function boardPage(items, strategy, today) {
  const all = readAll(items, strategy, today);
  const decided = decisionsSince(items, daysOn(today, -91));
  const cash = (n) => `${all.currency}${n.toLocaleString("en-GB")}`;
  const waiting = all.week.filter((x) => x.kind !== "job");
  const rows = all.board.flatMap((c) => c.work.map((x) => {
    const last = x.work.decisions?.at(-1);
    return c.id === STOPPED
      ? `<li><del>${esc(x.name)}</del><em>${last ? `${esc(last.by)}: ${esc(low(last.why))}` : "Stopped"}</em></li>`
      : `<li><b>${esc(x.name)}</b><span>${[c.name, x.aim ? low(AIMS[x.aim]) : ""].filter(Boolean).map(esc).join(", ")}</span>${x.owner ? `<span>${esc(x.owner)}</span>` : "<em>Nobody answers for it</em>"}</li>`;
  })).join("");
  const open = all.work.filter((x) => x.stage !== STOPPED).length;
  const madeUp = strategy.madeUp === true;
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(strategy.name || "What we're doing with AI")}, ${longDate(today, true)}</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#fff;color:#0E1116;font:16px/1.55 "IBM Plex Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
main{max-width:860px;margin:0 auto;padding:56px 28px}h1{font-size:34px;line-height:1.15;font-weight:600;margin:0 0 16px;letter-spacing:-.02em;text-wrap:balance}h2{font-size:20px;line-height:1.3;font-weight:600;margin:44px 0 0;padding-bottom:8px;border-bottom:2px solid #0E1116}h2+p,ul+p{margin-top:12px}p{margin:0 0 8px;max-width:66ch}.quiet,span,footer{color:#5B6068}b{font-weight:500}
ul{list-style:none;margin:0;padding:0}li{padding:10px 0;border-bottom:1px solid #D9D9D3}em{font-style:normal;color:#B8471B}.all li{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.4fr) minmax(0,1fr);gap:2px 24px}.all del+em{grid-column:2/-1}del{color:#5B6068;text-decoration:line-through #B8471B 2px}@media(max-width:640px){.all li{grid-template-columns:1fr}.all del+em{grid-column:1}}
table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:400;color:#5B6068}th,td{font-size:15px;padding:9px 20px 9px 0;border-bottom:1px solid #D9D9D3;vertical-align:top}td:first-child{white-space:nowrap}@media(max-width:640px){table{display:block;overflow-x:auto}}
footer{margin-top:44px;font-size:14px}@media print{body{font-size:9.5pt;line-height:1.45}h1{font-size:20pt}h2{font-size:12pt;margin-top:18px;padding-bottom:4px}li{padding:5px 0}th,td{font-size:9pt;padding:4px 14px 4px 0}footer{font-size:8pt;margin-top:18px}main{padding:0;max-width:none}li,tr{break-inside:avoid}h2{break-after:avoid}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head><body><main>
<p class="quiet">${esc(strategy.name ? `${strategy.name}, ` : "")}${longDate(today, true)}${madeUp ? ". A made-up company." : ""}</p>
<h1>${strategy.goal ? esc(strategy.goal) : "What we're doing with AI"}</h1>
${all.want.length ? `<p>We want AI to help us ${esc(all.want.map((w) => low(AIMS[w])).join(", then "))}.${strategy.never ? ` It should never do this without a person: ${esc(low(strategy.never))}.` : ""}</p>` : ""}
<h2>What needs a decision</h2>
${waiting.length ? `<ul>${waiting.map((x) => `<li><b>${esc(x.name)}.</b> <em>${esc(x.title)}.</em> ${esc(x.next)}${x.who ? ` <span>${esc(x.who)}</span>` : ""}</li>`).join("")}</ul>` : "<p>Nothing this week.</p>"}
<h2>Where everything is</h2>
<ul class="all">${rows || "<li>Nothing yet</li>"}</ul>
${all.notes.length ? `<h2>Worth asking</h2><ul>${all.notes.map((x) => `<li>${esc(x.title)}. ${esc(x.next)}</li>`).join("")}</ul>` : ""}
<h2>What it has brought in</h2>
<p>${all.banked ? `${cash(all.banked)} a quarter is in the accounts, and finance has confirmed it.` : "Nothing is confirmed in the accounts yet."}${all.claimed ? ` Another ${cash(all.claimed)} is claimed.` : ""}</p>
${all.results.length ? `<ul>${all.results.map((r) => `<li><b>${esc(r.name)}.</b> ${esc(r.what)}${r.money ? `, ${cash(r.money)} a quarter` : ""}. <span>${PROOF[r.proof]}${r.confirmedBy ? `, says ${esc(r.confirmedBy)}` : ""}.</span></li>`).join("")}</ul>` : ""}
${all.steps.gone ? `<p>${all.steps.gone} of the ${all.steps.of} steps looked at could be deleted, with no software.</p>` : ""}
<h2>What was decided in the last three months</h2>
${decided.length ? `<table><tr><th>When</th><th>Work</th><th>Decision</th><th>Who, and why</th></tr>${decided.map((d) => `<tr><td>${longDate(d.on)}</td><td>${esc(d.name)}</td><td>${esc(decisionWords(d))}</td><td>${esc(d.by)}. ${esc(d.why)}${d.missing?.length ? ` <span>Missing at the time: ${esc(d.missing.join("; "))}.</span>` : ""}</td></tr>`).join("")}</table>` : "<p>Nothing was written down.</p>"}
<footer>${plural(open, "piece of work", "pieces of work")} going, ${all.work.length - open} stopped. ${CREDIT}</footer>
</main></body></html>
`;
}

/** One piece of work, in Markdown. */
export function workPage(w, today) {
  const line = (k, v) => `- **${k}.** ${v}`;
  const out = [`# ${w.name}`, "", `${stageName(w.stage)}, ${longDate(today, true)}`, ""];
  out.push(line("For", w.aim ? AIMS[w.aim] : "Nobody has said"), line("Answers for it", w.owner ?? "Nobody yet"), line("We'd stop if", w.stopIf ?? "Nobody has said"));
  if (w.decideBy) out.push(line("Next decision", longDate(w.decideBy, true)));
  if (w.ai?.does && w.ai.does !== "none") out.push(line("The AI", `${GRADES[w.ai.does]}.${w.ai.test ? ` It got ${w.ai.test.right} of ${w.ai.test.of} right in the last test, with ${plural(w.ai.test.serious, "serious mistake")}.` : ""}`));
  if (w.steps?.length && !stepToAsk(w)) {
    const r = report(w.name, w.steps);
    out.push("", "## The steps", "", r.headline, "");
    for (const p of r.piles.filter((x) => x.steps.length)) out.push(`**${PILES[p.id].name}**`, "", ...p.steps.map((s) => `- ${s.name}. ${becauseFor(s)} ${todoFor(s)}`), "");
  }
  if (w.results?.length) out.push("", "## What it has changed", "", ...w.results.map((r) => `- ${r.what}${r.money ? `, £${r.money.toLocaleString("en-GB")} a quarter` : ""}. ${PROOF[r.proof]}${r.confirmedBy ? `, says ${r.confirmedBy}` : ""}.`));
  const jobs = openJobs(w);
  if (jobs.length) out.push("", "## To do", "", ...jobs.map((j) => `- [ ] ${j.what}. ${j.who}, by ${longDate(j.by)}`));
  if (w.decisions?.length) out.push("", "## What was decided", "", ...[...w.decisions].reverse().map((d) => `- ${longDate(d.on, true)}. ${decisionWords(d)}. ${d.by}: ${d.why}`));
  return `${out.join("\n")}\n\n${CREDIT}\n`;
}

/** Every date somebody promised, as a calendar file any diary can open. */
export function calendar(items, today) {
  const t = (x) => String(x).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const day = (d) => d.replaceAll("-", "");
  const event = (uid, on, title, note) => ["BEGIN:VEVENT", `UID:${uid}@how-i-run-it`, `DTSTAMP:${day(today)}T000000Z`, `DTSTART;VALUE=DATE:${day(on)}`, `DTEND;VALUE=DATE:${day(daysOn(on, 1))}`, `SUMMARY:${t(title)}`, `DESCRIPTION:${t(note)}`, "TRANSP:TRANSPARENT", "END:VEVENT"];
  const events = items.flatMap(({ id, work }) => {
    if (work.stage === STOPPED) return [];
    return [
      ...(work.decideBy ? [event(`${id}-decide`, work.decideBy, `Decide: ${work.name}`, `${STAGES.find((s) => s.id === work.stage)?.show ?? ""}${work.stopIf ? ` You said you'd stop if ${low(work.stopIf)}.` : ""}`)] : []),
      ...openJobs(work).map((j) => event(`${id}-job-${j.id}`, j.by, `${j.who}: ${j.what}`, work.name)),
    ];
  });
  return `${["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//How I run it//EN", "CALSCALE:GREGORIAN", ...events.flat(), "END:VCALENDAR"].map((l) => l.match(/.{1,60}/gu).join("\r\n ")).join("\r\n")}\r\n`;
}
