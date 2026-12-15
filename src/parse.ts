import ExcelJS from "exceljs";
import { Rule, ruleId, type Condition } from "./rules.js";

export interface Unparsed { sheet: string; row: number; text: string; reason: string }
export interface ParseResult { rules: Rule[]; unparsed: Unparsed[]; rowsSeen: number }

// The rulebook mixes Dutch and English headers. Map both to one field name.
const HEADER_ALIASES: Record<string, string> = {
  rule: "rule", regel: "rule",
  "min age": "min_age", "min leeftijd": "min_age",
  "max age": "max_age", "max leeftijd": "max_age",
  "min height (cm)": "min_height", "min lengte (cm)": "min_height",
  ticket: "ticket", tickettype: "ticket",
  season: "season", seizoen: "season",
  ride: "ride", attractie: "ride",
  price: "price", prijs: "price",
  "discount %": "discount", "korting %": "discount",
  combo: "combo", combinatie: "combo",
};

const SHEET_TYPES: Record<string, Rule["type"]> = {
  tickets: "price", combos: "combo", discounts: "discount", kortingen: "discount", rides: "ride_limit", attracties: "ride_limit",
};

const cellText = (v: ExcelJS.CellValue): string => {
  if (v == null) return "";
  if (typeof v === "object" && "richText" in v) return v.richText.map((r) => r.text).join("");
  if (typeof v === "object" && "result" in v) return String(v.result ?? "");
  return String(v).trim();
};
const num = (s: string) => (s === "" ? undefined : Number(s.replace(",", ".")));

export async function parseRulebook(file: string): Promise<ParseResult> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const rules: Rule[] = [];
  const unparsed: Unparsed[] = [];
  let rowsSeen = 0;

  wb.eachSheet((ws) => {
    const type = SHEET_TYPES[ws.name.trim().toLowerCase()];
    const headers: Record<number, string> = {};
    ws.getRow(1).eachCell((c, col) => {
      const key = HEADER_ALIASES[cellText(c.value).toLowerCase()];
      if (key) headers[col] = key;
    });

    ws.eachRow((row, r) => {
      if (r === 1) return;
      const rec: Record<string, string> = {};
      row.eachCell({ includeEmpty: false }, (c, col) => { if (headers[col]) rec[headers[col]] = cellText(c.value); });
      const text = rec.rule ?? "";
      if (Object.keys(rec).length === 0) return; // truly empty row
      rowsSeen++;
      const fail = (reason: string) => unparsed.push({ sheet: ws.name, row: r, text, reason });
      if (!type) return fail(`unknown sheet "${ws.name}"`);

      const conditions: Condition[] = [];
      const minAge = num(rec.min_age ?? ""), maxAge = num(rec.max_age ?? ""), minH = num(rec.min_height ?? "");
      if (minAge !== undefined) conditions.push({ field: "age", op: ">=", value: minAge });
      if (maxAge !== undefined) conditions.push({ field: "age", op: "<=", value: maxAge });
      if (minH !== undefined) conditions.push({ field: "height_cm", op: ">=", value: minH });
      if (rec.ticket) conditions.push({ field: "ticket", op: "=", value: rec.ticket.toLowerCase() });
      if (rec.season) conditions.push({ field: "season", op: "=", value: rec.season.toLowerCase() });
      if (rec.ride) conditions.push({ field: "ride", op: "=", value: rec.ride.toLowerCase() });
      if (rec.combo) conditions.push({ field: "ticket", op: "in", value: rec.combo.toLowerCase().split(/\s*\+\s*/) });
      if ([minAge, maxAge, minH].some((n) => n !== undefined && Number.isNaN(n))) return fail("number column is not a number");

      let outcome: Rule["outcome"];
      if (type === "price" || type === "combo") {
        const p = num(rec.price ?? "");
        if (p === undefined || Number.isNaN(p)) return fail("no price");
        outcome = { kind: "price_eur", value: p };
      } else if (type === "discount") {
        const d = num(rec.discount ?? "");
        if (d === undefined || Number.isNaN(d)) return fail("no discount %");
        outcome = { kind: "discount_pct", value: d };
      } else {
        if (!rec.ride) return fail("ride limit without a ride");
        outcome = { kind: "allowed", value: true };
      }
      if (conditions.length === 0) return fail("rule has no conditions");

      rules.push(Rule.parse({ id: ruleId(type, conditions), type, conditions, outcome, source: { sheet: ws.name, row: r, text } }));
    });
  });
  return { rules, unparsed, rowsSeen };
}
