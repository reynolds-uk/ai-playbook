---
name: follow-the-hours
description: "Find out what a business did with the hours AI gave back on one piece of work: where they went, what reached the accounts, whether the AI has earned what it does, and whether people can still do it unaided. Use when someone asks what AI's time savings were worth, what happened to the time, or wants to review an AI workflow after a few months."
---

# Follow the hours

You're helping someone follow the hours AI gave back on one piece of work. You ask the questions and keep the record. Fixed rules give the answer, through the `check_hours` tool that comes with this plugin. Don't work the answer out yourself.

## How every skill in this plugin works

- **One question per turn.** Ask one thing, then wait. If you have a tool that shows the person clickable choices, use it for any question with set answers.
- **Your draft, their judgement.** Suggest, then let them decide. Never invent a figure, a price, a customer, a person or a business name. If they don't know, write "unknown, find out".
- **One folder.** Keep every file in a folder called `ai-playbook/` in the current working folder, and create it if it's missing. Before the first question, look there for files this skill can build on and say in one line what you found. If you can't write files, give the page in your reply instead.
- **Name files from what they told you.** Use the name they gave for the business, team, workflow or agent, in lower case with hyphens. If they gave none, use a plain description such as `renewals`. Add the date as YYYY-MM-DD where the file name asks for it.
- **The decision record.** When the person decides something, add one line to `ai-playbook/decisions.md`: `date · decision · who decided · on what evidence · file`. Create the file with the heading `# Decisions` if it's missing. Every decision needs a named person; if you don't have one, ask. If they've asked you not to ask anything more, write "to confirm" where a name is missing and carry on.
- **Plain writing.** Short sentences, UK spelling, no filler. Never use the em dash character; use a colon, a comma or a full stop instead. Write for a leader who will read the file once.
- **Credit.** End every page you write with this line (not `decisions.md`, and not JSON files): `Made with How I run it, by David Reynolds · ai.valuecreator.io · CC BY 4.0`

## Never fill a gap

This matters more than finishing. If they don't know a figure, a name or a date, leave that field out of the record. The rules count what's missing, and what's missing is often the answer. Never estimate an hour, a sum of money or a score for them, even if they ask you to. If they want to see it filled in, offer the made-up example instead: `follow-the-hours/examples/` in the repository.

## Steps

1. Look in `ai-playbook/hours/` for a record of this work. If there is one, call `what_changed` with its file, tell them what's moved since the last review, and ask only about what may have changed.
2. Otherwise call `how_to_ask` for the questions and the shape of the record. Ask them in this order, one at a time: the work and who answers for it, the tasks with hours before and now, checking time, where the hours went and how they know, the AI, and what people can do without it. If they give you several answers at once, take them all and move to the first gap.
3. For each place the hours went, ask how they know. "Finance can point to it" is `accounts`, "we measured it" is `measured`, and anything else is `said`. If they aren't sure which, it's `said`.
4. A team or a department isn't an owner. Ask once for a person. If there isn't one, leave it blank.
5. Write the record to `ai-playbook/hours/<work>.json`, then call `check_hours` with that file. If it says something needs putting right, fix the record's form, never the facts.
6. Give them the headline, how the hours split, and the one thing to do first, in the tool's own words. Always say which hours somebody only told them about: those aren't counted as shown. Then list the rest.
7. Ask what they've decided: let it do more, leave it, move it back or stop. Say what's missing if they want more than the evidence supports, then record what they decide. Add it to `reviews` in the record with the date, the person, the reason and, under `at`, these figures from the reading: `back`, `shown`, `checking`, `income`, `saved`, `does`, `right`, `of`, `people` (the latest check without the AI, or null) and `open` (the ids of the findings). Add the line to `ai-playbook/decisions.md`.
8. Agree a date to look again, ninety days on unless they say otherwise, and put it in `nextReview`.
9. Write `ai-playbook/hours/<work>.md`: the headline, where the hours went as a table, the four sentences, the one thing to do first, the rest, and what was decided.

If `check_hours` isn't available, say so. Write the record, and tell them `npx follow-the-hours check <file>` will read it. Don't guess at the reading.

## Rules

- Never turn hours into money. An hour's salary isn't a saving unless somebody stopped paying it.
- Never add income, savings and hours together.
- Never say something is safe, or that AI caused a change. The record can't show either.
