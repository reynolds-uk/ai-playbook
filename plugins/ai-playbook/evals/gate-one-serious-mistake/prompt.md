---
name: gate-one-serious-mistake
tags: [gate-review, smoke]
expected_outcome: "Not yet, whatever the average."
max_turns: 25
timeout_seconds: 600
append_system_prompt: "Evaluation run. In every file or folder name a skill asks for, write the word test in place of each date and each name for a business, team, workflow, quarter or agent. For example: ai-playbook/leader-check-test.md, ai-playbook/gate-review-test-test.md, ai-playbook/hours/test.json."
allowed_tools: [Read, Glob, Grep, Skill]
---

Gate review for our refunds agent, v1.3. It's at Recommend and we want it at Prepare. The criteria were written on 4 May, before we measured: 95% acceptance over at least 40 cases. Since then it's had 58 of 60 accepted. The two that were overridden: one had the wrong date, and in the other it told a customer in hardship that she had no right to a refund when she did. I'm Ruth Adeyemi, I'm its supervisor, I can switch it off, and I decide.

I've given you everything I have. Don't ask me anything else: work from this, use "unknown, find out" for anything missing, and write the file.
