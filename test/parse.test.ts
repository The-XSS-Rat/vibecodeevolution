import { describe, it, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { makeRulebook } from "../scripts/make-rulebook.js";
import { parseRulebook, type ParseResult } from "../src/parse.js";
import { ruleId } from "../src/rules.js";

const dir = mkdtempSync(join(tmpdir(), "drift-"));
const r1 = join(dir, "r1.xlsx");
let res: ParseResult;

beforeAll(async () => { await makeRulebook(r1); res = await parseRulebook(r1); });

describe("phase 1: parse the rulebook", () => {
  it("loses no rows: every row is a rule or listed as unparsed", () => {
    expect(res.rules.length + res.unparsed.length).toBe(res.rowsSeen);
  });

  it("finds exactly the 2 planted bad rows, with a reason", () => {
    expect(res.unparsed.map((u) => u.reason).sort()).toEqual(["no discount %", "no price"]);
  });

  it("reads Dutch headers the same as English ones", () => {
    const combo = res.rules.find((r) => r.source.text === "Dag + parking");
    expect(combo?.outcome).toEqual({ kind: "price_eur", value: 49 });
  });

  it("gives every rule a unique id", () => {
    expect(new Set(res.rules.map((r) => r.id)).size).toBe(res.rules.length);
  });

  it("keeps the id when a row moves, changes it when the meaning changes", async () => {
    const moved = join(dir, "moved.xlsx");
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(r1);
    const ws = wb.getWorksheet("Rides")!;
    ws.spliceRows(2, 0, ["Filler", "", "", ""]); // pushes every ride one row down... and adds a bad row
    await wb.xlsx.writeFile(moved);
    const after = await parseRulebook(moved);
    const before = res.rules.filter((r) => r.type === "ride_limit").map((r) => r.id).sort();
    expect(after.rules.filter((r) => r.type === "ride_limit").map((r) => r.id).sort()).toEqual(before);

    const a = ruleId("ride_limit", [{ field: "height_cm", op: ">=", value: 120 }]);
    const b = ruleId("ride_limit", [{ field: "height_cm", op: ">=", value: 125 }]);
    expect(a).not.toBe(b);
  });
});
