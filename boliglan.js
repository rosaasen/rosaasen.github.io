/* Boliglån – kobler skjema til RosaasenCalc.boliglan */
(function () {
  "use strict";
  function monthsText(m) {
    var y = Math.floor(m / 12), r = m % 12, s = [];
    if (y) s.push(y + " år");
    if (r || !y) s.push(r + " md.");
    return s.join(" og ");
  }
  document.addEventListener("DOMContentLoaded", function () {
    RC.bind("form-boliglan", "ut-boliglan", function (f) {
      return RosaasenCalc.boliglan({
        amount: RC.val(f, "amount"), rate: RC.val(f, "rate"), years: RC.val(f, "years"),
        fee: RC.val(f, "fee"), extraMonthly: RC.val(f, "extraMonthly"), lumpSum: RC.val(f, "lumpSum")
      });
    }, function (r) {
      var h = '<p class="big" id="r-termin">Terminbeløp: ' + RC.fmtKr(r.plan.first.gross) + "</p><dl>";
      h += RC.row("Terminbeløp uten gebyr", RC.fmtKr(r.annuity));
      h += RC.row("Første måned, brutto (inkl. gebyr)", RC.fmtKr(r.plan.first.gross), "r-brutto");
      h += RC.row("Renter første måned", RC.fmtKr(r.plan.first.interest));
      h += RC.row("Rentefradrag første måned (22 %)", RC.fmtKr(r.plan.first.taxDeduction));
      h += RC.row("Første måned, netto etter rentefradrag", RC.fmtKr(r.plan.first.net), "r-netto");
      h += RC.row("Samlede renter, brutto", RC.fmtKr(r.plan.totalInterest), "r-renter");
      h += RC.row("Samlede renter, netto etter 22 % fradrag", RC.fmtKr(r.plan.totalInterestNet));
      h += RC.row("Samlede termingebyr", RC.fmtKr(r.plan.totalFees));
      h += RC.row("Nedbetalingstid uten ekstra avdrag", monthsText(r.plan.months));
      h += "</dl>";
      if (r.extra.applied) {
        h += "<h3>Med ekstra avdrag</h3><dl>";
        h += RC.row("Første måned med ekstra avdrag, brutto", RC.fmtKr(r.extra.first.gross));
        h += RC.row("Første måned med ekstra avdrag, netto", RC.fmtKr(r.extra.first.net));
        h += RC.row("Samlede renter med ekstra avdrag, brutto", RC.fmtKr(r.extra.totalInterest));
        h += RC.row("Samlede renter med ekstra avdrag, netto", RC.fmtKr(r.extra.totalInterestNet));
        h += RC.row("Rentebesparelse, brutto", RC.fmtKr(r.extra.interestSaved), "r-spart");
        h += RC.row("Rentebesparelse, netto etter 22 % fradrag", RC.fmtKr(r.extra.interestSavedNet));
        h += RC.row("Innspart løpetid", r.extra.yearsSaved + " år og " + r.extra.restMonthsSaved + " md. (" + r.extra.monthsSaved + " måneder)", "r-tid");
        h += RC.row("Nedbetalingstid med ekstra avdrag", monthsText(r.extra.months));
        h += "</dl>";
      }
      h += '<div class="tablewrap"><table><caption>Rentestresstest (uten ekstra avdrag)</caption><thead><tr><th scope="col">Rente</th><th scope="col">Brutto per måned</th><th scope="col">Netto per måned</th></tr></thead><tbody>';
      h += '<tr><th scope="row">' + RC.fmtPct(r.rate) + ' (i dag)</th><td>' + RC.fmtKr(r.plan.first.gross) + "</td><td>" + RC.fmtKr(r.plan.first.net) + "</td></tr>";
      r.stress.forEach(function (s) {
        h += '<tr><th scope="row">+' + s.plus + " pp (" + RC.fmtPct(s.rate) + ')</th><td id="r-stress-' + s.plus + '">' + RC.fmtKr(s.gross) + "</td><td>" + RC.fmtKr(s.net) + "</td></tr>";
      });
      h += "</tbody></table></div>";
      h += '<p class="note">Netto = brutto terminbeløp minus 22 % av rentene den måneden. Stresstesten antar at løpetiden er den samme og at terminbeløpet øker.</p>';
      return h;
    });
  });
})();
