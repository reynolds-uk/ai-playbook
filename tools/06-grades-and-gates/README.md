# The grades and the gates

Set the criteria in writing before anything is measured against them.

## In plain terms

Autonomy should be a grade that a piece of software earns against criteria written down in advance, and loses automatically when its results slip. There are four grades: it watches, it recommends, it prepares, it acts. A grade earned that way is a control an auditor can test. Autonomy that was simply assumed is a risk nobody has measured.

The grades are for work a customer relies on. The search for what to sell next runs on [stages and gates](../03-stages-and-gates/), which are deliberately looser early on.

![The way to earned autonomy goes up through evidence before it goes across. Going straight across is assuming: autonomy with nothing behind it.](../../images/autonomy-map.png)

## What to ask for

The written criteria for each grade, dated before the first measurement, and the list of promotions and demotions. If nothing has ever been demoted, be suspicious of the promotions.

The reasoning is in [Earned autonomy](https://ai.valuecreator.io/read/control#earned).

## Others on the same ground

Several organisations publish a ladder of their own. Use whichever fits; what matters is that the criteria are yours and written first.

- **The Knight Institute** describes five levels, by the part the person plays. [Read it](https://knightcolumbia.org/research/levels-of-autonomy-for-ai-agents), July 2025.
- **Gartner** describes four levels and recommends controls in proportion to each. [Read it](https://gartner.com/en/newsroom/press-releases/2026-05-26-gartner-says-applying-uniform-governance-across-ai-agents-will-lead-to-enterprise-ai-agent-failure), May 2026.
- **AWS** describes four tiers that an agent moves up and down on its record. [Read it](https://aws.amazon.com/blogs/architecture/closing-the-ai-agent-trust-gap-with-graduated-autonomy/), August 2026.

## Files

- [`criteria.md`](criteria.md): the grades and your thresholds.
- [`override-analysis.md`](override-analysis.md): the most useful check in the whole mechanism.

In Claude, `/ai-playbook:gate-review` checks an agent against its written criteria with you.
