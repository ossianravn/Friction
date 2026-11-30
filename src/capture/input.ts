import type { Readable } from "node:stream";

import {
  isArea,
  isImpact,
  isSource,
  type Area,
  type Impact,
  type Source,
} from "../domain/events.js";
import { FrictionFailure, type FailureReason } from "../domain/failures.js";
import { BODY_MAX_BYTES, MODEL_MAX_BYTES } from "../domain/limits.js";

export type RawCaptureInput = {
  body: string;
  source: string | undefined;
  model: string | undefined;
  area: string | undefined;
  impacts: string[];
};

export type ValidCaptureInput = {
  body: string;
  source: Source;
  model: string | null;
  area: Area | null;
  impacts: Impact[];
};

function byteLength(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

function validateAuthoredText(
  value: string,
  maximumBytes: number,
  reasons: { tooLarge: FailureReason; empty: FailureReason; invalid: FailureReason },
): string {
  if (value.includes("\0")) {
    throw new FrictionFailure("invalid_input", reasons.invalid);
  }

  // Measure what would be stored, so CRLF input and padding do not count against the limit.
  const normalized = value.replaceAll("\r\n", "\n").trim();

  if (normalized.length === 0) {
    throw new FrictionFailure("invalid_input", reasons.empty);
  }

  if (byteLength(normalized) > maximumBytes) {
    throw new FrictionFailure("invalid_input", reasons.tooLarge);
  }

  return normalized;
}

export function validateCaptureInput(input: RawCaptureInput): ValidCaptureInput {
  const source = input.source ?? "manual";

  if (!isSource(source)) {
    throw new FrictionFailure("invalid_input", "source_invalid");
  }

  if (input.area !== undefined && !isArea(input.area)) {
    throw new FrictionFailure("invalid_input", "area_invalid");
  }

  if (input.impacts.some((impact) => !isImpact(impact))) {
    throw new FrictionFailure("invalid_input", "impact_invalid");
  }

  const uniqueImpacts = [...new Set(input.impacts)] as Impact[];

  return {
    body: validateAuthoredText(input.body, BODY_MAX_BYTES, {
      tooLarge: "body_too_large",
      empty: "body_empty",
      invalid: "body_invalid",
    }),
    source,
    model:
      input.model === undefined
        ? null
        : validateAuthoredText(input.model, MODEL_MAX_BYTES, {
            tooLarge: "model_invalid",
            empty: "model_invalid",
            invalid: "model_invalid",
          }),
    area: input.area ?? null,
    impacts: uniqueImpacts,
  };
}

// Room for CRLF line endings and padding, which are removed before the limit applies.
const STDIN_MAX_BYTES = BODY_MAX_BYTES * 2;

export async function readStdinBody(stream: Readable): Promise<string> {
  const chunks: Buffer[] = [];
  let bytesRead = 0;

  for await (const chunk of stream) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    const remaining = STDIN_MAX_BYTES + 1 - bytesRead;

    if (remaining > 0) {
      chunks.push(bytes.subarray(0, remaining));
      bytesRead += Math.min(bytes.length, remaining);
    }

    if (bytes.length > remaining || bytesRead > STDIN_MAX_BYTES) {
      stream.destroy();
      throw new FrictionFailure("invalid_input", "body_too_large");
    }
  }

  try {
    // Text in another encoding would be stored as replacement characters; refuse it instead.
    return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
  } catch {
    throw new FrictionFailure("invalid_input", "body_not_utf8");
  }
}
