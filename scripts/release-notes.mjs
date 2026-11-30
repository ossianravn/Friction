// Prints the CHANGELOG.md section for one version, for use as GitHub release notes.
// Usage: node scripts/release-notes.mjs [version]   (defaults to package.json's version)
// Exits non-zero when the section is missing or empty, so a release cannot ship without
// a changelog entry.
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const packageJson = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
const version = process.argv[2] ?? packageJson.version;
const changelog = (await readFile(new URL("CHANGELOG.md", root), "utf8")).replace(/\r\n/g, "\n");

const lines = changelog.split("\n");
const start = lines.findIndex((line) => line.startsWith(`## ${version} `));

if (start === -1) {
  console.error(`CHANGELOG.md has no "## ${version} - <date>" section.`);
  process.exit(1);
}

const rest = lines.slice(start + 1);
const end = rest.findIndex((line) => line.startsWith("## "));
// GitHub release bodies turn every newline into a line break, so join the changelog's
// hard-wrapped continuation lines back onto their bullet or paragraph.
const joined = [];
for (const line of end === -1 ? rest : rest.slice(0, end)) {
  const previous = joined.at(-1);
  const continues = line.trim() !== "" && !line.startsWith("- ") && previous;
  if (continues) {
    joined[joined.length - 1] = `${previous} ${line.trim()}`;
  } else {
    joined.push(line);
  }
}
const body = joined.join("\n").trim();

if (body.length === 0) {
  console.error(`The CHANGELOG.md section for ${version} is empty.`);
  process.exit(1);
}

process.stdout.write(`${body}\n`);
