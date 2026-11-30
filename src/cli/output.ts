import {
  failureReasons,
  type FailureCode,
  type FailureReason,
} from "../domain/failures.js";
import type { ImplementedCommand } from "./requests.js";
import { errorRegistry } from "./errors.js";

export type CommandName = ImplementedCommand | "unknown";

export type CliWarning = {
  code:
    | "repository_unavailable"
    | "event_findings"
    | "corpus_findings"
    | "shared_copies"
    | "path_unavailable"
    | "shared_skills_retained";
  message: string;
};

export const repositoryUnavailableWarning: CliWarning = {
  code: "repository_unavailable",
  message: "Repository attribution was unavailable.",
};

type WritableOutput = {
  write(value: string): unknown;
};

export function writeJsonSuccess(
  output: WritableOutput,
  command: ImplementedCommand,
  data: unknown,
  warnings: readonly CliWarning[],
): void {
  output.write(
    `${JSON.stringify({ version: 1, ok: true, command, data, warnings })}\n`,
  );
}

function failureMessage(code: FailureCode, reason: FailureReason | undefined): string {
  const message = errorRegistry[code].message;
  return reason === undefined
    ? message
    : `${message.replace(/\.$/, "")}: ${failureReasons[reason]}.`;
}

export function writeJsonError(
  output: WritableOutput,
  command: CommandName,
  code: FailureCode,
  reason?: FailureReason,
): void {
  const definition = errorRegistry[code];
  output.write(
    `${JSON.stringify({
      version: 1,
      ok: false,
      command,
      error: {
        code,
        message: failureMessage(code, reason),
        retryable: definition.retryable,
      },
      warnings: [],
    })}\n`,
  );
}

export function writeHumanError(
  output: WritableOutput,
  code: FailureCode,
  reason?: FailureReason,
): void {
  output.write(`Error: ${failureMessage(code, reason)}\n`);
}
