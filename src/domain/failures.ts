export const failureCodes = [
  "internal_error",
  "io_error",
  "invalid_input",
  "configuration_error",
  "capability_unavailable",
  "not_found",
  "setup_conflict",
  "output_conflict",
  "publish_conflict",
  "safety_failure",
  "unsupported_platform",
  "corrupt_store",
] as const;

export type FailureCode = (typeof failureCodes)[number];

// Fixed sentences only: a reason never contains anything the caller supplied.
export const failureReasons = {
  body_too_large: "the note is larger than 4,096 bytes; shorten it and record it again",
  body_empty: "the note is empty",
  body_invalid: "the note contains a NUL character",
  body_not_utf8: "the note is not valid UTF-8 text",
  source_invalid: "--source must be a short lowercase identifier such as claude-code",
  model_invalid: "--model is empty, too long, or contains a NUL character",
  area_invalid: "--area is not one of the supported areas; omit it if unsure",
  impact_invalid: "--impact is not one of the supported impacts; omit it if unsure",
  id_invalid: "an observation id is fr_ followed by 32 lowercase hex characters",
  usage: "unknown command, option, or argument; run the command with --help",
} as const;

export type FailureReason = keyof typeof failureReasons;

export class FrictionFailure extends Error {
  override readonly name = "FrictionFailure";

  constructor(
    readonly code: FailureCode,
    readonly reason?: FailureReason,
  ) {
    super(code);
  }
}
