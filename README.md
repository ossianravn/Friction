# Friction

Friction is a command-line tool for coding agents such as Claude Code and Codex. The agent uses it to save a short note when something gets in the way of its work. Later, you ask the agent to review the notes. It groups them, checks the causes in your code and tells you what to fix first.

An agent saves a note when, for example:

- a guide names a command that no longer exists
- one rule is written in two places, and both have to change
- a script reports success after it failed

Each note says what the agent was doing, what happened and how to prevent it. You can read the notes with `friction list`. This is the newest note in an example repository:

```text
Friction observations
Showing 1 of 4 observations · repository webshop

● OPEN · 2026-12-17 13:48 UTC · fr_19e8d6fe04da40559663f4369cc06a2a
  repo webshop:. · branch main

  │ [repo] Ran the test command from docs/setup.md (npm run test:unit) -> the script was renamed
  │ to npm test, so the first run failed and I searched package.json for the new name -> correct
  │ the command in docs/setup.md

End · Showing 1 of 4 observations · repository webshop
```

The output calls a note an *observation*. `[repo]` means that the fix belongs in the repository.

## Install

You need:

- Claude Code or Codex ([other agents](docs/agent-setup.md) have their own setup command)
- Node.js 24 or later
- Git
- Windows 11 (x64), macOS or Linux

If your agent runs in WSL, do these steps in WSL.

1. Install the command:

   ```sh
   npm install --global @ossianravn/friction
   ```

2. Set up your agent for all your repositories. This adds an instruction that tells the agent when to save a note, and two skills: `friction-review` and `friction-fix`. To see the list of files before they change, leave out `--apply`.

   For Claude Code:

   ```sh
   friction setup claude-code --apply
   ```

   For Codex:

   ```sh
   friction setup codex --apply
   ```

3. Check the setup:

   ```sh
   friction doctor
   ```

   The result contains this line for your agent:

   ```text
   ✓ setup claude code      Claude Code setup is current; ...
   ```

   A new installation also shows a warning for `temporary write`. It disappears when the first note is saved.

4. Start a new agent session. The agent reads the instruction when a session starts.

To update Friction, run `npm install --global @ossianravn/friction@latest` and repeat steps 2 to 4. The [changelog](CHANGELOG.md) lists the changes. Commands and the format of saved notes can change before version 1.0.

## Save and read notes

The agent saves notes during its normal work. When something gets in the way, it runs `friction add` and then continues with the task. It may ask for your permission to run the command.

To see the open notes for the repository you are in:

```sh
friction list
```

Add `--repo all` to see the notes for all your repositories.

You can also save a note yourself:

```sh
friction add "The setup guide names a command that no longer exists."
```

## Review the notes

Ask your agent for a review when you want one:

```text
Use friction-review to review the Friction notes for this repository.
Tell me what to fix first.
```

The agent groups notes that have the same cause and checks the most important causes in your code. Your files and notes stay as they are. The review of the example repository starts like this:

> **Fix the link check first.** `npm run check:links` prints "All links OK" and exits 0 even when a link is broken. It does so right now: the setup guide links to `docs/deploying.md`, which does not exist. The other problems cost some time, but this one gives a wrong answer that looks right, and it has already led to one wrong report.

The rest of the review lists each problem with its cause, the recommended fix and the IDs of its notes.

## Fix a problem

Choose a problem from the review, and give the agent the IDs of its notes:

```text
Use friction-fix to make the link check fail on a broken link.
The note is fr_2aef7b35eaf34b51b530b6865bbab903.
```

The agent confirms the cause, makes the fix, checks it and marks the note as resolved.

You can also let the agent [fix small problems automatically](docs/agent-setup.md#fix-small-problems-automatically). This setting is off until you turn it on.

## Stored data

Friction saves the notes in a folder on your computer:

| System | Folder |
| --- | --- |
| Windows | `%LOCALAPPDATA%\friction` |
| macOS | `~/Library/Application Support/friction` |
| Linux and WSL | `~/.local/share/friction` |

- **Content.** A note holds its text, the time, the name of the agent, and the repository, branch, commit and folder.
- **AI service.** Friction works offline. When your agent reads the notes for a review, their text goes to the AI service that the agent uses.
- **Secrets.** Friction replaces text that looks like a password, access token or key before it saves a note. It recognizes common formats, so read a note before you share it.
- **Context.** Your agent reads the instruction in every session. It is about 3,200 characters long.

See [Stored data](docs/stored-data.md) to move the folder, export notes, share them in a repository or delete one.

## Remove Friction

1. Remove the instruction and the skills. For Claude Code:

   ```sh
   friction setup claude-code --undo --apply
   ```

   For Codex:

   ```sh
   friction setup codex --undo --apply
   friction setup skills --undo --apply
   ```

2. Uninstall the command:

   ```sh
   npm uninstall --global @ossianravn/friction
   ```

3. To permanently delete the notes for all your repositories, delete the folder in [Stored data](#stored-data).

## More information

- [Commands](docs/commands.md)
- [Other agents, and setup for one repository](docs/agent-setup.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Develop Friction](CONTRIBUTING.md)
- [Report a problem](https://github.com/ossianravn/Friction/issues)

Friction is available under the [MIT License](LICENSE).
