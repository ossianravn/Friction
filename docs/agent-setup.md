# Set up agents

This page lists the setup command for each coding agent, the files that it changes, the setup for a single repository, and the setting for automatic fixes.

A setup command without `--apply` lists the files that it will create or change. Add `--apply` to write them. Start a new agent session afterwards.

Friction changes the files that it created and its own marked block in `AGENTS.md`. The rest of `AGENTS.md` stays as it is.

## Agents

| Agent | Command | Instruction | Skills |
| --- | --- | --- | --- |
| Claude Code | `friction setup claude-code` | `~/.claude/rules/friction.md` | `~/.claude/skills/` |
| Codex | `friction setup codex` | `~/.codex/AGENTS.md` | `~/.agents/skills/` |
| OpenCode | `friction setup opencode` | `~/.config/opencode/AGENTS.md` | `~/.agents/skills/` |
| Pi | `friction setup pi` | `~/.pi/agent/AGENTS.md` | `~/.agents/skills/` |
| Warp | `friction setup warp` | You add it in Warp | `~/.agents/skills/` |
| OpenClaw | `friction setup openclaw --workspace <folder>` | `AGENTS.md` in the workspace | `skills/` in the workspace |
| Hermes Agent | `friction setup hermes --workspace <folder>` | `AGENTS.md` in the workspace | `~/.hermes/skills/` |

Setup is tested with Claude Code and Codex. Setup for the other agents is still being tested.

- **Codex.** When `~/.codex/AGENTS.override.md` has content, setup uses that file.
- **OpenCode.** When OpenCode reads `~/.claude/CLAUDE.md` in place of `AGENTS.md`, setup prints the instruction. Add it to `CLAUDE.md` yourself.
- **Warp.** Setup prints the instruction. Add it as a global rule in **Settings > AI > Knowledge > Manage Rules**.
- **OpenClaw and Hermes Agent.** Run the command for each workspace.
- **Hermes Agent.** Setup uses `.hermes.md` or `HERMES.md` when the workspace has one. When the workspace has `CLAUDE.md` or `.cursorrules` and no `AGENTS.md`, setup prints the instruction. Add it to that file yourself.

If you moved an agent's folder with `CLAUDE_CONFIG_DIR`, `CODEX_HOME` or `HERMES_HOME`, setup uses the new folder.

## Other agents that can run shell commands

Print the instruction and the folders of the two skills:

```sh
friction setup generic --source my-agent --shell portable
```

Replace `my-agent` with a name for your agent, in lowercase letters, digits and hyphens. Add the instruction and the skills to your agent yourself.

## Set up one repository

Run these commands in the repository. They write to its files, so you can commit the setup for everyone who works there. Each person installs the `friction` command on their own computer.

For Claude Code:

```sh
friction setup claude-code --scope repo --apply
```

For agents that read `AGENTS.md` and `.agents/skills`:

```sh
friction setup standard --apply
```

To check the setup, run the same command without `--apply`. The word `noop` in front of a file means that the file is current.

## Fix small problems automatically

With this setting, the agent fixes a small problem before it finishes the task where it found the problem. Examples are a wrong line in a guide, a broken script or a wrong configuration value. The agent checks the fix and marks the note as resolved.

For larger problems, the agent saves a note and names it in its final report.

```sh
friction setup claude-code --fix-in-session on --apply
```

Replace `claude-code` with the name of your agent. The setting stays on when you update Friction. To turn it off, use `--fix-in-session off`.

## Containers and remote computers

Install and set up Friction in the same environment as the agent. Windows, WSL, a container and a remote computer each have their own command, setup and notes.

## Remove the setup

Run the same command with `--undo`. Keep the `--scope` or `--workspace` that you used:

```sh
friction setup claude-code --scope repo --undo --apply
```

Codex, OpenCode, Pi and Warp share the skills in `~/.agents/skills/`. Their `--undo` removes the instruction and leaves the skills for the other agents. To remove the shared skills:

```sh
friction setup skills --undo --apply
```
