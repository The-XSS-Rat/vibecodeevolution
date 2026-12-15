# spec-drift

Keeps a test suite in step with a huge Excel spec that keeps changing, release after release, without warning and without anyone to ask.

The domain is a **made-up theme park** ("Lantern Bay"): tickets, combos, discounts and ride rules in one big spreadsheet, half in Dutch, half in English.

## What works now (phase 1, started)

- Generator for a deterministic release-1 rulebook with planted bad rows: `npm run rulebook`
- Parser: Excel rows into typed rules (zod), Dutch and English headers, stable rule IDs based on what a rule says, not where it sits
- No silent drops: every row is either a rule or listed as unparsed with a reason
- Tests: `npm test`

```
npm install
npm run rulebook
npm run parse      # 37 rows, 35 rules, 2 unparsed (planted)
npm test
```

## Roadmap

1. Parse the rulebook (in progress)
2. Diff the releases: renames, splits, moved rows
3. Find gaps, clashes and spec-vs-app drift; log assumptions
4. Generate Gherkin with a fixed step vocabulary
5. Keep the Playwright suite in step, locators never based on text
6. Multi-version park app + drift dashboard
7. Test levels, per-environment datasets and a test data query engine

All data is made up. Node 22+, no Docker.
