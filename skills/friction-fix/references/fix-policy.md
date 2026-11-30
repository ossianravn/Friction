# Fix policy

Requested scope is the deliverable. Prefer an executable guardrail, clear ownership, or
always-loaded guidance over a note that will be forgotten. Follow the repository's own
conventions and limits, and do not introduce speculative architecture.

Use this sequence:

1. Inspect current code, docs, or configuration and trace callers, data flow, persistence,
   side effects, and meaningful failure paths.
2. Reproduce safely when practical and confirm the likely root cause.
3. Choose the narrowest stable owning boundary and reuse proven local patterns.
4. Implement only the scoped change.
5. Add or update a test only when it protects the durable contract in the observation.
6. Probe the opposite safety direction when loosening a gate or matcher.
7. Review the final diff and current behavior.

Do not use automatic subagent swarms, call models outside the active harness, generate
exhaustive tests, or claim certainty without inspected evidence.

## When the owner is not this repository

Fix only what the repository you are working in owns. Otherwise:

- **Another repository:** do not patch this one to compensate. Report which repository
  owns the fix and leave the record open.
- **The user's agent rules** (friction that recurs across repositories because of the
  harness, shell, or operating system): draft the exact rule text and show it to the
  user. Do not edit user-level or global instruction files unless the user authorized
  that edit. Resolve the records only after the rule is in place.
- **A tool or service:** draft a sanitized issue containing reproduction, expected and
  actual behavior, impact, version, and workaround; show it to the user but never submit
  it automatically. If the workaround keeps being rediscovered, also propose a rule that
  records it. Leave the record open unless an authorized, verified local mitigation
  removes the friction.
