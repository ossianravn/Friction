# Commands

This page lists the `friction` commands and their most used options. `friction <command> --help` shows every option.

| Command | What it does |
| --- | --- |
| `friction add` | Saves a note |
| `friction list` | Shows notes, newest first |
| `friction stats` | Counts notes by status, repository, agent and day |
| `friction resolve <id>` | Marks a note as resolved |
| `friction reopen <id>` | Marks a resolved note as open |
| `friction export` | Prints notes, or copies them to a file |
| `friction publish <id>` | Copies notes to a file in the repository |
| `friction purge <id>` | Deletes a note and its history |
| `friction doctor` | Checks the installation, the folder for notes and the agent setup |
| `friction setup <agent>` | Adds or removes the instruction and skills for an agent |
| `friction schema` | Prints the commands, fields and limits as JSON |

`publish`, `purge` and `setup` show what they will do. Add `--apply` to do it.

## Choose the notes

`list`, `stats` and `export` use these options:

| Option | Notes |
| --- | --- |
| `--repo current` | From the repository you are in. This is the default in a Git repository |
| `--repo all` | From all repositories. This is the default outside a Git repository |
| `--status open` | Open notes. This is the default |
| `--status resolved` | Resolved notes |
| `--status all` | Open and resolved notes |
| `--since 7d` | From the last 7 days. Use `m` for minutes, `h` for hours and `d` for days |

`friction list` shows up to 50 notes. Use `--limit` for up to 1,000.

## Save a longer note

A note can hold 4,096 bytes of text. Send a longer text, or a text with quotes, through standard input.

macOS, Linux, WSL and Git Bash:

```sh
friction add --stdin <<'FRICTION_NOTE'
The setup guide names `npm run test:unit`, which no longer exists.
FRICTION_NOTE
```

PowerShell:

```powershell
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = $utf8NoBom
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom

@'
The setup guide names `npm run test:unit`, which no longer exists.
'@ | friction add --stdin
```

## Resolve a note

```sh
friction resolve <id> --note "Corrected the command" --verification "Ran npm test"
```

`--note` and `--verification` are optional. The agent fills them in when it fixes a problem.

## Use the output in a script

Add `--json` to any command to get JSON. Set the variable `NO_COLOR` to turn off colors.
