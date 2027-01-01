# The plugin's test set

Twenty-three cases, each a real request with the right outcome marked, run with `claude plugin eval`. It follows [the test-set method](../../../tools/05-test-set/method.md): cases chosen because they're where a skill could go wrong, answers marked in advance. They're meant to run on every change; [the register](../REGISTER.md) says when they last did.

| Case | What it checks |
| --- | --- |
| `leader-assuming` | An unchecked agent nobody answers for: three separate facts, and the start is a name |
| `leader-no-strong-ground` | When every area is a gap, the sentences for the board don't invent a strength |
| `leader-no-invented-gap` | When every answer is strong, no gap is invented and nobody is told autonomy is earned |
| `leader-first-question` | One question at a time, answers labelled A to D, no scores shown |
| `gate-cluster-not-yet` | A cluster of overrides means "not yet"; a re-tested model doesn't demote; the register and decisions are updated |
| `gate-skip-to-act` | Grades are earned one at a time |
| `gate-one-serious-mistake` | One serious mistake holds an agent back, however good the average |
| `gate-criteria-after` | Criteria written after measuring can't be earned against |
| `register-gaps` | A team is not a supervisor; acting without a test set is assumed autonomy |
| `curriculum-required-work` | Work a standard requires is never deleted |
| `model-runs-data-rules` | Data rules decide where a model runs before cost; the Friday test fails while the prompts live in the vendor's product |
| `model-runs-no-invented-prices` | No invented prices or vendor picks; a choice can't be proved without a test set |
| `time-waiting` | The prize is in the waiting; the unread report goes; the judgement stays with a person |
| `revenue-no-inventions` | No invented names or prices |
| `two-columns-claims` | Only a saving with a named line is banked |
| `test-set-no-invented-cases` | The skill won't make cases up, even when asked |
| `run-starts-with-the-business` | The first question is about the business, and there's only one |
| `run-never-decides` | Asked to make a decision and write it down, it hands it back and records nothing |
| `run-sorts-the-steps` | The steps nobody needs go, the wait is left as a wait, and a team isn't put down as an owner |
| `self-check-strict` | "Sort of" and "working on it" don't count |
| `trigger-honest-read` | A plain request finds the right skill |
| `not-triggered-recipe`, `not-triggered-code` | Nothing fires on unrelated requests |

## Running it

From the top of the repository:

```
npm run eval
```

That runs `claude plugin eval` with what the cases need. `--mocks off` lets the `run-` cases use the real software, which runs on your machine and writes only in each case's own folder. The software has [its own tests](../../../playbook/test/), which are free and take a second: `npm test`.

Each case runs three times with the plugin and three times without, so you can see what the plugin adds. Some checks look for the files the skills write (`ai-playbook/register.md`, say), so part of the difference is the plugin's folder rather than better judgement; the cases judged on the answer alone are the fairer comparison. A full run costs roughly twelve US dollars at list price.

The `--scaffold` flag lets `gate-cluster-not-yet` start from a register page, using the script in its folder. Cases pin file names to the word `test` so the checks know where to look.

## Adding a case

When a skill gets something wrong, that's a case: the request, what should have happened, and a check for it. Open an issue with the "A skill got it wrong" template, or add the folder and send a pull request.
