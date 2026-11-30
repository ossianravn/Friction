// node:util.parseArgs rejects `--note "- fixed"` because the value looks like an option.
// Authored text may start with a dash, so such a value is attached as `--note=<value>`
// first. If the next token is one of the command's own options, the value really is
// missing and parseArgs reports that as before.
export function attachDashValues(
  arguments_: readonly string[],
  freeTextOptions: readonly string[],
  commandOptions: readonly string[],
): string[] {
  const attached: string[] = [];

  for (let index = 0; index < arguments_.length; index += 1) {
    const current = arguments_[index]!;
    const next = arguments_[index + 1];

    if (current === "--") {
      attached.push(...arguments_.slice(index));
      break;
    }

    if (
      freeTextOptions.includes(current) &&
      next !== undefined &&
      next.startsWith("-") &&
      !commandOptions.includes(next.split("=", 1)[0]!)
    ) {
      attached.push(`${current}=${next}`);
      index += 1;
    } else {
      attached.push(current);
    }
  }

  return attached;
}
