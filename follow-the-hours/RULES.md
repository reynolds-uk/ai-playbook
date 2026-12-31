# The rules

What Follow the hours works out, and how. The rules are in [`rules.mjs`](rules.mjs), about 400 lines of plain JavaScript. The website, the command line, the MCP server and the Claude plugin all run that file, so the same record gets the same answer everywhere. No AI model is involved in any of it.

If you think a rule is wrong, [say so](https://github.com/reynolds-uk/ai-playbook/issues/new). These are my judgements about running a business. They aren't laws of nature.

## The hours

- **Hours back** is hours before, less hours now, added up over the tasks.
- **Shown** means somebody measured it or finance can point to it, and the record says what the hours went on.
- **Said** means somebody told you. It counts for something, so it's kept, but it isn't counted as shown.
- **Nobody can say** is everything left over. It's never guessed at.
- **Checking** is the time people now spend checking what the AI did. It comes off the total, because it's work the business didn't have before.

## The money

- Money counts when the record says it's in the accounts and names the person who confirmed it. "Finance" isn't a person.
- New income and spending that stopped are reported side by side and never added together.
- Hours are never turned into money. An hour's salary isn't a saving unless somebody stopped paying it.

## The trust

There are four grades, the same as in [the grades and the gates](../tools/06-grades-and-gates/): observe, recommend (it drafts), prepare (it does the work and a person approves) and act (nobody checks first).

From **prepare** up, the work counts as done, so all of these have to be true. One that's strong can't make up for one that's missing.

1. One person answers for it, by name.
2. One person can stop it, by name.
3. There's a written standard: what per cent has to be right, over how many cases.
4. It's been tested on your own cases.
5. The standard was written before the test.
6. There were enough cases, by your own standard.
7. It met the standard. 94.7% doesn't round up to 95%.
8. None of its mistakes was serious.
9. It's been tested since it last changed.

**Observe** and **recommend** need a named owner and nothing more, because they're how the evidence gets made. To move up from either, all nine apply. Grades go up one at a time.

When everything is there, the answer is that the evidence is there to ask. A person decides.

### "The real rate could be as low as"

If something gets 38 of 41 cases right, that's 92.7%. With only 41 cases, the true rate could plausibly be 82%. That's the exact one-sided 95% bound (Clopper and Pearson, 1934), and it assumes your cases are a fair sample of the real work. If you picked them because they're awkward, treat it as a caution. It never changes the verdict. It's there so that nobody mistakes a small test for a big one.

## The people

- Only checks done **without the AI** count. How well somebody does with it tells you about the AI.
- The latest check is compared with the first. With ten cases, one answer moves the score by ten points, so the page says to read the reasons as well.
- If a task that taught people a lot has gone to nothing, that's raised even when the scores look fine. The scores take years to catch up.

## What to do first

Every reading ends in one thing to do first. That's a choice of mine, so here's the whole order. Anything that could hurt somebody today comes before anything about money or measurement. The first five also make `hours check` end with 1.

| | Finding | When |
| ---: | --- | --- |
| 1 | `acting-without-owner` | It does or finishes work, and nobody answers for it |
| 2 | `serious-mistake` | It does or finishes work after a serious mistake in its test |
| 3 | `required-work-deleted` | A law, a contract or a client requires the work, and it's been deleted |
| 4 | `cannot-be-stopped` | It does or finishes work, and nobody is named who can stop it |
| 5 | `doing-more-than-tested` | It does or finishes work, and the standard, the test or the dates don't support that |
| 6 | `people-getting-worse` | People do worse without the AI than they did at the start |
| 7 | `spent-twice` | More hours went out than came back |
| 8 | `no-owner` | It only watches or drafts, and nobody answers for it |
| 9 | `checking-costs-more` | Checking takes as long as the hours it gave back |
| 10 | `teaching-work-gone` | Work that taught people a lot is down to nothing |
| 11 | `hours-nobody-can-show` | Some of the hours can't be shown |
| 12 | `money-not-confirmed` | Money has been claimed and nobody in finance has confirmed it |
| 13 | `never-checked-people` | Nobody has checked what people can do without it |
| 14 | `not-ready-for-more` | Somebody wants it to do more, and something is missing |
| 15 | `one-grade-at-a-time` | Somebody wants to skip a grade |
| 16 | `taught-not-known` | Work was cut, and nobody has said whether it taught anything |
| 17 | `grade-not-known` | Nobody has said how much it does on its own |
| 18 | `no-hours-back` | No hours came back, or the work takes longer |

## What it can't tell you

- Whether the record is true. It reads what you typed.
- Whether AI caused the change. For that you'd need similar work done without it over the same months.
- Whether something is legal, or safe. It says what's missing.
- How you compare with other businesses. Nothing is collected, so there's nothing to compare with.

## Versions

The rules and the record each have a version number. A change that could alter anyone's answer gets a new rules version and a line in the [changelog](../CHANGELOG.md).
