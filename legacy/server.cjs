// Lantern Bay "legacy" ticket + ride checker (made-up, written the old way on purpose).
// Plain Node http, hardcoded tables, no spec file. New releases must match it,
// rule for rule, and be at least as fast (p95). See README "Legacy quirks".
const http = require("http");
const url = require("url");

var PRICES = {
  day:     { low: [29, 39, 34], mid: [33, 44, 38], high: [37, 49, 42] },
  twoday:  { low: [59, 69, 64], mid: [63, 74, 68], high: [67, 79, 72] },
  evening: { low: [14, 24, 19], mid: [18, 29, 23], high: [22, 34, 27] }
};
var RIDES = {
  "dragon coaster": { h: 120, a: 8 },
  "log flume":      { h: 100, a: 0 },
  "kiddie cups":    { h: 0,   a: 3 },
  "drop tower":     { h: 128, a: 10 } // QUIRK: spec says 130
};

function band(age) { return age <= 11 ? 0 : age <= 64 ? 1 : 2; }

function handler(req, res) {
  var q = url.parse(req.url, true);
  var out;
  if (q.pathname === "/quote") {
    var t = PRICES[String(q.query.ticket || "").toLowerCase()];
    var age = parseInt(q.query.age, 10);
    if (!t || !t[q.query.season] || isNaN(age) || age < 3) { res.writeHead(400); return res.end(JSON.stringify({ fout: "ongeldige vraag" })); }
    out = { price: t[q.query.season][band(age)] };
  } else if (q.pathname === "/ride") {
    var r = RIDES[String(q.query.ride || "").toLowerCase()];
    if (!r) { res.writeHead(404); return res.end(JSON.stringify({ fout: "onbekende attractie" })); }
    out = { allowed: Number(q.query.height) >= r.h && Number(q.query.age) >= r.a };
  } else { res.writeHead(404); return res.end("{}"); }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(out));
}

function start(port) { return http.createServer(handler).listen(port); }
module.exports = { start: start };
if (require.main === module) { start(Number(process.env.PORT || 4100)); console.log("legacy park on :" + (process.env.PORT || 4100)); }
