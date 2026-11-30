import { unlink } from "node:fs/promises";
import path from "node:path";

import { FrictionFailure } from "../domain/failures.js";
import { readRegularFileSafely } from "../platform/safe-file.js";
import {
  loadEvents,
  type LoadedEvent,
} from "../storage/load-events.js";
import { resolveFrictionPaths } from "../storage/paths.js";
import { foldEvents } from "./fold.js";

export type PurgeReceipt = {
  observationId: string;
  eventCount: number;
  applied: boolean;
};

function matchingEvents(
  events: readonly LoadedEvent[],
  observationId: string,
): LoadedEvent[] {
  return events.filter((entry) => entry.event.observationId === observationId);
}

async function assertUnchanged(
  eventsDirectory: string,
  expected: readonly LoadedEvent[],
): Promise<void> {
  for (const entry of expected) {
    const eventPath = path.join(eventsDirectory, entry.fileName);
    let read;

    try {
      read = await readRegularFileSafely(
        eventsDirectory,
        eventPath,
        entry.bytes.length,
        { verifiedDirectory: true },
      );
    } catch {
      throw new FrictionFailure("output_conflict");
    }

    if (
      !read.exists ||
      read.bytes === null ||
      !read.bytes.equals(entry.bytes)
    ) {
      throw new FrictionFailure("output_conflict");
    }
  }
}

export async function purgeObservation(
  observationId: string,
  apply: boolean,
): Promise<PurgeReceipt> {
  if (!/^fr_[0-9a-f]{32}$/.test(observationId)) {
    throw new FrictionFailure("invalid_input");
  }

  const paths = resolveFrictionPaths();
  const loaded = await loadEvents(paths);
  const folded = foldEvents(loaded.events.map((entry) => entry.event));
  const matches = matchingEvents(loaded.events, observationId);

  if (loaded.findings.length > 0 || folded.findings.length > 0) {
    throw new FrictionFailure("corrupt_store");
  }

  const record = folded.records.find(
    (candidate) => candidate.observation.observationId === observationId,
  );

  if (record === undefined) {
    throw new FrictionFailure("not_found");
  }

  if (apply) {
    const current = await loadEvents(paths);
    const currentFolded = foldEvents(current.events.map((entry) => entry.event));
    const currentMatches = matchingEvents(current.events, observationId);

    if (
      current.findings.length > 0 ||
      currentFolded.findings.length > 0
    ) {
      throw new FrictionFailure("corrupt_store");
    }

    if (
      currentMatches.length !== matches.length ||
      currentMatches.some((entry, index) => {
        const expected = matches[index];
        return expected === undefined ||
          entry.fileName !== expected.fileName ||
          !entry.bytes.equals(expected.bytes);
      })
    ) {
      throw new FrictionFailure("output_conflict");
    }

    await assertUnchanged(paths.events, currentMatches);

    try {
      // Lifecycle events go first: if the run is interrupted, what is left is still a
      // valid observation that can be purged again, never an orphaned resolution.
      const deletionOrder = [
        ...currentMatches.filter((entry) => entry.event.eventType !== "observation"),
        ...currentMatches.filter((entry) => entry.event.eventType === "observation"),
      ];

      for (const entry of deletionOrder) {
        await assertUnchanged(paths.events, [entry]);
        await unlink(path.join(paths.events, entry.fileName));
      }
    } catch {
      throw new FrictionFailure("io_error");
    }
  }

  return {
    observationId,
    eventCount: matches.length,
    applied: apply,
  };
}
