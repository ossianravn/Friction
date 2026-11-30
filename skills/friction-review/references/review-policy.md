# Review policy

## Cluster and measure

Cluster by the observed mechanism, not merely area or repository name. Preserve repeated
records. For each signature, report encounter count, distinct days, first and last
encounter, distinct repositories, impact mix, and open/resolved mix.

Count each separately captured concrete cost as encounter evidence. Preserve possible
duplicate restatements, but identify them as capture noise rather than treating them as
stronger recurrence.

## Classify and rank

Classify each signature as either:

- **False evidence:** plausible wrong output or silent success that could corrupt a
  decision.
- **Visible friction:** clear failure, retry, search, workaround, delay, or confusion.

False evidence outranks visible friction regardless of count. Within each class, reason
qualitatively from recurrence, day span, repository spread, and consequential impact;
use recency only as a tiebreaker. Do not invent numeric precision. When naming one worst
cluster, explain the deciding factors and name the runner-up.

## Name the owner of each fix

A cluster is only actionable once it is clear where the fix lives. Give each one owner:

- **This repository:** its code, docs, scripts, tests, configuration, or checked-in agent
  instructions. Recommend the smallest change here.
- **Another repository:** the same kinds of files elsewhere. Name that repository; the
  fix belongs in a session working there.
- **The user's agent rules:** behaviour that recurs across repositories because of how
  the harness, shell, or operating system works. Recommend the exact rule text to add to
  the user's always-loaded instructions. A signature seen in several repositories almost
  always belongs here, not in any one of them.
- **A tool or service:** a defect only its maintainer can remove. Recommend a rule that
  records the workaround if it keeps costing time, and an upstream report if warranted.

A note may open with `[repo]`, `[rules]`, `[tool]`, or `[unknown]`. Treat that as the
recording agent's guess and confirm it against what you inspect.

## Verify skeptically

For each high-priority cluster:

1. Treat the recorded cause as a hypothesis.
2. Inspect the actual owning artifact and reproduce safely when practical.
3. Search the corpus for the same symptom with a different diagnosis.
4. Classify the cause as verified, supported, or unverified.
5. Check whether a later change already fixed it.
6. Cite the relevant observation IDs.

Inspect only. Do not modify files or lifecycle state. Do not use an automatic subagent
swarm, call a model outside the active harness, produce an exhaustive tool timeline,
speculate about redesigns, generate exhaustive tests, or claim certainty without
inspected evidence.
