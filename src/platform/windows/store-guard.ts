import path from "node:path";

import { FrictionFailure } from "../../domain/failures.js";
import { assertSafeWindowsPrivateHome } from "./path-policy.js";
import { runEncodedWindowsPowerShell } from "./powershell.js";
import { componentPaths, isInspection } from "./reparse.js";
import { windowsStoreScript } from "./store-script.js";

export type WindowsStoreAudit = {
  fileCount: number;
  unsafeCount: number;
};

export type WindowsStoreInspection = {
  /** One flag per requested directory, in order: false means it does not exist yet. */
  present: boolean[];
  audit: WindowsStoreAudit | null;
};

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function parseAudit(value: unknown): WindowsStoreAudit | null {
  if (value === null || value === undefined) {
    return null;
  }

  const record = value as Record<string, unknown>;

  if (
    typeof value !== "object" ||
    !isCount(record["fileCount"]) ||
    !isCount(record["unsafeCount"])
  ) {
    throw new FrictionFailure("safety_failure");
  }

  return { fileCount: record["fileCount"], unsafeCount: record["unsafeCount"] };
}

/**
 * Verifies the private store in a single PowerShell launch. Every ancestor of the home
 * must be a plain directory, and every listed store directory must be either missing or
 * a plain directory with the private ACL. Files are not inspected one by one: they
 * inherit the directory ACL, which is what keeps other accounts out. Pass
 * `auditDirectory` to also count files whose own ACL was broadened afterwards.
 */
export async function inspectWindowsStore(
  homeValue: string,
  directoryValues: readonly string[],
  auditDirectory?: string,
): Promise<WindowsStoreInspection> {
  const home = assertSafeWindowsPrivateHome(homeValue);
  const directories = directoryValues.map(assertSafeWindowsPrivateHome);
  const ancestors = componentPaths(
    path.win32.parse(home).root,
    path.win32.dirname(home),
  );
  const output = await runEncodedWindowsPowerShell(windowsStoreScript, {
    FRICTION_WINDOWS_PATH_COMPONENTS: JSON.stringify(ancestors),
    FRICTION_WINDOWS_STORE_DIRECTORIES: JSON.stringify(directories),
    ...(auditDirectory === undefined
      ? {}
      : { FRICTION_WINDOWS_AUDIT_DIRECTORY: assertSafeWindowsPrivateHome(auditDirectory) }),
  });
  let value: unknown;

  try {
    value = JSON.parse(output.trim());
  } catch {
    throw new FrictionFailure("safety_failure");
  }

  const record = (value ?? {}) as Record<string, unknown>;
  const ancestorItems = record["ancestors"];
  const directoryItems = record["directories"];

  if (
    !Array.isArray(ancestorItems) ||
    ancestorItems.length !== ancestors.length ||
    !ancestorItems.every(isInspection) ||
    ancestorItems.some((item) => item.kind !== "directory" || item.reparsePoint) ||
    !Array.isArray(directoryItems) ||
    directoryItems.length !== directories.length ||
    !directoryItems.every(isInspection)
  ) {
    throw new FrictionFailure("safety_failure");
  }

  const present = directoryItems.map((item) => {
    if (item.kind === "missing") {
      return false;
    }

    if (
      item.kind !== "directory" ||
      item.reparsePoint ||
      (item as Record<string, unknown>)["private"] !== true
    ) {
      throw new FrictionFailure("safety_failure");
    }

    return true;
  });

  return { present, audit: parseAudit(record["audit"]) };
}
