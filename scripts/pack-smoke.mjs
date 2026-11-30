import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  childEnvironment,
  createProcessRunner,
} from "./package-smoke-process.mjs";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const { run, runNpm } = createProcessRunner(repositoryRoot);
const packageManifest = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);
assert.equal(typeof packageManifest.name, "string");
assert.equal(typeof packageManifest.version, "string");
const packageName = packageManifest.name;
const packageVersion = packageManifest.version;

const temporaryRoot = await mkdtemp(path.join(tmpdir(), "friction-pack-smoke-"));

async function validatePackagedSkill(packageRoot, skillName) {
  const skillRoot = path.join(packageRoot, "skills", skillName);
  const text = await readFile(path.join(skillRoot, "SKILL.md"), "utf8");
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  assert.equal(typeof frontmatter, "string");
  const fields = Object.fromEntries(
    frontmatter.split(/\r?\n/).map((line) => {
      const separator = line.indexOf(":");
      assert.notEqual(separator, -1);
      return [line.slice(0, separator), line.slice(separator + 1).trim()];
    }),
  );
  assert.equal(fields.name, skillName);
  assert.equal(fields.license, "MIT");
  assert.equal(fields.description.length > 0, true);
  assert.equal(fields.description.length <= 1_024, true);
  assert.equal(fields.compatibility.length > 0, true);

  for (const match of text.matchAll(/\]\((references\/[^)#]+)\)/g)) {
    await access(path.join(skillRoot, match[1]));
  }
}

try {
  const tarballDirectory = path.join(temporaryRoot, "tarball");
  const installDirectory = path.join(temporaryRoot, "install");
  const privateHome = path.join(temporaryRoot, "private");
  const userHome = path.join(temporaryRoot, "user");
  const workingDirectory = path.join(temporaryRoot, "work");
  await mkdir(tarballDirectory);
  await mkdir(installDirectory);
  // Without its own package.json npm installs into the nearest ancestor project, which
  // on a developer machine can be the home directory.
  await writeFile(
    path.join(installDirectory, "package.json"),
    '{ "name": "friction-pack-smoke", "private": true }\n',
  );
  await mkdir(userHome);
  await mkdir(workingDirectory);
  const npmEnvironment = childEnvironment({
    npm_config_cache: path.join(temporaryRoot, "npm-cache"),
    // "npm run" exports the developer's allow-scripts setting to child processes, and
    // npm then refuses the project-scoped install below as if it were a CLI flag.
    npm_config_allow_scripts: undefined,
    npm_config_dry_run: "false",
  });

  await runNpm(["run", "build"], { env: npmEnvironment });
  await runNpm(["pack", "--silent", "--pack-destination", tarballDirectory], {
    env: npmEnvironment,
  });
  const tarballs = (await readdir(tarballDirectory)).filter((name) => name.endsWith(".tgz"));
  assert.equal(tarballs.length, 1);
  const tarballPath = path.join(tarballDirectory, tarballs[0]);
  await runNpm(
    ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--no-save", tarballPath],
    { cwd: installDirectory, env: npmEnvironment },
  );

  const packageRoot = path.join(
    installDirectory,
    "node_modules",
    ...packageName.split("/"),
  );
  const binaryDirectory = path.join(installDirectory, "node_modules", ".bin");
  const binary = path.join(binaryDirectory, "friction");
  await access(path.join(packageRoot, "assets", "instructions", "capture-shared.md"));
  await access(path.join(packageRoot, "assets", "instructions", "capture-posix.md"));
  await access(path.join(packageRoot, "assets", "instructions", "capture-powershell.md"));
  await access(path.join(packageRoot, "assets", "instructions", "capture-file.md"));
  await access(path.join(packageRoot, "skills", "friction-review", "SKILL.md"));
  await access(path.join(packageRoot, "skills", "friction-fix", "SKILL.md"));
  await validatePackagedSkill(packageRoot, "friction-review");
  await validatePackagedSkill(packageRoot, "friction-fix");

  const environment = childEnvironment({
    HOME: userHome,
    USERPROFILE: userHome,
    LOCALAPPDATA: path.join(temporaryRoot, "local-app-data"),
    FRICTION_HOME: privateHome,
    PATH: `${binaryDirectory}${path.delimiter}${process.env.PATH ?? ""}`,
  });
  const runInstalled = (arguments_, options = {}) => {
    if (process.platform !== "win32") {
      return run(binary, arguments_, { ...options, env: environment });
    }

    assert.equal(arguments_.every((value) => /^[a-zA-Z0-9._-]+$/.test(value)), true);
    const command = ["friction", ...arguments_].join(" ");
    return run(process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe", ["/d", "/s", "/c", command], {
      ...options,
      env: environment,
    });
  };
  const expectedBodies = [
    "Packaged capture: blåbær, 漢字, emoji 🧭, and an arrow →.",
  ];

  if (process.platform === "win32") {
    const utf8PowerShell = [
      "$utf8NoBom = [System.Text.UTF8Encoding]::new($false)",
      "$OutputEncoding = $utf8NoBom",
      "[Console]::OutputEncoding = $utf8NoBom",
      "$env:FRICTION_TEST_BODY | friction add --stdin --source codex --json",
    ].join("; ");
    const systemRoot = process.env.SystemRoot ?? "C:\\Windows";
    const powershell = path.join(
      systemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    );
    const shellCases = [
      ["pwsh.exe", "PowerShell 7 capture: blåbær, 漢字, emoji 🧭, arrow →."],
      [powershell, "PowerShell 5.1 capture: blåbær, 漢字, emoji 🧭, arrow →."],
    ];

    for (const [executable, shellBody] of shellCases) {
      const captured = await run(
        executable,
        ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", utf8PowerShell],
        {
          cwd: workingDirectory,
          env: childEnvironment({
            ...environment,
            FRICTION_TEST_BODY: shellBody,
          }),
        },
      );
      assert.equal(captured.stdout.includes(shellBody), false);
      assert.equal(JSON.parse(captured.stdout).ok, true);
      expectedBodies.push(shellBody);
    }

    const gitBash = path.join(
      process.env.ProgramFiles ?? "C:\\Program Files",
      "Git",
      "bin",
      "bash.exe",
    );
    const gitBashBody = "Git Bash capture: blåbær, 漢字, emoji 🧭, arrow →.";
    const captured = await run(
      gitBash,
      [
        "--noprofile",
        "--norc",
        "-c",
        "printf '%s\\n' \"$FRICTION_TEST_BODY\" | friction add --stdin --source claude-code --json",
      ],
      {
        cwd: workingDirectory,
        env: childEnvironment({
          ...environment,
          FRICTION_TEST_BODY: gitBashBody,
        }),
      },
    );
    assert.equal(captured.stdout.includes(gitBashBody), false);
    assert.equal(JSON.parse(captured.stdout).ok, true);
    expectedBodies.push(gitBashBody);
  }
  const version = await runInstalled(["--version"], { cwd: workingDirectory });
  assert.equal(version.stdout.trim(), packageVersion);
  const help = await runInstalled(["--help"], { cwd: workingDirectory });
  assert.match(help.stdout, /add\s+Record one screened observation/);
  const setupHelp = await runInstalled(["setup", "--help"], { cwd: workingDirectory });
  assert.match(setupHelp.stdout, /--apply/);
  assert.match(setupHelp.stdout, /[Pp]review/);
  assert.match(setupHelp.stdout, /setup --list/);
  const setupList = JSON.parse(
    (await runInstalled(["setup", "--list", "--json"], {
      cwd: workingDirectory,
    })).stdout,
  );
  assert.equal(setupList.data.integrations.length, 10);
  const schemaEnvelope = JSON.parse(
    (await runInstalled(["schema"], { cwd: workingDirectory })).stdout,
  );
  const schema = schemaEnvelope.data;
  assert.equal(schema.contractVersion, 2);
  assert.equal(schema.commands.publish.effects.writesRepository, true);
  assert.equal(schema.commands.setup.effects.previewDefault, true);
  assert.equal(schema.events.reopened.fields.includes("verification"), false);
  assert.equal(schema.environment.includes("CODEX_HOME"), true);
  assert.equal(schema.byteLimits.body, 4_096);
  assert.equal(schema.errors.io_error.message, "An I/O operation failed.");
  assert.equal(schema.errors.io_error.retryable, false);
  assert.equal(schema.platforms.win32.privateStore, "%LOCALAPPDATA%\\friction");
  assert.equal(schema.platforms.win32.requiresAclVerification, true);
  assert.equal(schema.windows.pathRestrictions.reparsePoints, false);
  assert.equal(schema.sourceIdentifiers.pattern, "^[a-z0-9]+(?:-[a-z0-9]+)*$");
  assert.equal(schema.sourceIdentifiers.maximumUtf8Bytes, 64);
  assert.equal(schema.integrations.length, 10);
  assert.equal(
    schema.integrations.some((entry) => entry.id === "openclaw"),
    true,
  );
  assert.equal(schema.environment.includes("PATHEXT"), true);
  const body = expectedBodies[0];
  const added = await runInstalled(
    ["add", "--stdin", "--source", "package-smoke-agent", "--json"],
    { cwd: workingDirectory, input: `${body}\n` },
  );
  assert.equal(added.stdout.includes(body), false);
  assert.equal(JSON.parse(added.stdout).ok, true);
  const listed = await runInstalled(["list", "--status", "all", "--json"], {
    cwd: workingDirectory,
  });
  const listEnvelope = JSON.parse(listed.stdout);
  assert.equal(listEnvelope.ok, true);
  assert.equal(listEnvelope.data.count, expectedBodies.length);
  assert.deepEqual(
    new Set(listEnvelope.data.records.map((record) => record.body)),
    new Set(expectedBodies),
  );
  const doctor = JSON.parse(
    (await runInstalled(["doctor", "--json"], { cwd: workingDirectory })).stdout,
  );
  assert.equal(doctor.ok, true);
  console.log("Package smoke passed: assets, command shim, Unicode capture, list, and doctor.");
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
