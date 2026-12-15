import { parseRulebook } from "./parse.js";

const [cmd, file = "data/rulebook-r1.xlsx"] = process.argv.slice(2);
if (cmd !== "parse") { console.error("usage: tsx src/cli.ts parse <rulebook.xlsx>"); process.exit(1); }
const r = await parseRulebook(file);
console.log(`${r.rowsSeen} rows, ${r.rules.length} rules, ${r.unparsed.length} unparsed`);
for (const u of r.unparsed) console.log(`  ! ${u.sheet} row ${u.row}: ${u.reason}  "${u.text}"`);
