import { createHash } from "node:crypto";
import { z } from "zod";

export const RuleType = z.enum(["price", "combo", "discount", "ride_limit"]);

/** One condition: field op value, e.g. age >= 12. */
export const Condition = z.object({
  field: z.enum(["age", "height_cm", "ticket", "season", "ride", "day"]),
  op: z.enum(["=", "!=", "<", "<=", ">", ">=", "in"]),
  value: z.union([z.number(), z.string(), z.array(z.string())]),
});

export const Rule = z.object({
  id: z.string(),
  type: RuleType,
  conditions: z.array(Condition),
  outcome: z.object({ kind: z.string(), value: z.union([z.number(), z.string(), z.boolean()]) }),
  source: z.object({ sheet: z.string(), row: z.number(), text: z.string() }),
});
export type Rule = z.infer<typeof Rule>;
export type Condition = z.infer<typeof Condition>;

/**
 * Stable ID: based on WHAT the rule says, not WHERE it sits.
 * Moving a row or renaming a sheet keeps the ID; changing the meaning changes it.
 */
export function ruleId(type: string, conditions: Condition[]): string {
  const norm = [...conditions]
    .map((c) => `${c.field}${c.op}${Array.isArray(c.value) ? [...c.value].sort().join("|") : String(c.value).toLowerCase()}`)
    .sort()
    .join("&");
  return `${type}:` + createHash("sha256").update(`${type}#${norm}`).digest("hex").slice(0, 10);
}
