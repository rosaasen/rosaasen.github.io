/* Elbil-lading – kobler skjema til RosaasenCalc.elbil */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    RC.bind("form-elbil", "ut-elbil", function (f) {
      return RosaasenCalc.elbil({
        kmPerYear: RC.val(f, "kmPerYear"), kwhPerMil: RC.val(f, "kwhPerMil"), homeShare: RC.val(f, "homeShare"),
        homePrice: RC.val(f, "homePrice"), homeLoss: RC.val(f, "homeLoss"), fastPrice: RC.val(f, "fastPrice"),
        fossilLitresPerMil: RC.val(f, "fossilLitresPerMil"), fossilPrice: RC.val(f, "fossilPrice")
      });
    }, function (r) {
      var h = '<p class="big" id="r-total">Ladekostnad per år: ' + RC.fmtKr(r.totalCost) + "</p><dl>";
      h += RC.row("Forbruk", RC.fmtPct(r.kwhPer100km).replace(" %", "") + " kWh per 100 km (" + String(r.kwhPerMil).replace(".", ",") + " kWh per mil)");
      h += RC.row("Energi til batteriet per år", RC.fmtKr(r.batteryKwh).replace(" kr", " kWh"));
      h += RC.row("Kjøpt strøm per år, inkl. ladetap hjemme", RC.fmtKr(r.totalKwh).replace(" kr", " kWh"), "r-kwh");
      h += RC.row("Hjemmelading per år (" + RC.fmtPct(r.homeShare) + ")", RC.fmtKr(r.homeCost), "r-hjemme");
      h += RC.row("Hurtiglading per år (" + RC.fmtPct(r.fastShare) + ")", RC.fmtKr(r.fastCost), "r-hurtig");
      h += RC.row("Totalt per år", RC.fmtKr(r.totalCost));
      h += RC.row("Per måned", RC.fmtKr(r.perMonth), "r-maaned");
      h += RC.row("Per mil", RC.fmtKr(r.perMil), "r-mil");
      h += "</dl>";
      if (r.fossilCost > 0) {
        h += "<h3>Sammenlignet med fossilbil</h3><dl>";
        h += RC.row("Drivstoff fossilbil per år", RC.fmtKr(r.fossilCost), "r-fossil");
        h += RC.row(r.saving >= 0 ? "Besparelse med elbil per år" : "Elbil er dyrere per år", RC.fmtKr(Math.abs(r.saving)), "r-spart");
        h += RC.row("Besparelse i prosent", r.savingPct === null ? "–" : RC.fmtPct(r.savingPct), "r-spart-pst");
        h += "</dl>";
      }
      return h;
    });
  });
})();
