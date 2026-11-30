import path from "node:path";

import { isFrictionEvent } from "../domain/event-validation.js";
import type { FrictionEvent } from "../domain/events.js";
import { FrictionFailure } from "../domain/failures.js";
import { installPrivateFileExclusively } from "../platform/fs.js";
import { createEventId } from "../platform/ids.js";
import type { FrictionPaths } from "./paths.js";
import { ensureEventStore } from "./private-store.js";

function serialize(event: FrictionEvent): Uint8Array {
  if (!isFrictionEvent(event)) {
    throw new FrictionFailure("safety_failure");
  }

  return Buffer.from(`${JSON.stringify(event, null, 2)}\n`, "utf8");
}

/**
 * Installs an event under exactly the id it carries. Returns false when that file already
 * exists, which is how two processes making the same change find out that one of them won.
 */
export async function writeEventIfAbsent(
  paths: FrictionPaths,
  event: FrictionEvent,
): Promise<boolean> {
  try {
    await ensureEventStore(paths);
    const result = await installPrivateFileExclusively(
      paths.temporary,
      path.join(paths.events, `${event.eventId}.json`),
      serialize(event),
    );
    return result === "installed";
  } catch (error) {
    if (error instanceof FrictionFailure) {
      throw error;
    }

    throw new FrictionFailure("io_error");
  }
}

export async function writeEvent(
  paths: FrictionPaths,
  event: FrictionEvent,
  nextEventId: () => string = createEventId,
): Promise<FrictionEvent> {
  try {
    await ensureEventStore(paths);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidate =
        attempt === 0 ? event : { ...event, eventId: nextEventId() };
      const finalPath = path.join(paths.events, `${candidate.eventId}.json`);
      const result = await installPrivateFileExclusively(
        paths.temporary,
        finalPath,
        serialize(candidate),
      );

      if (result === "installed") {
        return candidate;
      }
    }
  } catch (error) {
    if (error instanceof FrictionFailure) {
      throw error;
    }

    throw new FrictionFailure("io_error");
  }

  throw new FrictionFailure("io_error");
}
