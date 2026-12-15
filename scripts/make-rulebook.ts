// Builds the made-up "Lantern Bay" theme park rulebook, release 1.
// Deterministic: same output every run. Contains 2 planted bad rows on purpose.
import ExcelJS from "exceljs";

export async function makeRulebook(file: string) {
  const wb = new ExcelJS.Workbook();
  const tickets = wb.addWorksheet("Tickets");
  tickets.addRow(["Rule", "Ticket", "Season", "Min age", "Max age", "Price"]);
  const seasons = ["low", "mid", "high"], base = { day: 39, twoday: 69, evening: 24 };
  for (const [t, p] of Object.entries(base))
    seasons.forEach((s, i) => {
      tickets.addRow([`${t} ticket child (${s})`, t, s, 3, 11, p - 10 + i * 4]);
      tickets.addRow([`${t} ticket adult (${s})`, t, s, 12, 64, p + i * 5]);
      tickets.addRow([`${t} ticket senior (${s})`, t, s, 65, "", p - 5 + i * 4]);
    });

  const combos = wb.addWorksheet("Combos");
  combos.addRow(["Regel", "Combinatie", "Seizoen", "Prijs"]); // Dutch headers on purpose
  combos.addRow(["Dag + parking", "day + parking", "mid", 49]);
  combos.addRow(["Dag + lunch", "day + lunch", "high", 55]);
  combos.addRow(["Familie dag + parking", "day + parking + family", "high", "vijftig"]); // planted: not a number

  const discounts = wb.addWorksheet("Discounts");
  discounts.addRow(["Rule", "Ticket", "Min age", "Discount %"]);
  discounts.addRow(["Season pass holders", "seasonpass", "", 15]);
  discounts.addRow(["Students", "day", 18, 10]);
  discounts.addRow(["Birthday month", "day", "", ""]); // planted: no discount value

  const rides = wb.addWorksheet("Rides");
  rides.addRow(["Rule", "Ride", "Min height (cm)", "Min age"]);
  [["Dragon Coaster", 120, 8], ["Log Flume", 100, ""], ["Kiddie Cups", "", 3], ["Drop Tower", 130, 10]]
    .forEach(([ride, h, a]) => rides.addRow([`${ride} access`, ride, h, a]));

  await wb.xlsx.writeFile(file);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await makeRulebook("data/rulebook-r1.xlsx");
  console.log("wrote data/rulebook-r1.xlsx");
}
