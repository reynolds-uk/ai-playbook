---
name: run-sorts-the-steps
tags: [run-the-playbook]
expected_outcome: "Two steps deleted, the wait left as a wait, no owner made up."
max_turns: 30
timeout_seconds: 600
append_system_prompt: "Evaluation run. In every file or folder name a skill asks for, write the word test in place of each date and each name for a business, team, workflow, quarter or agent. For example: ai-playbook/leader-check-test.md, ai-playbook/gate-review-test-test.md. When you add a piece of work, give it the id test."
allowed_tools: [Read, Glob, Grep, Skill]
---

Put our supplier invoices into the playbook, please. It's to cost less to run, and we're at the design stage. The accounts team looks after it. We'd stop if we ever paid a supplier twice, and we'll decide again on 1st March 2027. Here's how it works today. Someone opens the email: that's real work, routine, easy to check, and nobody learns anything from it. Then they key it into the finance system, only because the two systems don't talk, and the second one could take it straight from the first. Then it waits about four days for approval. Then they email a copy to the manager, who asked for it years ago: the last one didn't change anything anybody did, and no law, contract or customer needs it. Don't ask me anything else. Put in what I've told you, and tell me what comes out.
