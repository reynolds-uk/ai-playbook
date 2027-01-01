# How I run it: an AI playbook

**Decide where AI goes in your business, what to stop, and who does what next.**

This is the playbook I use, and a tool that runs it with you. It starts with what your business has to get right this year. Then it takes each piece of work through a few decisions, and keeps the jobs and dates in one place. By David Reynolds. The thinking behind it is at [ai.valuecreator.io](https://ai.valuecreator.io).

![The room: the steps in paying a supplier, each drawn as a bar. It asks why each one is there, and a pen crosses out the two that nobody needs. The piece of work then goes up on a wall, by stage.](images/room.gif)

```bash
npx how-i-run-it
```

It opens in your browser. It needs [Node](https://nodejs.org) 20 or later, there's no account and nothing to set up, and what you type stays in files on your computer. Or [use it on the site](https://ai.valuecreator.io/room) with nothing to install, and what you type stays in your browser.

Pick **Look round a made-up one** first. It's a company over a year, and it takes a minute. If you'd rather stay in the terminal, add `--terminal`.

## How it works

1. **Say what you want.** What the business has to get right this year, what you want AI for, and what it should never do without a person.
2. **Add a piece of work.** What it's for, who answers for it, and what would make you stop. List the steps as they're done today, and it asks why each one is there. Some of them won't have a reason. Delete those before you buy anything.
3. **Decide, one stage at a time.** Ideation, design, execution, acceleration, scaling. Each stage has one question. A person decides to go on, stay or stop, and it keeps the reason.
4. **Open it on a Monday.** The decisions and jobs that need somebody this week are at the top, with names and dates.
5. **Once a quarter, print the page for the board.** What you wanted, what you're doing, what it has brought in and what you stopped.

An idea takes two or three minutes to add. You're not asked about tests until you're building, or about results until there should be some. [Everything it asks and everything it checks](playbook/).

## With your AI assistant

Say this to any assistant that can use a terminal:

> Run npx how-i-run-it brief and take me through what it says.

It opens the room beside your chat, asks you the questions one at a time and writes down your answers. You can watch them go in, or answer there yourself. It can't decide for you: a decision needs a person's name and a reason.

In Claude Code there's a plugin, with ten more exercises from the playbook:

```
claude plugin marketplace add reynolds-uk/ai-playbook
claude plugin install ai-playbook@ai-playbook
```

Then ask in your own words: "what needs deciding this week?", "how is our AI going?", "who's accountable for the AI acting for us?". [What the plugin does](plugins/ai-playbook/README.md).

## If you only have five minutes

**You lead a business.** Try [the leader check](leader-check.md): nine plain questions and nothing to look up. There's a web version at [ai.valuecreator.io/where-you-are](https://ai.valuecreator.io/where-you-are).

**You're the one building it.** Try [the self-check](self-check.md): thirty statements you can only tick if you can show the evidence.

Each exercise ends in a page you can take into a meeting. [Four examples](examples/).

## The twelve tools

The software asks the short version of these. When one piece of work needs the long version, this is where it is: plain markdown you can use on paper, paste into any assistant, or change. The last column is the Claude plugin skill that runs it with you.

| | Tool | What it's for | Files | In Claude |
| --- | --- | --- | --- | --- |
| **Aim it** | | | | |
| 1 | [The four questions](tools/01-four-questions/) | Find where the time really goes before choosing where to point AI | `canvas.md` | `where-the-time-goes` |
| 2 | [Delete, automate, augment](tools/02-delete-automate-augment/) | Sort every step before building anything | `sort.md` | `where-the-time-goes`, `run-the-playbook` |
| 3 | [Stages and gates](tools/03-stages-and-gates/) | One workflow at a time, with a go or stop decision at each stage | `gate-sheet.md` | `run-the-playbook` |
| **Prove it** | | | | |
| 4 | [The two columns](tools/04-two-columns/) | Keep what AI is said to save apart from what reaches the accounts | `claimed-banked.csv` | `two-columns` |
| 5 | [The test set](tools/05-test-set/) | Your own cases, with the right answers marked | `method.md`, `case-template.md` | `test-set` |
| 6 | [The grades and the gates](tools/06-grades-and-gates/) | Let software earn autonomy against a written standard | `criteria.md`, `override-analysis.md` | `gate-review` |
| 7 | [The register](tools/07-register/) | One page per agent, and a named person on the hook | `register-template.md`, `.csv` | `agent-register` |
| **Keep it** | | | | |
| 8 | [The curriculum exercise](tools/08-curriculum/) | Keep the work that teaches | `grid.md`, `tasks.csv` | `curriculum-grid` |
| 9 | [The model, step by step](tools/09-model-routing/) | Which model each step uses, and where it runs | `per-step.md` | `where-each-model-runs` |
| 10 | [The first ninety days](tools/10-first-ninety-days/) | Start on a Monday | `plan-small.md`, `plan-large.md` | |
| 11 | [Who owns it](tools/11-who-owns-it/) | What the role owns and what it's measured on | `role-brief.md` | |
| **Sell it** | | | | |
| 12 | [Where the revenue is](tools/12-where-the-revenue-is/) | Four questions for finding revenue, not only savings, and a check of how you charge | `README.md` | `where-the-revenue-is` |

Also: [the leader check](leader-check.md) (`leader-check`), [the self-check](self-check.md) (`self-check`), and [the layer you own](architecture/the-layer-you-own.md), a reference architecture for putting AI into any business that runs on judgement and data. For a worked example of the curriculum exercise, see [A junior's week](https://ai.valuecreator.io/read/a-juniors-week).

![The curriculum grid. Junior work sorted by what it was worth and what it taught: automate it, a person decides, delete it, or keep a share.](images/curriculum-grid.png)

*Tool 8, the curriculum grid. Free to use with a credit.*

## What's mine and what isn't

Little of this is new on its own. Grades for agents are common now, stage gates have been around for decades, and several people are asking what happens to junior work. Tools 4, 6 and 8 link to others on the same ground, with dates. What I'd claim is how the tools fit together, and that they come from running it.

## It runs on its own rules

The playbook says every AI tool needs a test set, a page on the register and a named person on the hook. The plugin is an AI tool, so it has all three: [its test cases](plugins/ai-playbook/evals/), [its register](plugins/ai-playbook/REGISTER.md), which says what passed last time and what didn't, and me.

The software has no AI in it. Its rules have [their own tests](playbook/test/), which run on every change.

## Sized for you

Every tool works for a team of five or a group of five thousand. Where the advice differs, the file says so, under **Small team** and **Large business**. If you're under about fifty people, one person can own all of this alongside the day job.

## Using the files with any assistant

The templates are plain markdown. Paste one in with your own material (a process description, a task list, a spreadsheet of past cases) and ask the assistant to fill it in with you. Two cautions. Don't paste anything confidential into a tool your business doesn't control. And the assistant can draft the grid or the register, but the judgements in them (what a task taught, what good looks like, who's accountable) have to be yours.

## Helping with it

If a tool or a skill didn't work for you, [tell me how it went](https://github.com/reynolds-uk/ai-playbook/issues/new?template=i-used-a-tool.md), or report [a skill getting something wrong](https://github.com/reynolds-uk/ai-playbook/issues/new?template=skill-got-it-wrong.md): each report becomes a test case. If you're technical and want to change something, [CONTRIBUTING.md](CONTRIBUTING.md) says how. Or find me on [LinkedIn](https://www.linkedin.com/in/davidreynolds/).

Not sure where to start? [These are small, and would help](https://github.com/reynolds-uk/ai-playbook/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). To hear when a new version is out, press **Watch** at the top of this page on GitHub, then **Custom**, then **Releases**.

## Using it and crediting it

The playbook is [CC BY 4.0](LICENSE). Use it, change it and share it, including commercially, as long as you credit me and link back:

> David Reynolds, *How I run it*, https://ai.valuecreator.io/how-i-run-it

For a paper or a report, press **Cite this repository** at the top of this page on GitHub and it gives you the reference. Every page the plugin writes already ends with the credit, so leave that line in.

The software in [`playbook`](playbook/) is [Apache 2.0](playbook/LICENSE), which suits code better. If you build on it, keep the [NOTICE](playbook/NOTICE) file.

The two have their own version numbers. Releases on this page are the playbook and its Claude plugin. The number on [npm](https://www.npmjs.com/package/how-i-run-it) is the software's.

Found a security problem? Please [tell me in private](SECURITY.md).

If you use it on something real, I'd like to hear how it went.
