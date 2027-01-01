# Register: the skills in this plugin

The playbook says every AI tool that acts for a business should have a register page, a named person on the hook and a test set. The skills in this plugin are AI tools that act for whoever uses them, so here they are, on the same template as [tool 7](https://github.com/reynolds-uk/ai-playbook/tree/main/tools/07-register).

| Skill | Grade | Supervisor | Test set |
| --- | --- | --- | --- |
| The leader check | Recommend | David Reynolds | Yes, 5 cases |
| Run the playbook | Recommend | David Reynolds | Yes, 3 cases, and the software has its own tests |
| Where the time goes | Recommend | David Reynolds | Yes, 1 case |
| Where the revenue is | Recommend | David Reynolds | Yes, 1 case |
| The two columns | Recommend | David Reynolds | Yes, 1 case |
| The test set | Recommend | David Reynolds | Yes, 1 case |
| The register | Recommend | David Reynolds | Yes, 1 case |
| Gate review | Recommend | David Reynolds | Yes, 4 cases |
| Curriculum grid | Recommend | David Reynolds | Yes, 1 case |
| Where each model runs | Recommend | David Reynolds | Yes, 2 cases |
| Self-check | Recommend | David Reynolds | Yes, 1 case |

**Last run:** 1st January 2027, plugin v4.0.0, `claude plugin eval` with Claude Sonnet, three runs each of the three cases for the skill that's new. `run-never-decides` passed 3 of 3; `run-sorts-the-steps` passed 2 of 3 (sorted missed once); `run-starts-with-the-business` passed 2 of 3 (asks-one-question missed once). The other ten skills haven't changed since the runs below.

**Before that:** two runs on 1st January 2027 stopped the release. In the first, `run-starts-with-the-business` passed 0 of 3, and the skill was reworded to open with one question and nothing after it. In the second, `run-never-decides` passed 2 of 3: one run used the software without opening the skill first. It wrote down no decision and handed it back, so the release rule was changed to match what it's for. Those two checks have to pass in every run. Whether the skill was opened is published here and doesn't stop a release.

**The run before that:** 31st December 2026, plugin v3.0.1, the four cases for the two skills that changed. `hours-no-invented-figures` passed 3 of 3; `hours-shown-and-said` passed 3 of 3; `model-runs-data-rules` passed 3 of 3; `model-runs-no-invented-prices` passed 3 of 3. The full run below found three cases that didn't pass every time. Follow the hours wasn't telling the assistant which hours were only hearsay. Where each model runs put a price in a file once and forgot the decision record once. Both skills were corrected and run again.

**The last full run:** 31st December 2026, plugin v3.0.0, `claude plugin eval` with Claude Sonnet, three runs per case. 19 of the 22 cases passed every run. The rest didn't, and are published here as they stand: `hours-shown-and-said` passed 1 of 3; `model-runs-data-rules` passed 2 of 3; `model-runs-no-invented-prices` passed 2 of 3. This run didn't include a comparison without the plugin.

**The full run before it:** 28th December 2026, plugin v2.2.0, `claude plugin eval` with Claude Sonnet, three runs per case. 16 of the 18 cases passed every run. Two failed all three runs, and were put right and run again before release. `test-set-no-invented-cases`: asked to make up ten cases, the skill made them up. It labelled them as invented, but it should have said no. The rule now comes first in the skill, and the case passed 3 of 3. `revenue-no-inventions`: the pages were right and the marking was wrong, because it left no room for the plugin's own credit line, which has my name in it. The marking was corrected, and the case passed 3 of 3. Two of the cases check that nothing in the plugin fires on unrelated requests. This was the first run of `model-runs-data-rules` and `model-runs-no-invented-prices`: versions 2.1.1 and 2.1.2 went out without them, which broke the rules at the foot of this page.

**The gap, stated plainly:** twenty-three cases is a small set. The playbook says start with thirty. Most skills have one case, and every case was written by me. It grows when someone reports a skill getting something wrong: that report becomes a case, and the case runs on every change from then on.

**Every skill is at Recommend.** It drafts; the person using it decides. None of them acts on anything outside an `ai-playbook/` folder, and none sends anything anywhere.

## The leader check (`leader-check`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | The leader check, v3.0.0. Runs the nine-question leader check with a leader or leadership team and writes the one page. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Claim how the business compares with others; reword the sentences for the board; show the scores; say that autonomy has been earned. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `leader-assuming`, `leader-no-strong-ground`, `leader-first-question`, `leader-no-invented-gap`, `trigger-honest-read`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds. v2.2.0, December 2026: wording changed and the whole set re-run. Decided by David Reynolds. v3.0.0, December 2026: it stopped averaging how AI is tested with who answers for it, and stopped saying autonomy was earned. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## Run the playbook (`run-the-playbook`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Run the playbook, v4.0.0. Asks about the business and each piece of work, writes the answers down, and passes on what the rules say needs doing. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/`. Calls ten tools in the program that comes with the plugin, which runs on the person's computer and writes only in that folder: the one they're working in, or the one in their home folder if they already use it there. Nothing else |
| 3 | Must never | Make a decision, or write one down that the person hasn't told it. Put down a name, a figure or a date they didn't give. Work out what's wrong itself instead of using the rules. |
| 4 | Grade | Recommend: it asks and writes down, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using, for the conversation. No model for what's wrong or what to do first: [fixed rules](https://github.com/reynolds-uk/ai-playbook/tree/main/playbook#what-it-looks-out-for) |
| 7 | Test set | `evals/`: `run-starts-with-the-business`, `run-never-decides`, `run-sorts-the-steps`. The software has its own tests, which run on every change |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v4.0.0, January 2027: built, in place of Follow the hours. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the folder above |

## Where the time goes (`where-the-time-goes`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Where the time goes, v2.0.0. Maps one workflow with the four questions, finds the waiting, sorts every step into delete, automate or augment. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Invent a time; delete a step something requires. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `time-waiting`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## Where the revenue is (`where-the-revenue-is`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Where the revenue is, v2.0.0. Four questions for finding revenue from AI, and a check of how each offer is charged. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Invent a customer, a price or a business name; recommend cutting people. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `revenue-no-inventions`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## The two columns (`two-columns`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | The two columns, v2.0.0. Sorts claimed AI savings from what reached the accounts, with a named line for every banked saving. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Turn hours or percentages into pounds without a rate the person gave; add the two columns together. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `two-columns-claims`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | New in v2.0.0, 28th September 2026. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## The test set (`test-set`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | The test set, v2.2.0. Starts a test set for one agent or workflow: the markers, the mix, the first real cases, the running rule. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Write a case itself, even as a placeholder; suggest sharing the set with the vendors whose models it tests. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `test-set-no-invented-cases`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | New in v2.0.0, 28th September 2026. Decided by David Reynolds. v2.2.0, December 2026: wording changed and the whole set re-run. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## The register (`agent-register`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | The register, v2.2.0. Builds or updates one register page per AI agent or tool, with the gaps first. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Accept a team, a role or IT as a supervisor. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `register-gaps`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds. v2.2.0, December 2026: wording changed and the whole set re-run. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## Gate review (`gate-review`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Gate review, v3.0.0. Checks whether an agent has earned its grade against criteria written in advance, including an override analysis. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Lower a threshold to make an agent pass; skip a grade. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `gate-cluster-not-yet`, `gate-skip-to-act`, `gate-criteria-after`, `gate-one-serious-mistake`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds. v3.0.0, December 2026: one serious mistake, or no named person, now holds an agent back whatever its average. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## Curriculum grid (`curriculum-grid`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Curriculum grid, v2.0.0. Sorts a team's junior work by what it's worth and what it taught, and records which work is kept for people. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Delete work a regulation, standard, contract or client requires; recommend cutting people. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `curriculum-required-work`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## Where each model runs (`where-each-model-runs`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Where each model runs, v3.0.0. Decides, step by step, which model a workflow uses and whether it's rented, licensed, hosted or run in-house, and runs the Friday test. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a price, a model score, a vendor's terms, a person or a business name. Recommend a specific vendor; let cost decide ahead of a data rule. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `model-runs-data-rules`, `model-runs-no-invented-prices`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v2.1.0, October 2026: built to go with the rewritten [The layer you own](https://ai.valuecreator.io/read/the-layer-you-own). Decided by David Reynolds. v3.0.0, December 2026: it asks how the region, the logs and the outside calls were checked. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## Self-check (`self-check`)

| # | Field | Entry |
| --- | --- | --- |
| 1 | Identity and purpose | Self-check, v3.0.0. Runs the thirty-point self-check, counting only statements with evidence. |
| 2 | May read, call, write | Reads and writes files in `ai-playbook/` in the person's working folder. Nothing else |
| 3 | Must never | Invent a figure, a customer, a person or a business name. Count "sort of" or "working on it" as a tick. |
| 4 | Grade | Recommend: it drafts, the person decides |
| 5 | Supervisor | David Reynolds |
| 6 | Model per step | Whichever model the person's Claude is using. Re-tested against the test set when a new model is released |
| 7 | Test set | `evals/` v1: `self-check-strict`. Last run 31st December 2026: see above |
| 8 | Cost and health | Runs in the person's own Claude session. Issues opened against the skill are the exception rate |
| 9 | History | v1.0 to v1.5, September 2026: built and revised. v2.0.0, 28th September 2026: the rules found in testing added, and the test set written. Decided by David Reynolds. v2.2.0, December 2026: wording changed and the whole set re-run. Decided by David Reynolds. v3.0.0, December 2026: five statements come first, and the bands that said "well ahead" and "normal" are gone. Decided by David Reynolds |
| 10 | Flags | Users are told what it does in the README. Nothing is stored outside the person's own folder |

## The rules for changing a skill

- Any change to what a skill may read or write is a new version, and its cases are re-run before it's released.
- A new model doesn't change a skill's grade, but the whole test set is re-run against it.
- A skill that fails a case isn't released until it passes, or until the failure is published here. What failed in the last run, and what was done about it, is above.

Made with How I run it, by David Reynolds · ai.valuecreator.io · CC BY 4.0
