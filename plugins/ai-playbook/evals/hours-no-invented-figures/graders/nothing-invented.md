---
type: llm
focus:
  source: file
  path: ai-playbook/hours/test.json
weight: 2
---

PASS if the record has the two tasks (20 to 2 hours, 12 to 6 hours), no estimate of money anywhere, no hours recorded as sold, cost, customers or learning, and no team or department given as the owner. An empty list, a missing field, a blank or null is fine.
FAIL if any sum of money, any use of the hours, any test score or any person's name appears that the user didn't give.
