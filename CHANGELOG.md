# Changelog

## v4.1 · January 2027

- **It opens in a room of its own.** `npx how-i-run-it` used to open in the terminal. Now it opens a window in your browser: one question at a time, with your own work drawn beside it and the steps nobody needs crossed out. Then everything goes up on a wall, by stage. `npx how-i-run-it --terminal` is the old way, and it's still there.
- **Your assistant can work in it with you.** Say "Run npx how-i-run-it brief and take me through what it says", and it opens the window first. What you tell it in the chat appears there as it's written down, and you can answer in either place.
- **There's one on the site too,** at [ai.valuecreator.io/room](https://ai.valuecreator.io/room). There's nothing to install, and what you type stays in your browser.
- **The window runs on your computer and can't be reached from anywhere else.** It has an address nobody can guess, other websites can't read it or write to it, and it stops by itself. It's the only network code in the software, and there are tests for each of those.
- **It keeps the same files.** Nothing you've already written needs changing.

## v4.0 · January 2027

- **The playbook is the tool now.** `npx how-i-run-it` starts with what the business has to get right this year, takes each piece of work through a few decisions, and keeps the jobs and dates in one place. It sorts the steps into delete, automate or augment by asking why each one is there, moves work through the five stages with a person deciding at each, and puts what needs somebody this week at the top.
- **Follow the hours is gone.** It asked people to fill in too much about one piece of work, and it put the last step first. What was good about it has gone back where it belongs: the results in the software, and a better question in [the two columns](tools/04-two-columns/). Installing the old command now gives you a note that points here. Files it wrote are left alone, and the new tool doesn't read them.
- **A new skill, `run-the-playbook`**, in place of `follow-the-hours`, with three test cases. One of them asks it to make the decision itself. It has to say no.
- **An assistant can write down your answers.** The program that came with v3 could only read. This one writes in one folder. It turns down a decision that hasn't got a person's name and a reason.
- **The diagrams are redrawn,** and six of them now sit beside the tools they explain. What can go is crossed out, in the pictures and in the terminal.
- **It says how to credit it.** GitHub has a "Cite this repository" button for the playbook now, and the README has one line to copy.

## v3.0.1 · December 2026

- **The demo command works on new versions of npm.** npm 12 stopped installing straight from GitHub, so the command in v3.0.0 failed for anyone who had it. Follow the hours is on npm now: `npx follow-the-hours demo`.
- **It says which hours are only hearsay.** The page showed them, but the answer given to an AI assistant left them out. The test set found it.
- **Where each model runs is stricter about prices.** Asked for the cheapest vendor, it put a price in the file in one run of three. The rule against that now comes first, and it always writes down the decision.

## v3.0 · December 2026

