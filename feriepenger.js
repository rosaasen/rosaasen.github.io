/* Feriepenger – kobler skjema til RosaasenCalc.feriepenger */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("form-feriepenger");
    var yearSel = form.elements.year;
    var gField = form.elements.g;
    yearSel.addEventListener("change", function () {
      var y = Number(yearSel.value);
      gField.value = String(RosaasenCalc.G_BY_PAYOUT_YEAR[y].g);
    });
    RC.bind("form-feriepenger", "ut-feriepenger", function (f) {
      return RosaasenCalc.feriepenger({
        year: RC.val(f, "year"), basis: RC.val(f, "basis"), monthlySalary: RC.val(f, "monthlySalary"),
        scheme: RC.val(f, "scheme"), over60: RC.val(f, "over60"), g: RC.val(f, "g")
      });
    }, function (r) {
      var h = '<p class="big" id="r-feriepenger">Feriepenger: ' + RC.fmtKr(r.total) + "</p><dl>";
      h += RC.row("Sats", RC.fmtPct(r.rate * 100) + (r.over60 ? " + 2,3 %" : ""));
      h += RC.row("Ordinære feriepenger", RC.fmtKr(r.ordinary));
      if (r.over60) {
        h += RC.row("Tillegg over 60 år (2,3 %)", RC.fmtKr(r.extra60), "r-tillegg60");
        h += RC.row("6G-tak (1G = " + RC.fmtKr(r.g) + ", grunnbeløpet 31.12." + r.earningYear + ")", RC.fmtKr(r.cap6G));
      }
      h += RC.row("Ferietrekk (" + r.deductionShare + " av månedslønnen)", RC.fmtKr(r.deduction), "r-trekk");
      h += RC.row("Månedslønn etter ferietrekk", RC.fmtKr(r.salaryAfterDeduction));
      h += RC.row("Utbetalt i juni: feriepenger + månedslønn − ferietrekk", RC.fmtKr(r.junePayout), "r-juni");
      h += "</dl>";
      if (r.extra60Capped) h += '<p class="note">Grunnlaget er over 6G. Tillegget på 2,3 % er bare beregnet av 6G.</p>';
      if (r.salaryAfterDeduction < 0) h += '<p class="note">Ferietrekket er større enn én månedslønn, fordi fem ukers ferie er 30 virkedager mens en måned har 26. Differansen trekkes fra feriepengene.</p>';
      h += '<p class="note">Juni-utbetalingen skjer normalt uten forskuddstrekk. Feriepengene er likevel skattepliktig inntekt for ' + r.year + ' og tas med i skattemeldingen. Skatten på dem blir dermed gjort opp ved skatteoppgjøret, ikke ved utbetalingen.</p>';
      return h;
    });
  });
})();
