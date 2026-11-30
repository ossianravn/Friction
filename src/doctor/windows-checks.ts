import { lstat, readdir } from "node:fs/promises";
import path from "node:path";

import {
  allFileCapabilitiesAvailable,
  probeFileCapabilities,
} from "../platform/file-capabilities.js";
import {
  verifyPrivateDirectory,
  windowsAclBridgeAvailable,
} from "../platform/windows/acl.js";
import { inspectWindowsStore } from "../platform/windows/store-guard.js";
import type { FrictionPaths } from "../storage/paths.js";
import type { DoctorCheck } from "./checks.js";

function isMissing(error: unknown): boolean {
  return error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "ENOENT";
}

async function aclDirectoryCheck(
  name: string,
  target: string,
): Promise<DoctorCheck> {
  try {
    const status = await lstat(target);

    if (status.isSymbolicLink()) {
      return { name, status: "error", message: `${name} is an unsupported reparse path.` };
    }

    if (!status.isDirectory()) {
      return { name, status: "error", message: `${name} is not a directory.` };
    }

    const acl = await verifyPrivateDirectory(target);

    if (!acl.ok) {
      // An empty one is usually left over from a first run that was killed before the
      // directory could be made private. Friction never changes a directory it finds.
      const empty = (await readdir(target)).length === 0;
      return {
        name,
        status: "error",
        message: empty
          ? `${name} does not match the private Windows ACL policy and is empty; delete it and run the command again.`
          : `${name} does not match the private Windows ACL policy.`,
      };
    }

    return { name, status: "ok", message: `${name} Windows ACL is private.` };
  } catch (error) {
    return isMissing(error)
      ? { name, status: "ok", message: `${name} does not exist yet.` }
      : { name, status: "error", message: `${name} ACL is not verifiable.` };
  }
}

// Everyday commands trust the private directory ACL that event files inherit. Doctor is
// where each file's own ACL is audited, in one PowerShell launch for the whole store.
async function eventFileAclCheck(paths: FrictionPaths): Promise<DoctorCheck | null> {
  const name = "event-file-acl";

  try {
    const { audit } = await inspectWindowsStore(
      paths.home,
      [paths.events],
      paths.events,
    );

    if (audit === null) {
      return null;
    }

    return audit.unsafeCount === 0
      ? { name, status: "ok", message: `${audit.fileCount} event files keep the private Windows ACL.` }
      : {
          name,
          status: "error",
          message: `${audit.unsafeCount} of ${audit.fileCount} event files do not match the private Windows ACL policy.`,
        };
  } catch {
    return { name, status: "error", message: "Event file ACLs are not verifiable." };
  }
}

export async function windowsPrivateStoreChecks(
  paths: FrictionPaths,
): Promise<{ checks: DoctorCheck[]; safeToRead: boolean }> {
  const bridgeAvailable = await windowsAclBridgeAvailable();
  const checks: DoctorCheck[] = [
    {
      name: "windows-acl-bridge",
      status: bridgeAvailable ? "ok" : "error",
      message: bridgeAvailable
        ? "Windows ACL inspection is available."
        : "Windows ACL inspection is unavailable.",
    },
  ];

  if (!bridgeAvailable) {
    return { checks, safeToRead: false };
  }

  const versionRoot = path.dirname(paths.events);
  const targets = [
    ["home", paths.home],
    ["version-directory", versionRoot],
    ["events-directory", paths.events],
    ["temporary-directory", paths.temporary],
    ["setup-locks-directory", paths.setupLocks],
  ] as const;

  for (const [name, target] of targets) {
    checks.push(await aclDirectoryCheck(name, target));
  }

  const safeToRead = !checks.some((check) => check.status === "error");

  if (safeToRead) {
    const fileAcl = await eventFileAclCheck(paths);

    if (fileAcl !== null) {
      checks.push(fileAcl);
    }

    try {
      const temporary = await lstat(paths.temporary);

      if (temporary.isDirectory()) {
        const capabilities = await probeFileCapabilities(paths.temporary);
        const available = allFileCapabilitiesAvailable(capabilities);
        checks.push({
          name: "windows-filesystem-capabilities",
          status: available ? "ok" : "error",
          message: available
            ? "Required Windows filesystem primitives are available."
            : "Required Windows filesystem primitives are unavailable.",
        });
      }
    } catch (error) {
      if (!isMissing(error)) {
        checks.push({
          name: "windows-filesystem-capabilities",
          status: "error",
          message: "Windows filesystem capabilities are not verifiable.",
        });
      }
    }
  }

  // A finding about one file's own ACL is reported, but the directory ACL is what gates
  // reading, so doctor still goes on to check the events themselves.
  return {
    checks,
    safeToRead: !checks.some(
      (check) => check.status === "error" && check.name !== "event-file-acl",
    ),
  };
}
