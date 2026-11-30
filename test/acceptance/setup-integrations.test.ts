import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { envelope, makeAcceptanceFixture } from "../support/acceptance.js";
import { runFriction, runGit } from "../support/process.js";

// The restricted PATH below hides the friction command, but repository-scope setup still
// has to find Git, which Windows does not keep in System32.
function windowsGitDirectory(): string {
  const lookup = spawnSync("where", ["git"], { encoding: "utf8" });
  return path.dirname(lookup.stdout.split(/\r?\n/)[0]!.trim());
}

test("local adapters honor native precedence, partial setup, and shared-skill ownership", async () => {
  const context = await makeAcceptanceFixture("friction-integrations-");
  await runGit(context.work, ["init", "--quiet"]);
  const userHome = path.join(context.root, "user");
  const codexHome = path.join(context.root, "codex-home");
  await mkdir(userHome);
  await mkdir(codexHome);
  const environment = {
    HOME: userHome,
    USERPROFILE: userHome,
    CODEX_HOME: codexHome,
    PATH: process.platform === "win32"
      ? `C:\\Windows\\System32;${windowsGitDirectory()}`
      : "/usr/bin:/bin",
  };

  // CLAUDE_CONFIG_DIR replaces ~/.claude for user-level rules and skills.
  const claudePreview = envelope(await runFriction({
    arguments: ["setup", "claude-code", "--json"],
    cwd: context.work,
    home: context.home,
    environment: {
      ...environment,
      CLAUDE_CONFIG_DIR: path.join(context.root, "claude-config"),
    },
  }));
  const claudeTargets = (
    claudePreview.data["mutations"] as Array<{ path: string }>
  ).map((mutation) => mutation.path);
  assert.equal(claudeTargets.length > 0, true);
  assert.equal(
    claudeTargets.every(
      (target) =>
        target.includes(`${path.sep}claude-config${path.sep}`) &&
        !target.includes(".claude"),
    ),
    true,
  );

  const codexApply = envelope(await runFriction({
    arguments: ["setup", "codex", "--apply", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  }));
  assert.equal(codexApply.data["ready"], false);
  assert.match(
    await readFile(path.join(codexHome, "AGENTS.md"), "utf8"),
    /--source codex/,
  );
  const sharedSkill = path.join(
    userHome,
    ".agents",
    "skills",
    "friction-review",
    "SKILL.md",
  );
  await stat(sharedSkill);

  const codexUndo = envelope(await runFriction({
    arguments: ["setup", "codex", "--undo", "--apply", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  }));
  assert.equal(
    codexUndo.warnings.some(
      (warning) => warning["code"] === "shared_skills_retained",
    ),
    true,
  );
  await stat(sharedSkill);

  const skillsUndo = await runFriction({
    arguments: ["setup", "skills", "--undo", "--apply", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  });
  assert.equal(skillsUndo.code, 0);
  await assert.rejects(stat(sharedSkill));

  const claude = await runFriction({
    arguments: ["setup", "claude-code", "--apply", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  });
  assert.equal(claude.code, 0);
  // Claude Code writes the note with its file tool; no shell parses the note text.
  const claudeRule = await readFile(
    path.join(userHome, ".claude", "rules", "friction.md"),
    "utf8",
  );
  assert.match(claudeRule, /friction add --stdin --source claude-code < "<note file>"/);
  assert.equal(claudeRule.includes("<<"), false);
  assert.equal(claudeRule.includes("If the shell rejects"), false);

  const fallbackPath = path.join(userHome, ".claude", "CLAUDE.md");
  await writeFile(fallbackPath, "# Existing OpenCode fallback\n");
  const openCode = envelope(await runFriction({
    arguments: ["setup", "opencode", "--apply", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  }));
  assert.equal(openCode.data["ready"], false);
  assert.equal(
    (openCode.data["coverage"] as Record<string, unknown>)["capture"],
    "manual",
  );
  assert.equal((openCode.data["manualSteps"] as unknown[]).length, 1);
  await assert.rejects(
    stat(path.join(userHome, ".config", "opencode", "AGENTS.md")),
  );
  assert.equal(
    await readFile(fallbackPath, "utf8"),
    "# Existing OpenCode fallback\n",
  );
  await stat(sharedSkill);

  const override = path.join(context.work, "AGENTS.override.md");
  await writeFile(override, "# Existing Pi override\n");
  const pi = await runFriction({
    arguments: ["setup", "pi", "--scope", "repo", "--apply", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  });
  assert.equal(pi.code, 0);
  assert.equal(await readFile(override, "utf8"), "# Existing Pi override\n");
  assert.match(
    await readFile(path.join(context.work, "AGENTS.md"), "utf8"),
    /--source generic/,
  );

  const warp = envelope(await runFriction({
    arguments: ["setup", "warp", "--json"],
    cwd: context.work,
    home: context.home,
    environment,
  }));
  assert.equal(warp.data["ready"], false);
  assert.equal(
    (warp.data["coverage"] as Record<string, unknown>)["capture"],
    "manual",
  );
  assert.match(
    (warp.data["manualSteps"] as string[])[0]!,
    /Settings > AI > Knowledge > Manage Rules/,
  );
});
