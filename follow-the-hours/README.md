# Follow the hours

**AI gave you some hours back. What did you do with them?**

You keep one record for one piece of work. Fixed rules read it and tell you four things, and then the one thing to do first.

| | |
| --- | --- |
| **The hours** | How many came back, and how many you can show the use of |
| **The money** | What reached the accounts, confirmed by a named person |
| **The trust** | Whether the AI has earned what it already does, and what's missing before it does more |
| **The people** | Whether they can still do the work without it |

Never open a terminal? It's also a page at [ai.valuecreator.io/hours](https://ai.valuecreator.io/hours). It runs the same rules in your browser, sends nothing, and saves the same file.

## See it work

```bash
npx github:reynolds-uk/ai-playbook demo
```

A made-up accountancy firm, over six months. This is the middle of it:

```
  26 hours a week came back. You can show where 9 went.

  ■■■■■■ ■■■ ▒▒▒▒ □□□□□□□□□□□□□
  6 customers paid for · 3 people learning · 4 somebody said so · 13 nobody can say

  Checking It now takes 5 hours to check the AI's work, so the business is 21 hours up.
  Money    In the accounts, each quarter: £4,200 of new income. The AI costs £900.
  Trust    The working-papers assistant does the work, and a person approves it, and
           the evidence doesn't support that yet. It got 38 of 41 right. With that many
           cases, the real rate could be as low as 82%.
  People   Without the AI, people got 4 of 10 right, against 6 of 10 the first time.
           These are small numbers, so read the reasons as well as the score.

  Do this first
  A serious mistake in the test, and it's still doing the work. Move it back to
  drafting, find out why, and run the same cases again.
```

By six months fewer hours have come back, and the firm can show where most of them went.

## Use it on your own work

```bash
npx github:reynolds-uk/ai-playbook start     # about ten minutes of questions
npx github:reynolds-uk/ai-playbook check     # read it again
npx github:reynolds-uk/ai-playbook decide    # write down what you decided, and who
npx github:reynolds-uk/ai-playbook page      # a page to share, in Markdown
```

To keep it installed, `npm install --global github:reynolds-uk/ai-playbook`. Then the command is `hours`.

The record is one JSON file in `ai-playbook/hours/`. It's yours: you can read it, edit it, and keep it in git next to the work. When you `decide`, the day's figures are kept with the decision, so the next review can say what moved.

You need Node 20 or later. There are no dependencies, no account and no AI key, and nothing leaves your computer.

## With an AI assistant

The [Claude plugin](../plugins/ai-playbook/) has it built in. Ask "what did we do with the hours AI saved us?" and it interviews you, then runs these rules.

For any other assistant that speaks MCP:

```json
{
  "mcpServers": {
    "follow-the-hours": { "command": "npx", "args": ["-y", "github:reynolds-uk/ai-playbook", "mcp"] }
  }
}
```

It has four tools, all read only: `how_to_ask`, `check_hours`, `what_changed` and `list_records`. The assistant asks the questions and the rules give the answer. It can't write a record, make a decision or read outside the folder it was started in. Your assistant does see whatever you tell it, under whatever terms you have with its maker.

## In a build

```bash
hours check ai-playbook/hours/renewals.json
```

It ends with 1 if something has to stop today: software acting with nobody's name on it, say, or carrying on after a serious mistake. Add `--strict` to fail on anything still open.

## In your own program

```js
import { read, sentences } from "follow-the-hours";

const reading = read(record);
if (reading.ok) console.log(sentences(reading).first);
```

`rules.mjs` runs anywhere JavaScript does. There's a [schema](record.schema.json) for the record.

## Can I trust the answer?

- [Every rule is written down](RULES.md), with the order it uses to pick the first thing to do.
- [The tests](test/) take a record where everything is in place, break one thing at a time, and check that the AI never keeps its grade.
- It says what it can't tell you, too: whether your record is true, whether AI caused the change, and whether something is safe.

It's new. The rules are tested and the example is made up. Nobody has used it on real work yet. If you do, [tell me how it went](https://github.com/reynolds-uk/ai-playbook/issues/new?template=i-used-a-tool.md), especially if it told you something you didn't agree with.

## Licence

The software in this folder is [Apache 2.0](LICENSE). The rest of the playbook is CC BY 4.0.
