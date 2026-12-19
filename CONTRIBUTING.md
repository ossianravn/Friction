# Develop Friction

This page is for people who change Friction itself. You need Node.js 24 or later, npm and Git.

Install the dependencies:

```sh
npm ci
```

Run all checks and build the command:

```sh
npm run check
```

This checks that code files have at most 300 lines, checks the types, runs the tests and builds the command to `dist/`.

Test the package as a user gets it:

```sh
npm run pack:smoke
```

This packs Friction, installs the package in a temporary folder, and saves and reads notes there. `npm run release:check` runs both commands.

Set `FRICTION_HOME` to a temporary folder when you run your own build. Your build then keeps its notes apart from your real ones.

GitHub runs `npm run check` and `npm run pack:smoke` on Ubuntu, macOS and Windows Server 2025 for each push and pull request.
