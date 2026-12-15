import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Server } from "node:http";
import { makeRulebook } from "../scripts/make-rulebook.js";
import { parseRulebook, type ParseResult } from "../src/parse.js";

const legacy = createRequire(import.meta.url)("../legacy/server.cjs") as { start(p: number): Server };
let server: Server, base: string, res: ParseResult;

beforeAll(async () => {
  const f = join(mkdtempSync(join(tmpdir(), "legacy-")), "r1.xlsx");
  await makeRulebook(f);
  res = await parseRulebook(f);
  server = legacy.start(0);
  await new Promise((ok) => server.once("listening", ok));
  const a = server.address();
  base = `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}`;
});
afterAll(() => server.close());

const cond = (r: ParseResult["rules"][number], field: string, op: string) =>
  r.conditions.find((c) => c.field === field && c.op === op)?.value;

describe("legacy app vs release-1 spec", () => {
  it("quotes every ticket price exactly as the spec says", async () => {
    const prices = res.rules.filter((r) => r.type === "price");
    expect(prices.length).toBe(27);
    for (const r of prices) {
      const age = Number(cond(r, "age", ">=") ?? 3);
      const q = new URLSearchParams({ ticket: String(cond(r, "ticket", "=")), season: String(cond(r, "season", "=")), age: String(age) });
      const got = await (await fetch(`${base}/quote?${q}`)).json();
      expect(got.price, r.source.text).toBe(r.outcome.value);
    }
  });

  it("finds exactly the one planted ride difference (Drop Tower height)", async () => {
    const diffs: string[] = [];
    for (const r of res.rules.filter((x) => x.type === "ride_limit")) {
      const h = Number(cond(r, "height_cm", ">=") ?? 0), a = Number(cond(r, "age", ">=") ?? 0);
      const q = new URLSearchParams({ ride: String(cond(r, "ride", "=")), height: String(h - 1), age: String(a) });
      const got = await (await fetch(`${base}/ride?${q}`)).json();
      if (h > 0 && got.allowed !== false) diffs.push(r.source.text);
    }
    expect(diffs).toEqual(["Drop Tower access"]);
  });
});
