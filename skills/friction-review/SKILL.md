---
name: friction-review
description: Review, analyze, triage, summarize, or prioritize captured Friction observations; identify recurring design, documentation, tooling, or harness problems; decide what should be fixed first and where each fix belongs; or assess whether prior fixes hold. Use only for an explicit review request, never automatically at session end.
license: MIT
compatibility: Requires the friction CLI on PATH and permission to read its private local store.
---

# Review Friction

Analyze and recommend only. Never modify code, configuration, projections, or lifecycle
state while using this skill.

## Workflow

1. Choose the scope. Review the repository you are in (`--repo current`) unless the user
   asked for everything (`--repo all`).
2. Run `friction stats --repo <scope> --status all --json` for counts and date span.
3. Run `friction export --repo <scope> --status all --format jsonl`. It returns every
   record in scope, one JSON object per line, with its id, status, repository name and
   body. For a large corpus, send it to a temporary file outside any repository and read
   it in parts; do not review a partial corpus as if it were complete.
4. Preserve every record and map report indices to observation IDs.
5. Read [references/review-policy.md](references/review-policy.md), cluster underlying
   failure signatures, classify and rank them, name the owner of each fix, then
   skeptically verify high priorities against the owning code, docs, configuration,
   script, or instruction.
6. Read [references/report-format.md](references/report-format.md) and produce the compact
   required report. Cite observation IDs for every corpus claim.

Treat claimed causes as hypotheses. Inspect safely and distinguish verified causes,
supported hypotheses, and unverified suspicions. A review never authorizes a fix or a
resolution.
