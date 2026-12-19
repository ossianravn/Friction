# Changelog

Every version of `@ossianravn/friction`, newest first. After updating, reapply setup for
each agent you use (`friction setup <integration> --apply`) so installed instructions
and skills match the new version.

## 0.3.4 - 2026-12-19

- The README is rewritten and shorter. It shows a saved note and the start of a review,
  and gives the steps to install, review, fix and remove.
- New pages in the GitHub repository list the commands, the setup for other agents and for
  one repository, the stored data, and solutions to common problems.
- The commands, the agent instructions and the skills are the same as in 0.3.3. Your
  current setup continues to work.

## 0.3.3 - 2026-11-30

- Claude Code now records a note by writing it to a file with its file tool and feeding
  that file to `friction add --stdin`, on every platform. The previous Bash heredoc
  failed on Windows whenever a note held quotes, backticks or `${...}`, and could not
  run at all when Claude Code used PowerShell. Reapply `friction setup claude-code` to
  get the new rule; guidance for Codex and other agents is unchanged.

## 0.3.2 - 2026-11-30

- A fenced example that quotes the Friction markers in an instruction file is no longer
  mistaken for the managed block and removed on apply or undo.
- `--note`, `--verification` and `--model` accept values that start with a dash, such as
  `--note "- fixed"`.
- Two processes resolving or reopening the same note at once now write one change, not
  two.
- A note piped in an encoding other than UTF-8 is refused with a message that says so,
  instead of being stored as replacement characters.
- Removed error codes that no code path could produce any more.

## 0.3.1 - 2026-11-30

- Redaction covers more credentials: quoted JSON keys, command-line flags such as
  `--token`, GitHub, GitLab, npm, AWS, Stripe and Google keys, JWTs, passwords in URLs
  and PGP key blocks. Ordinary prose after `authorization:` or `key`, and CSS class names
  starting with `sk-`, are no longer redacted.
- Invalid input says what was wrong instead of only "Invalid input.", so an oversized
  note is no longer lost silently.
- Setup refuses to rewrite an instruction file that is not UTF-8, clears a lock left by a
  killed run after ten minutes, honours `CLAUDE_CONFIG_DIR`, and treats an empty
  `CODEX_HOME`, `CLAUDE_CONFIG_DIR` or `HERMES_HOME` as unset.
- Setup on Windows no longer launches PowerShell for each file it checks: apply takes
  about 3.5 seconds instead of 25-50.
- Note files owned by the Administrators group (created from an elevated account) are
  accepted, and a store folder that could not be made private is cleaned up.
- `stats` and the Markdown export no longer show empty area and impact sections.

## 0.3.0 - 2026-11-30

Not published to npm; these changes first shipped in 0.3.1.

- Windows reads are fast again: one PowerShell launch checks the store per command
  instead of four per note. On a 1,300-note store, `stats` went from over 20 minutes to
  under 3 seconds and `add` from 4.4 to 0.8 seconds.
- Notes recorded in a linked Git worktree are attributed to the main checkout instead of
  a new repository name per worktree.
- New opt-in `--fix-in-session on` setup flag: an agent fixes small repository-owned
  friction it recorded in the same session and resolves the note. Off by default.
- Capture guidance asks agents to start each note with where the fix belongs (`[repo]`,
  `[rules]`, `[tool]` or `[unknown]`), gives a fallback when the shell rejects the
  command, and says to resolve a note once its cause is removed.
- The review skill reads the whole log and names the owner of each fix; the fix skill
  says how to load, fix and resolve notes for each owner.

## 0.2.0 - 2026-08-12

Not published to npm; these changes first shipped in 0.3.1.

- Setup for more agents: OpenCode, Pi, Warp, OpenClaw, Hermes Agent, shared Agent Skills,
  a portable repository setup (`standard`) and output-only `generic` guidance.

## 0.1.4 - 2026-08-11

- Clearer note cards in terminal output.

## 0.1.3 - 2026-08-11

- The README explains how to migrate from the early unscoped `friction` install.

## 0.1.2 - 2026-08-11

- Easier-to-read human output for every command.
- The README explains how to update Friction and reapply setup.

## 0.1.1 - 2026-08-11

- Tuned capture instructions for Codex and Claude Code.

## 0.1.0 - 2026-08-09

First release: a local-first CLI that lets coding agents record friction notes in a
private store, with capture, list, show, stats, resolve, reopen, export, publish, purge,
doctor and setup for Codex and Claude Code, on Windows, macOS and Linux.
