import {
  screenedTextFromRedactor,
  type ScreenedText,
} from "./screened-text.js";

export const REDACTION_RULESET_VERSION = 1;

export type RedactionResult = {
  text: ScreenedText;
  replacementCount: number;
  rulesetVersion: typeof REDACTION_RULESET_VERSION;
};

type RedactionRule = {
  pattern: RegExp;
  replacement: string;
};

// Words that name a secret outright. `key` on its own is too common in prose and code
// ("sort key: createdAt", "key={item.id}"), so it only counts when the value looks
// generated; see weakKeywordRule.
const strongKeyword =
  "(?:api[_-]?key|private[_-]?key|access[_-]?key|token|secret|password|passwd)";
const keywordName = (keyword: string): string =>
  `\\b(?:[A-Za-z0-9]+[_-])*${keyword}(?:[_-][A-Za-z0-9]+)*`;
// An optional closing quote lets JSON-style `"password": "x"` match like `password=x`.
const assignment = `["']?[ \\t]*(?:=|:)[ \\t]*`;
const assignedValue = `(?:"[^"\\r\\n]*"|'[^'\\r\\n]*'|[^\\s,;]+)`;
const generatedValue =
  `(?:"(?=[^"\\r\\n]*\\d)[A-Za-z0-9+/_=.-]{16,}"|'(?=[^'\\r\\n]*\\d)[A-Za-z0-9+/_=.-]{16,}'|(?=[A-Za-z0-9+/_=.-]*\\d)[A-Za-z0-9+/_=.-]{16,})`;

const rules: readonly RedactionRule[] = [
  {
    // A block with no END line is redacted to the end of the text.
    pattern:
      /-----BEGIN ((?:(?:RSA|EC|OPENSSH|DSA|ENCRYPTED|PGP) )?PRIVATE KEY(?: BLOCK)?)-----[\s\S]*?(?:-----END \1-----|$)/g,
    replacement: "[REDACTED:PRIVATE_KEY]",
  },
  {
    // A header carries a scheme plus credential, or one long generated value. Prose such
    // as "authorization: required for this route" stays readable.
    pattern:
      /\bAuthorization\b["']?[ \t]*[:=][ \t]*["']?(?:(?:Bearer|Basic|Token|Digest|Negotiate|ApiKey|AWS4-HMAC-SHA256)[ \t]+[^\s"']+|(?=[^\s"',;]*\d)[^\s"',;]{12,})/gi,
    replacement: "[REDACTED:AUTHORIZATION]",
  },
  {
    // Only a name=value payload is a cookie; "cookie: the session expired" is prose.
    pattern:
      /\b(?:Set-)?Cookie\b["']?[ \t]*[:=][ \t]*["']?[^\s=;:"']+=[^\r\n"']+/gi,
    replacement: "[REDACTED:COOKIE]",
  },
  {
    // user:password@ (the password may itself contain @), or a lone token of 8+ characters.
    pattern:
      /\b[a-z][a-z0-9+.-]*:\/\/(?:[^\s/?#@]*:[^\s/?#]*|[^\s/?#@:]{8,})@/gi,
    replacement: "[REDACTED:URL_CREDENTIAL]",
  },
  {
    pattern: new RegExp(
      `${keywordName(strongKeyword)}${assignment}${assignedValue}`,
      "gi",
    ),
    replacement: "[REDACTED:SECRET]",
  },
  {
    pattern: new RegExp(`${keywordName("key")}${assignment}${generatedValue}`, "gi"),
    replacement: "[REDACTED:SECRET]",
  },
  {
    // Command-line form: --token VALUE, --api-key=VALUE.
    pattern: new RegExp(
      `--(?:[a-z0-9]+-)*${strongKeyword}(?:-[a-z0-9]+)*(?:=|[ \\t]+)(?!-)${assignedValue}`,
      "gi",
    ),
    replacement: "[REDACTED:SECRET]",
  },
  {
    // Recognisable issued credentials. `sk-` needs one unbroken run of 20 characters, so
    // hyphenated class names such as sk-spinner-three-bounce-wrapper are left alone.
    pattern:
      /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,}|npm_[A-Za-z0-9]{30,}|sk-(?=[A-Za-z0-9_-]*[A-Za-z0-9_]{20})[A-Za-z0-9_-]{20,}|[sr]k_(?:live|test)_[A-Za-z0-9]{16,}|xox[a-z]-[A-Za-z0-9-]{10,}|A[KS]IA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})/g,
    replacement: "[REDACTED:CREDENTIAL]",
  },
];

export function redact(value: string): RedactionResult {
  let text = value;
  let replacementCount = 0;

  for (const rule of rules) {
    text = text.replace(rule.pattern, () => {
      replacementCount += 1;
      return rule.replacement;
    });
  }

  return {
    text: screenedTextFromRedactor(text),
    replacementCount,
    rulesetVersion: REDACTION_RULESET_VERSION,
  };
}
