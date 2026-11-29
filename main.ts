// Fastest Top-10 Word Counter — main.ts
//
// Reads one text file from /input/<id>.in and writes the 10 most frequent
// words with their counts to /output/<id>.out. One run per test case.
//
// A word is a maximal run of ASCII letters (a-z, A-Z); every other byte
// separates words. Words compare case-insensitively and print in lower
// case. Lines are "word count", sorted by count descending, ties broken
// by the word in byte order ascending.
//
// Speed notes: the scan is done by the regex engine (native C++), driven
// with exec() in a loop so no giant match array is ever built. Each word
// is lowercased on its own (V8 returns the same string when nothing needs
// changing, so the common all-lowercase word costs no allocation). Counts
// live in a Map. The top 10 are kept in a tiny sorted array, so the
// 250,000 distinct words of the biggest hidden test never get a full
// sort — only a 10-element re-sort when a word enters the top 10.
//
// Why reading as UTF-8 text is exactly the byte rule: a multi-byte UTF-8
// sequence never decodes to an ASCII letter, and a lone byte of 128 or
// above becomes U+FFFD, which is not a letter either — so both separate
// words exactly as the byte rule says. toLowerCase is only ever called on
// a match, which is ASCII letters by construction, so a Kelvin sign (whose
// lowercase is "k") can never leak in as a word.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = "/input";
const outputDir = "/output";

// The grader mounts exactly one file in /input.
const inputName = readdirSync(inputDir)[0];
const text = readFileSync(`${inputDir}/${inputName}`, "utf8");

const counts = new Map<string, number>();
const wordRe = /[A-Za-z]+/g;
let match: RegExpExecArray | null;
while ((match = wordRe.exec(text)) !== null) {
  const word = match[0].toLowerCase();
  counts.set(word, (counts.get(word) || 0) + 1);
}

// Best first: count descending, word ascending.
function byRank(a: [string, number], b: [string, number]): number {
  if (a[1] !== b[1]) return b[1] - a[1];
  return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
}

const top: [string, number][] = [];
for (const entry of counts) {
  if (top.length < 10) {
    top.push(entry);
    if (top.length === 10) top.sort(byRank);
    continue;
  }
  const worst = top[9];
  if (entry[1] > worst[1] || (entry[1] === worst[1] && entry[0] < worst[0])) {
    top[9] = entry;
    top.sort(byRank);
  }
}
if (top.length < 10) top.sort(byRank);

const out = top.map(([word, count]) => `${word} ${count}\n`).join("");
writeFileSync(`${outputDir}/${inputName.replace(/\.in$/, ".out")}`, out);
