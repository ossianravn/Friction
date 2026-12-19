# Troubleshooting

This page lists problems with installing, updating and setting up Friction, and what to do about each one. Run `friction doctor` first. It checks the installation, the folder for notes and the agent setup.

## npm reports `EEXIST` during the installation

Another package already owns the `friction` command.

1. List the global packages:

   ```sh
   npm list --global --depth=0
   ```

2. If the list contains `friction@0.0.0`, remove that package:

   ```sh
   npm uninstall --global friction
   ```

3. Install Friction again:

   ```sh
   npm install --global @ossianravn/friction
   ```

If pnpm installed the other package, remove it with `pnpm remove --global friction`.

## The `friction` command is missing after you change Node.js version

Node version managers such as nvm keep global packages for each version of Node.js. Install Friction again in the version that you use now.

## Install with pnpm

```sh
pnpm add --global @ossianravn/friction
```

Use pnpm for updates too:

```sh
pnpm add --global @ossianravn/friction@latest
```

## The agent saves no notes

1. Run `friction doctor --integration claude-code` or `friction doctor --integration codex`. The last line says if the setup is current.
2. If the setup is incomplete, run the setup command for your agent again, with `--apply`.
3. Start a new agent session.

`friction doctor` checks the setup for all your repositories. If you set up [one repository](agent-setup.md#set-up-one-repository), it reports that setup as incomplete.

## Setup shows `conflict`

Friction found a file that it cannot change safely. The line with `conflict` names the file.

- If it is an `AGENTS.md` file, save it as UTF-8. Windows PowerShell 5 writes UTF-16 when you redirect output to a file.
- If it is a Friction file that you edited, move your version to another folder.

Then run the setup command again.

## A command reports that the repository was not found

Friction found a Git repository and could not identify it. Run `git status` in the folder to see the cause. To see all your notes, add `--repo all`.
