# The test set · method

1. **Pick the cases.** Ask the people who do the work best to choose real cases from the last two years: clear passes, clear fails, and the awkward ones in between. Roughly two fifths passes, a third fails, a quarter awkward is a good start.
2. **Mark them.** For each case, the right outcome, and for the fails, why. Where two qualified people disagree, keep the case and record both views. The disagreement is useful.
3. **Strip what must not leave.** Remove anything that can't leave the business, but keep enough that the case is still real.
4. **Version it.** Every change to the set is dated and attributed.
5. **Don't share it with the vendors whose models it tests.** Their tools may run it. They never see the cases in advance and never write them.
6. **Run it on every change.** New model, new prompt, new data source, new version: the agent runs against the set before it keeps its grade (tool 6). The score goes on the register (tool 7).
7. **Refresh it.** Replace a share of the cases every quarter. A set nobody has touched in a year is measuring last year's business.

## What a small set can and can't tell you

Thirty to fifty cases will find what's obviously wrong. They can't show that something is nearly always right. If it gets all 50 correct, the real rate could still be as low as 94%. So:

- Keep some cases back. The people building it shouldn't see them until the test.
- Keep a separate short list of rare mistakes that would really hurt, and test every one of those every time. One failure there matters more than the average.
- When two qualified people mark a case differently, agree what counts as acceptable before you score the software on it.

## Where to keep it

Somewhere your business controls, with access limited to the people who mark cases and the person who owns the register.
