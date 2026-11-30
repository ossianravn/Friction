import { FrictionFailure } from "../domain/failures.js";

const startMarker = "<!-- friction:managed:start v1 -->";
const endMarker = "<!-- friction:managed:end v1 -->";

// The block is spliced into the user's own instruction file as text. A file in another
// encoding (UTF-16 from Windows PowerShell 5 redirection, a legacy code page) would be
// corrupted by that round trip, so it is reported as a conflict instead of rewritten.
function decodeUtf8(bytes: Buffer): string {
  let text: string;

  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new FrictionFailure("setup_conflict");
  }

  if (text.includes("\0")) {
    throw new FrictionFailure("setup_conflict");
  }

  return text;
}

function newlineFor(bytes: Buffer): "\n" | "\r\n" {
  return bytes.includes(Buffer.from("\r\n")) ? "\r\n" : "\n";
}

function markerRange(text: string): { start: number; end: number } | null {
  const starts = [...text.matchAll(new RegExp(startMarker, "g"))];
  const ends = [...text.matchAll(new RegExp(endMarker, "g"))];

  if (starts.length === 0 && ends.length === 0) {
    return null;
  }

  if (starts.length !== 1 || ends.length !== 1) {
    throw new FrictionFailure("setup_conflict");
  }

  let start = starts[0]!.index;
  let end = ends[0]!.index + endMarker.length;

  if (ends[0]!.index < start) {
    throw new FrictionFailure("setup_conflict");
  }

  if (text.slice(start - 2, start) === "\r\n") {
    start -= 2;
  } else if (text[start - 1] === "\n") {
    start -= 1;
  }

  if (text.slice(end, end + 2) === "\r\n") {
    end += 2;
  } else if (text[end] === "\n") {
    end += 1;
  }

  return { start, end };
}

function block(content: Buffer, newline: "\n" | "\r\n"): string {
  const normalized = content
    .toString("utf8")
    .replaceAll("\r\n", "\n")
    .replaceAll("\n", newline)
    .replace(/[\r\n]+$/, "");
  return `${startMarker}${newline}${normalized}${newline}${endMarker}${newline}`;
}

function appendBlock(text: string, managed: string, newline: "\n" | "\r\n"): string {
  return text.length === 0 ? managed : `${text}${newline}${managed}`;
}

export function applyManagedBlock(original: Buffer, content: Buffer): Buffer {
  const newline = newlineFor(original);
  const text = decodeUtf8(original);
  const range = markerRange(text);
  const managed = block(content, newline);
  const unrelated = range === null
    ? text
    : `${text.slice(0, range.start)}${text.slice(range.end)}`;
  return Buffer.from(appendBlock(unrelated, managed, newline), "utf8");
}

export function removeManagedBlock(original: Buffer): Buffer | null {
  const text = decodeUtf8(original);
  const range = markerRange(text);

  if (range === null) {
    return null;
  }

  return Buffer.from(`${text.slice(0, range.start)}${text.slice(range.end)}`, "utf8");
}
