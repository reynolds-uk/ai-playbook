# How I run it: the software

```bash
npx how-i-run-it
```

It opens in a terminal and keeps three things: what your business wants from AI, where each piece of work has got to, and what needs somebody this week. It needs [Node](https://nodejs.org) 20 or later. There's no account, no AI in it and nothing to install first.

Look at **See it running** before you start. It's a made-up company over a year, and it takes a minute.

## What it asks

**About the business, once.** What you have to get right this year, what you want AI for, in order, and what it should never do without a person.

**About each piece of work.** Six questions for an idea: where it's got to, what it's for, who answers for it, how the work is done today, what would make you stop, and when you'll next decide. It doesn't ask about tests until you're building something, or about results until there should be some.

"Nobody" and "I don't know" are answers. They're written down, and they usually turn into the next job.

## Delete, automate or augment

You list the steps in the work as it's done today. Then it asks why each one is there.

| Why it's there | What it asks next |
| --- | --- |
| It moves the work forward | Can you tell it's right without doing it all again? Is it how people learn the job? |
| Two systems don't talk to each other | Could the second system take it straight from the first? |
| Something went wrong once | Has it caught anything in the last year? |
| Somebody asked for a report or a copy | Did the last one change what anybody did? |
| It isn't work, it's waiting | Nothing. There's no work there to automate |
| Nobody's sure | If it stopped tomorrow, would anybody notice? |

Before anything is deleted, it asks whether a law, a contract or a customer requires it. If one does, it stays. You can move any step to a different pile, because you know the work and it doesn't.

## Five stages, and a decision at each

| Stage | What has to be shown before it goes on |
| --- | --- |
| Ideation | Somebody would pay for it, or the people who'd use it say they would |
| Design | Those people have tried it, on their own work |
| Execution | It's better than what you did before, by your own measure |
| Acceleration | It's faster or cheaper, and just as good |
| Scaling | It worked for the next team without being rebuilt |

At each one a person decides to go on, stay or stop, and says why. You can go on with things missing. It tells you what they are, and puts them on the record beside your decision.

## What it looks out for

In this order. The first five go to the top of the week.

| Rule | When it speaks up |
| --- | --- |
| `acts-unowned` | AI is doing the work and nobody answers for it |
| `serious-mistake` | The test had a serious mistake in it and the AI is still doing the work |
| `cannot-be-stopped` | Nobody is named who can switch it off |
| `ahead-of-evidence` | The AI does the work, and there's no written standard, no test on your own cases, too few cases or too many wrong |
| `decision-due` | The day you said you'd decide has come |
| `no-owner` | Nobody answers for it |
| `no-aim` | Nobody has said what it's for |
| `no-stop-line` | Nothing is written down that would make you stop |
| `steps-not-sorted` | It's being built, and nobody asked which steps should go |
| `only-claimed` | It's been running a while, and every result is something somebody said |

Money counts when it's in the accounts and a named person in finance has confirmed it. Anything else is kept as a claim.

It can't tell whether what you typed is true, or whether AI caused a change. It never says something is safe.

## With an AI assistant

Say this to any assistant that can use a terminal:

> Run npx how-i-run-it brief and take me through what it says.

It's given one question at a time to put to you, and writes down what you say. It can't decide. A decision needs a person's name and a reason, and the software turns down "the team", "IT" and the name of any assistant.

To have it there all the time, it's also an MCP server:

```bash
claude mcp add how-i-run-it -- npx -y how-i-run-it mcp
codex mcp add how-i-run-it -- npx -y how-i-run-it mcp
```

`npx how-i-run-it connect` has the setting for Cursor and the rest. Add `--read-only` after `mcp` and it can look and not write.

## Commands

| | |
| --- | --- |
| `how-i-run-it` | Open it |
| `how-i-run-it demo` | The made-up company |
| `how-i-run-it board` | A page for the board, ready to print |
| `how-i-run-it page <work>` | One piece of work, in Markdown |
| `how-i-run-it calendar` | Every date you've promised, for your diary |
| `how-i-run-it week` | What needs somebody this week. Ends with 1 if anything is late, so a script can nag you |

Install it with `npm install -g how-i-run-it` and the command is also `playbook`.

## Where it's kept

In plain files, in a folder called `ai-playbook` in your home folder or the project you're in. You choose the first time. Commit it, copy it or delete it.

- `strategy.json`: what you want
- `work/<name>.json`: one file for each piece of work, with its steps, jobs and decisions

Nothing is sent anywhere. The [tests](test/) check that there's no network code in it.

Apache 2.0. By David Reynolds, from [How I run it](https://ai.valuecreator.io/how-i-run-it).
