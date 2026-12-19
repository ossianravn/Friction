# Stored data

This page describes what Friction saves, where it saves it, and how to move, export, share and delete notes.

## Folder

| System | Folder |
| --- | --- |
| Windows | `%LOCALAPPDATA%\friction` |
| macOS | `~/Library/Application Support/friction` |
| Linux and WSL | `~/.local/share/friction`, or `$XDG_DATA_HOME/friction` when that variable is set |

To use a different folder, set the variable `FRICTION_HOME` to its full path. On Windows, the folder must be on a local drive.

Friction limits access to the folder to your user account. On Windows, the system account has access too, and `friction doctor` checks the permissions of each file.

## Content of a note

Each note is a JSON file with these values:

- the text, the time and the ID
- the name of the agent, and the model when the agent gives it
- the name of the repository, the branch, the commit and the folder inside the repository
- a hash that identifies the repository

Each time a note is resolved or reopened, Friction adds a file. The folder is designed for up to about 10,000 files.

## Secrets

Before Friction saves a note, it looks for common formats of passwords, access tokens, private keys, cookies and links that contain a password. It replaces each one:

```text
my [REDACTED:SECRET] and [REDACTED:CREDENTIAL]
```

A secret in an unusual format can stay in the text. Read a note before you share it.

## Export notes

Copy the notes for the current repository to a file:

```sh
friction export --status all --output friction-notes.md
```

Add `--format jsonl` for one JSON object per line. The export leaves out the commit and the hash.

## Share notes in a repository

Copy a note to `.friction/observations.jsonl` in the current repository:

```sh
friction publish <id> --apply
```

To copy all open notes for the repository:

```sh
friction publish --all-open --apply
```

Without `--apply`, the command shows which notes it will copy. Everyone with access to the repository can read the file after you commit and push it. The original notes stay in your own folder.

## Delete a note

> [!WARNING]
> `friction purge` with `--apply` deletes the note and its history permanently.

```sh
friction purge <id> --apply
```

Copies that you exported, published or committed stay where they are. Delete them yourself.