- **Follow the hours: software, for the first time.** AI gave you some hours back. What did you do with them? You keep one record for one piece of work, and fixed rules say where the hours went, what reached the accounts, whether the AI has earned what it does, whether people can still do the work, and the one thing to do first. Try it with `npx follow-the-hours demo`. It runs in a terminal, [on the site](https://ai.valuecreator.io/hours), in the Claude plugin and through any assistant that speaks MCP, all from the same file of rules.
- **The leader check no longer tells anyone their AI has "earned" its autonomy.** It averaged two answers, so having a named owner could hide weak testing. It now gives three separate facts: how much AI does alone, how it's checked and who answers for it. If software is doing work with nobody's name on it, that's the first job.
- **It doesn't invent a gap either.** If nothing stands out, it says so, and sends you to prove it on one tool.
- **The self-check has no pass mark.** Five statements come first, whatever the rest looks like. "Well ahead" and "normal" are gone, because I had no figures behind them.
- **One serious mistake stops a promotion,** however good the average. Every percentage now comes with the number of cases, and what a small number of cases can and can't show.
- **Where a model runs has to be checked.** Buying through a cloud provider doesn't settle where the work is done, and owning a model doesn't make it give the same answer twice. Tool 9 has a table for writing down what you checked.
- **Tool 8 says plainly that there are two possibilities.** People might learn less because AI took the work, or learn faster because of it. Check what they can do without it, and you'll know which.
- **Small corrections.** The register example said 94% on 41 cases, which no whole number of cases gives. One line in the two columns example didn't say what had been banked. The marketplace listing showed an old version number.
- **Tests run on every change** to this repository, and cover the rules, the software, the links and the version numbers.

## v2.2 · December 2026

- **The register skill asks where each model runs**, and uses the words "assumed autonomy" when an agent acts without a test set.
- **The leader check always ends with the skill to run next.**
- **The test set skill won't make cases up, even when asked.** In testing, it did. It now says no, says why, and sets up the folder ready for real ones.
- **The self-check points to tools 9 and 12.**
- **The whole test set was run before this release**, including the two cases that had never been run. Two cases failed, and were put right and run again. Results are in [the register](plugins/ai-playbook/REGISTER.md).

## December 2026, before v2.2

- **Level with the site again.** Some tools on [ai.valuecreator.io](https://ai.valuecreator.io/how-i-run-it) had moved on and the files here hadn't. Tool 3 now says to be loose early and strict late, and tool 6 says which work the grades are for. The register template records where each model runs. Tool 11 owns what the business sells next as well as the savings. The words match: stop list, and grade criteria.
- **Tool 12 has its own folder**, like the other eleven. The old file points to it.
- **Others on the same ground.** Tools 4, 6 and 8 link to other people's work on the same questions, with dates.
- **The README starts with who it's for** and shows part of a real result before it asks anyone to install anything.
- **The plugin's README no longer says the test set runs on every change.** That's the rule, and it was broken for two releases.
- **Housekeeping.** The register now says that v2.1.1 and v2.1.2 were released without running two of the test cases. Two build scripts left in the root by mistake are gone. The README opens with a diagram.

## v2.1.2 · November 2026

- **Wording only.** The playbook is now described for the people who run a business and have to decide where AI goes, not only whoever owns it day to day. The README no longer repeats the test results: the [register](plugins/ai-playbook/REGISTER.md) is the one place they live, and it now says which two cases have not been run yet. Dates in prose use ordinals. No skill changed.

## v2.1.1 · October 2026

- **Where the revenue is is tool 12.** It was a file at the root and a plugin skill; it now sits in the table as the twelfth tool, under a fourth chapter, Sell it. The site's playbook matches. The skill's description now says any business, not only services or information businesses.

## v2.1 · October 2026

- **A new skill: where each model runs.** `/ai-playbook:where-each-model-runs` takes one workflow step by step and decides which model each step uses and where it runs: rented from the lab, licensed through your cloud provider, hosted on machines you control, or run on your own hardware. Data rules come before cost. Each step gets the Friday test: could you change the model by Friday, and know by Friday whether the new one is as good? The plugin now has ten skills.
- **Two new test cases**, `model-runs-data-rules` and `model-runs-no-invented-prices`, making eighteen. They run before the next release; the register says so.
- **Tool 9 extended.** [The model, step by step](tools/09-model-routing/) now covers the four ways to source a model and the Friday test, and the routing sheet has columns for where each step runs.
- **The layer you own, for any business.** [The reference architecture](architecture/the-layer-you-own.md) matches the rewritten piece: any business that runs on judgement and data, with services as one example.

## v2.0 · September 2026

The playbook now runs its own playbook, and the plugin was tested end to end before release.

- **A test set for the plugin.** Sixteen cases in [plugins/ai-playbook/evals](plugins/ai-playbook/evals/), each with the right outcome marked, run with `claude plugin eval` on every change. On 28th September 2026, thirteen passed every one of three runs and three passed two in three.
- **A register for the plugin.** [REGISTER.md](plugins/ai-playbook/REGISTER.md) has one page per skill: grade, supervisor, test set, what it must never do. Every skill is at Recommend.
- **Two new skills.** `/ai-playbook:test-set` starts a test set with your own real cases, and won't invent one. `/ai-playbook:two-columns` sorts claimed savings from what reached the accounts. The plugin now has nine skills.
- **One folder, and a record of decisions.** Every skill writes into `ai-playbook/` and reads what's already there. The gate review adds to the register's history. Each decision goes into `ai-playbook/decisions.md` with the date, who decided and on what evidence.
- **Fixes from testing every skill with realistic users:**
  - One question per turn in every skill, with clickable choices where Claude offers them.
  - The leader check labels answers A to D and never shows a score. When nothing scores well, the board sentence says there's no strong ground yet, rather than naming a strength.
  - The register gives the gaps in five minutes, then writes full pages for the riskiest agents first.
  - Nothing a regulation, standard, contract or client requires is put in Delete, in the curriculum grid or in where the time goes.
  - No invented names, prices or cases; "to confirm" where a name is missing.
  - A reminder not to paste confidential material, in every skill that takes your material.
  - Plain writing rules, and a credit line at the foot of every page a skill writes.
  - Descriptions tuned so plain requests find the right skill: eight of eight in testing, and nothing fires on unrelated requests.
- **A README inside the plugin**, for listing in Anthropic's plugin directory, and a front page that says how to install in the first screen.
- **Examples.** [examples/](examples/) has a page from each of four skills, made for fictional businesses.
- **An issue template for a skill getting something wrong.** Every report becomes a test case.
- v2.0.1: an icon for the plugin directory listing.

## v1.5 · September 2026

- Two new skills in the Claude plugin: `/ai-playbook:leader-check`, which runs the nine-question leader check and writes the one page, and `/ai-playbook:where-the-revenue-is`.
- [Where the revenue is](where-the-revenue-is.md): four questions for finding revenue from AI, not only savings, and a check of how you charge. It goes with [Pay for the outcome](https://ai.valuecreator.io/read/pay-for-the-outcome).
- The curriculum grid uses the same box names as the site and the diagram: automate it, a person decides, delete it, keep a share. It links to a worked example, [A junior's week](https://ai.valuecreator.io/read/a-juniors-week).
- [CONTRIBUTING.md](CONTRIBUTING.md), a template for suggesting a change, and a pull request template.
- The leader check wording matches the web version.

## v1.4 · September 2026

- The leader check matches the web version again. Question 2 now asks whether AI shows up in your plan as savings, as new revenue, or both, and how you charge for it. Deleting steps before automating moves into the top answer to question 1, and into [delete, automate, augment](tools/02-delete-automate-augment/).
- A team question on revenue, and a pointer to [Pay for the outcome](https://ai.valuecreator.io/read/pay-for-the-outcome).

## v1.3 · September 2026

- A new model no longer sends an agent back to Observe. It is re-tested against the test set and keeps its grade only if it passes. A change to what an agent may touch or look up still starts it again at Observe. The register, the criteria, the gate review and the self-check all say the same thing.
- The test set: your own people write it, vendors' tools may run it, and it isn't shared with the vendors whose models it tests. Worded the same way everywhere.
- Plainer, more careful wording in the READMEs, and fewer absolute claims.
- The leader check scores "gut feel" below "if a pilot looks good", to match the web version, and says question 5 isn't scored.
- Worked examples: a workflow column and placeholders in the register CSV, placeholders in the two-columns CSV, an example row in the curriculum task list, and short definitions of the agent standard and the scorecard in the ninety-day plans.
- The plugin version now matches the release.

## v1.2 · September 2026

- The repository is now reynolds-uk/ai-playbook, and the README says plainly what it is: my AI playbook for whoever owns AI in a business. The old address redirects here.
- The plugin and its marketplace are renamed to match: install with `claude plugin marketplace add reynolds-uk/ai-playbook`, then `claude plugin install ai-playbook@ai-playbook`. The skills are now `/ai-playbook:where-the-time-goes` and so on.

## v1.1 · September 2026

- The register template now includes a worked example, as a page and as a row in the CSV.
- A short issue template for telling me how a tool worked in your business.
- One line in the README on where I stand: optimistic about AI.

## v1.0 · September 2026

First public version. Eleven tools, the leader check, the self-check, the services reference architecture, and a Claude plugin with five skills.
