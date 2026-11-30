import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import type { Source } from "../domain/source.js";
import type { CaptureTransport } from "../integrations/types.js";

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));

export type SkillAsset = {
  assetId: string;
  relativePath: string;
  bytes: Buffer;
};

export type SetupAssets = {
  captureShared: string;
  capturePosix: string;
  capturePowerShell: string;
  captureFile: string;
  captureFallback: string;
  fixInSession: string;
  skills: SkillAsset[];
};

/**
 * Capture guidance in both shapes setup can install. `mode` says which one the user
 * asked for; "keep" means no preference, so whatever is already installed stays.
 */
export type InstructionContent = {
  plain: Buffer;
  withFix: Buffer;
  marker: string;
  mode: "on" | "off" | "keep";
};

export function isInstructionContent(
  value: Buffer | InstructionContent,
): value is InstructionContent {
  return !Buffer.isBuffer(value);
}

/** Picks the variant to install, given the bytes currently at the target (if any). */
export function resolveInstruction(
  content: InstructionContent,
  existing: Buffer | null,
): Buffer {
  const enabled = content.mode === "keep"
    ? existing !== null && existing.includes(content.marker)
    : content.mode === "on";
  return enabled ? content.withFix : content.plain;
}

async function readDirectory(
  directory: string,
  relativeDirectory: string = "",
): Promise<SkillAsset[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const assets: SkillAsset[] = [];

  for (const entry of entries.sort((left, right) =>
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
  )) {
    const relativePath = path.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      assets.push(...(await readDirectory(absolutePath, relativePath)));
    } else if (entry.isFile()) {
      assets.push({
        assetId: relativePath.split(path.sep).join("/"),
        relativePath,
        bytes: await readFile(absolutePath),
      });
    }
  }

  return assets;
}

export async function loadSetupAssets(): Promise<SetupAssets> {
  const instructionRoot = path.join(packageRoot, "assets", "instructions");
  const read = (name: string) => readFile(path.join(instructionRoot, name), "utf8");
  const [
    captureShared,
    capturePosix,
    capturePowerShell,
    captureFile,
    captureFallback,
    fixInSession,
  ] = await Promise.all([
    read("capture-shared.md"),
    read("capture-posix.md"),
    read("capture-powershell.md"),
    read("capture-file.md"),
    read("capture-fallback.md"),
    read("fix-in-session.md"),
  ]);
  const skills: SkillAsset[] = [];

  for (const skillName of ["friction-review", "friction-fix"] as const) {
    const skillRoot = path.join(packageRoot, "skills", skillName);
    const files = await readDirectory(skillRoot);

    for (const file of files) {
      skills.push({
        assetId: `${skillName}/${file.assetId}`,
        relativePath: path.join(skillName, file.relativePath),
        bytes: file.bytes,
      });
    }
  }

  return {
    captureShared,
    capturePosix,
    capturePowerShell,
    captureFile,
    captureFallback,
    fixInSession,
    skills,
  };
}

export function fixInSessionMarker(assets: SetupAssets): string {
  return assets.fixInSession.split("\n", 1)[0]!.trim();
}

export function captureInstruction(
  assets: SetupAssets,
  source: Source,
  transport: CaptureTransport,
  mode: InstructionContent["mode"],
): InstructionContent {
  // A shell command can be rejected over quoting; the file form already avoids the shell.
  const command = transport === "file"
    ? captureCommand(assets, source, transport)
    : `${captureCommand(assets, source, transport)}\n\n${assets.captureFallback.trimEnd()}`;
  const plain = assets.captureShared
    .replace("{{COMMAND}}", () => command)
    .replaceAll("{{SOURCE}}", source);

  return {
    plain: Buffer.from(plain, "utf8"),
    withFix: Buffer.from(`${plain}\n${assets.fixInSession}`, "utf8"),
    marker: fixInSessionMarker(assets),
    mode,
  };
}

function captureCommand(
  assets: SetupAssets,
  source: Source,
  transport: CaptureTransport,
): string {
  if (transport === "portable") {
    return [
      "Use the form for the current shell:",
      "",
      "POSIX shells:",
      captureCommand(assets, source, "posix"),
      "",
      "PowerShell:",
      captureCommand(assets, source, "powershell"),
    ].join("\n");
  }

  const template = {
    posix: assets.capturePosix,
    powershell: assets.capturePowerShell,
    file: assets.captureFile,
  }[transport];
  return template.replaceAll("{{SOURCE}}", source).trimEnd();
}

export function genericCaptureSnippet(
  assets: SetupAssets,
  source: Source,
  transport: CaptureTransport,
  mode: InstructionContent["mode"],
): string {
  const guidance = resolveInstruction(
    captureInstruction(assets, source, transport, mode),
    null,
  )
    .toString("utf8")
    .trimEnd();
  const skills = `Skills: ${packagedSkillPaths().join(", ")}`;
  return [
    guidance,
    skills,
    "Runtime: install and run friction in the same environment as the agent.",
  ].join("\n");
}

export function packagedSkillPaths(): string[] {
  return [
    path.join(packageRoot, "skills", "friction-review"),
    path.join(packageRoot, "skills", "friction-fix"),
  ];
}
