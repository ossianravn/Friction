import { mkdir, readdir, rmdir } from "node:fs/promises";
import path from "node:path";

import { FrictionFailure } from "../domain/failures.js";
import {
  securePrivateDirectory,
  verifyPrivateDirectory,
  type WindowsAclResult,
} from "../platform/windows/acl.js";
import { inspectWindowsPathComponents } from "../platform/windows/reparse.js";
import { inspectWindowsStore } from "../platform/windows/store-guard.js";
import { storeDirectoryExists, type FrictionPaths } from "./paths.js";

function isCode(error: unknown, code: string): boolean {
  return error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === code;
}

function requireSafeAcl(result: WindowsAclResult): void {
  if (!result.ok) {
    throw new FrictionFailure("safety_failure");
  }
}

async function waitForPrivateDirectory(directory: string): Promise<void> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      requireSafeAcl(await verifyPrivateDirectory(directory));
      return;
    } catch (error) {
      if (attempt === 9 || !(error instanceof FrictionFailure)) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }
}

async function ensureWindowsDirectory(directory: string): Promise<void> {
  const volumeRoot = path.win32.parse(directory).root;
  await inspectWindowsPathComponents(
    volumeRoot,
    directory,
    "directory-or-missing",
  );

  if (await storeDirectoryExists(directory)) {
    await waitForPrivateDirectory(directory);
    return;
  }

  try {
    await mkdir(directory);
  } catch (error) {
    if (isCode(error, "EEXIST")) {
      await waitForPrivateDirectory(directory);
      return;
    }

    throw error;
  }

  try {
    await inspectWindowsPathComponents(volumeRoot, directory, "directory");
    // Securing verifies the result in the same launch and throws unless it is private.
    await securePrivateDirectory(directory);
  } catch (error) {
    // Never leave behind a directory this run created but could not make private: later
    // runs only verify existing directories, so it would block the store for good.
    // rmdir removes it only while it is still empty.
    await rmdir(directory).catch(() => undefined);
    throw error;
  }
}

async function assertKnownWindowsLayout(paths: FrictionPaths): Promise<void> {
  const rootEntries = await readdir(paths.home);
  const normalizedRootEntries = rootEntries.map((entry) => entry.toLowerCase());

  if (
    new Set(normalizedRootEntries).size !== normalizedRootEntries.length ||
    normalizedRootEntries.some((entry) => entry !== "v1")
  ) {
    throw new FrictionFailure("safety_failure");
  }

  const versionRoot = path.win32.dirname(paths.events);

  if (!(await storeDirectoryExists(versionRoot))) {
    return;
  }

  const versionEntries = await readdir(versionRoot);
  const known = new Set(["events", "tmp", "setup-locks"]);
  const normalizedVersionEntries = versionEntries.map((entry) => entry.toLowerCase());

  if (
    new Set(normalizedVersionEntries).size !== normalizedVersionEntries.length ||
    normalizedVersionEntries.some((entry) => !known.has(entry))
  ) {
    throw new FrictionFailure("safety_failure");
  }
}

async function createWindowsStore(
  paths: FrictionPaths,
  childDirectories: readonly string[],
): Promise<void> {
  await inspectWindowsPathComponents(
    path.win32.parse(paths.home).root,
    paths.home,
    "directory-or-missing",
  );
  const existingHome = await storeDirectoryExists(paths.home);

  if (existingHome) {
    await waitForPrivateDirectory(paths.home);
    await assertKnownWindowsLayout(paths);
  } else {
    const parent = path.win32.dirname(paths.home);

    if (!(await storeDirectoryExists(parent))) {
      throw new FrictionFailure("configuration_error");
    }

    await ensureWindowsDirectory(paths.home);
  }

  const versionRoot = path.win32.dirname(paths.events);
  await ensureWindowsDirectory(versionRoot);

  for (const directory of childDirectories) {
    await ensureWindowsDirectory(directory);
  }
}

/**
 * The common case: the store already exists. One PowerShell launch confirms that the
 * whole directory chain is still private. Any doubt returns false so the caller falls
 * back to the step-by-step path, which creates what is missing and reports real faults.
 */
async function windowsStoreReady(
  paths: FrictionPaths,
  childDirectories: readonly string[],
): Promise<boolean> {
  try {
    if (!(await storeDirectoryExists(paths.home))) {
      return false;
    }

    const inspection = await inspectWindowsStore(paths.home, [
      paths.home,
      path.win32.dirname(paths.events),
      ...childDirectories,
    ]);

    if (!inspection.present.every(Boolean)) {
      return false;
    }

    await assertKnownWindowsLayout(paths);
    return true;
  } catch {
    return false;
  }
}

/** Returns "created" when any part of the store had to be built or re-verified slowly. */
export async function ensureWindowsStore(
  paths: FrictionPaths,
  childDirectories: readonly string[],
): Promise<"ready" | "created"> {
  if (await windowsStoreReady(paths, childDirectories)) {
    return "ready";
  }

  await createWindowsStore(paths, childDirectories);
  return "created";
}

export async function verifyWindowsStoreForRead(
  paths: FrictionPaths,
): Promise<boolean> {
  if (!(await storeDirectoryExists(paths.home))) {
    return false;
  }

  const inspection = await inspectWindowsStore(paths.home, [
    paths.home,
    path.win32.dirname(paths.events),
    paths.events,
  ]);

  if (!inspection.present[0]) {
    return false;
  }

  await assertKnownWindowsLayout(paths);
  return inspection.present.every(Boolean);
}
