import { mkdir } from "node:fs/promises";
import path from "node:path";

import { FrictionFailure } from "../domain/failures.js";
import {
  allFileCapabilitiesAvailable,
  probeFileCapabilities,
} from "../platform/file-capabilities.js";
import { resolveRuntimePlatform } from "../platform/runtime-platform.js";
import {
  securePrivateFile,
  verifyPrivateFile,
  type WindowsAclResult,
} from "../platform/windows/acl.js";
import { inspectWindowsPathComponents } from "../platform/windows/reparse.js";
import {
  rejectSymlinkedHome,
  rejectUnsafeStoreDirectory,
  storeDirectoryExists,
  type FrictionPaths,
} from "./paths.js";
import {
  ensureWindowsStore,
  verifyWindowsStoreForRead,
} from "./windows-store.js";

function requireSafeAcl(result: WindowsAclResult): void {
  if (!result.ok) {
    throw new FrictionFailure("safety_failure");
  }
}

async function ensurePosixStore(
  paths: FrictionPaths,
  childDirectories: readonly string[],
): Promise<void> {
  await rejectSymlinkedHome(paths.home);
  await mkdir(paths.home, { recursive: true, mode: 0o700 });
  await rejectSymlinkedHome(paths.home);
  const versionRoot = path.dirname(paths.events);
  await rejectUnsafeStoreDirectory(versionRoot);
  await mkdir(versionRoot, { recursive: true, mode: 0o700 });
  await rejectUnsafeStoreDirectory(versionRoot);

  for (const directory of childDirectories) {
    await rejectUnsafeStoreDirectory(directory);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await rejectUnsafeStoreDirectory(directory);
  }
}

export async function ensureEventStore(paths: FrictionPaths): Promise<void> {
  const directories = [paths.events, paths.temporary];

  if (resolveRuntimePlatform() !== "win32") {
    await ensurePosixStore(paths, directories);
    return;
  }

  // An existing, verified store has already proven these primitives on this volume.
  if (
    (await ensureWindowsStore(paths, directories)) === "created" &&
    !allFileCapabilitiesAvailable(await probeFileCapabilities(paths.temporary))
  ) {
    throw new FrictionFailure("capability_unavailable");
  }
}

export async function ensureSetupLockStore(paths: FrictionPaths): Promise<void> {
  if (resolveRuntimePlatform() === "win32") {
    await ensureWindowsStore(paths, [paths.setupLocks]);
  } else {
    await ensurePosixStore(paths, [paths.setupLocks]);
  }
}

export async function verifyEventStoreForRead(
  paths: FrictionPaths,
): Promise<boolean> {
  if (resolveRuntimePlatform() === "win32") {
    return verifyWindowsStoreForRead(paths);
  }

  await rejectSymlinkedHome(paths.home);
  await rejectUnsafeStoreDirectory(paths.events);
  return storeDirectoryExists(paths.events);
}

export async function verifyPrivateStoreFile(filePath: string): Promise<void> {
  if (resolveRuntimePlatform() === "win32") {
    await inspectWindowsPathComponents(
      path.win32.parse(filePath).root,
      filePath,
      "file",
    );
    requireSafeAcl(await verifyPrivateFile(filePath));
  }
}

export async function securePrivateStoreFile(filePath: string): Promise<void> {
  if (resolveRuntimePlatform() === "win32") {
    await inspectWindowsPathComponents(
      path.win32.parse(filePath).root,
      filePath,
      "file",
    );
    requireSafeAcl(await securePrivateFile(filePath));
  }
}
