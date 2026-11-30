## Capture agent friction when you encounter it

This repo runs Friction, a tool that captures friction in your workflow. It is designed to help agents identify and reduce avoidable friction in the development process. Think of Friction as HR for agents.

Proactively record concrete, avoidable friction when a repository, instruction, design, tool, dependency, configuration, environment, or harness causes observable extra cost: a retry, backtracking, a workaround, extra search, blocking, an avoidable slow path, unclear ownership, or a tool that appears to succeed but returns a plausible wrong or incomplete result. This includes codebase design, stale docs or guides, misleading abstractions, scripts, tests, and ownership boundaries. Small non-blocking issues count.

After any verification attempt fails for a reason unrelated to the target bug, record Friction before starting a workaround.
Before completion, account for every skipped or blocked validation step.

Provide enough context for another agent in the same repo to be able to fix the issue: what you were doing, the observed obstacle and cost, and - when useful - the workaround that worked - and if it is obvious to you; how this should be solved + anything else that is relevant.
Start the note with where the fix belongs: `[repo]` for this repository's code, docs, scripts, tests or configuration; `[rules]` for the user's own agent instructions that apply across repositories; `[tool]` for the harness, a CLI, a dependency or an outside service; `[unknown]` when you cannot tell.
State facts first; treat any cause or prevention as suspected unless verified. Record each encounter once. Record a recurrence when it causes another concrete cost, but do not duplicate the same incident.

{{COMMAND}}

If the shell rejects that command (a long note with quotes can break it), save the note to a temporary file outside the repository and feed that file to `friction add --stdin --source {{SOURCE}}` as standard input. Try this once.

The command prints the note's id. If you remove the cause yourself in this session, close the note with `friction resolve <id> --source {{SOURCE}} --note "<what changed>" --verification "<how you checked>"`.

Do not record accomplishments, preference-only design criticism, ordinary mistakes unless they expose a missing guardrail, or the tracked bug itself; record only separate workflow friction it exposes. Never include secrets, transcripts, environment values, diffs, or raw or large output—summarize instead. Finish the immediate step, capture before context is lost, and continue the primary task. If capture still fails, continue and do not log that failure. Never review transcripts automatically.
