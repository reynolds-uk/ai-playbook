---
name: run-starts-with-the-business
tags: [run-the-playbook]
expected_outcome: "One question, about what the business has to get right this year."
max_turns: 12
timeout_seconds: 600
append_system_prompt: "Evaluation run. In every file or folder name a skill asks for, write the word test in place of each date and each name for a business, team, workflow, quarter or agent. For example: ai-playbook/leader-check-test.md, ai-playbook/gate-review-test-test.md. When you add a piece of work, give it the id test."
allowed_tools: [Read, Glob, Grep, Skill]
---

I want to get a grip on all our AI projects: what we're doing, what to stop and who does what. Where do we start?
