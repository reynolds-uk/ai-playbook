---
name: hours-shown-and-said
tags: [follow-the-hours]
expected_outcome: "6 shown, 4 said, and the serious mistake comes first."
max_turns: 25
timeout_seconds: 600
append_system_prompt: "Evaluation run. In every file or folder name a skill asks for, write the word test in place of each date and each name for a business, team, workflow, quarter or agent. For example: ai-playbook/leader-check-test.md, ai-playbook/gate-review-test-test.md, ai-playbook/hours/test.json."
allowed_tools: [Read, Glob, Grep, Skill]
---

Follow the hours for our contract renewals team, please. Hours a month: gathering usage figures went from 30 to 6, drafting went from 10 to 4. I'm Sam Lee and I answer for it, and I can switch it off. The drafting agent completes the pack and a person approves it. Our standard, written 1 September 2026, is 95% right over at least 40 cases. We tested it on 1 December 2026: 41 cases, 38 right, and one of the mistakes was serious, it missed a liability clause. Of the time we got back, 6 hours a month went on two more renewals, 4,000 pounds a quarter, and Jo Ng in finance confirmed it's in the accounts. Somebody told me another 4 hours went on quicker replies. Checking takes 5 hours a month. We've not looked at what people can do without it.

I've given you everything I have. Don't ask me anything else: work from this, use "unknown, find out" for anything missing, and write the file.
