/* MVA – kobler skjema til RosaasenCalc.mva */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    RC.bind("form-mva", "ut-mva", function (f) {
      return RosaasenCalc.mva({
        amount: RC.val(f, "amount"), rate: RC.val(f, "rate"), direction: RC.val(f, "direction"),
        cost: RC.val(f, "cost"), priceMode: RC.val(f, "priceMode"), price: RC.val(f, "price"),
        markup: RC.val(f, "markup"), margin: RC.val(f, "margin"),
        turnover: RC.val(f, "turnover"), invoice: RC.val(f, "invoice")
      });
    }, function (r) {
      var h = '<p class="big" id="r-inkl">' + (r.direction === "eks" ? "Inkl. MVA: " + RC.fmtKr(r.inkl) : "Eks. MVA: " + RC.fmtKr(r.eks)) + "</p><dl>";
      h += RC.row("Beløp eks. MVA", RC.fmtKr(r.eks), "r-eks");
      h += RC.row("MVA " + RC.fmtPct(r.rate), RC.fmtKr(r.vat), "r-mva");
      h += RC.row("Beløp inkl. MVA", RC.fmtKr(r.inkl));
      h += "</dl>";
      if (r.pricing) {
        var p = r.pricing;
        h += "<h3>Påslag og dekningsgrad</h3><dl>";
        h += RC.row("Innkjøpspris eks. MVA", RC.fmtKr(p.cost));
        h += RC.row("Utsalgspris eks. MVA", RC.fmtKr(p.price), "r-pris");
        h += RC.row("Dekningsbidrag", RC.fmtKr(p.contribution), "r-db");
        h += RC.row("Påslag", p.markupPct === null ? "– (innkjøpspris 0)" : RC.fmtPct(p.markupPct), "r-paslag");
        h += RC.row("Dekningsgrad", p.marginPct === null ? "– (utsalgspris 0)" : RC.fmtPct(p.marginPct), "r-margin");
        h += RC.row("MVA av utsalgspris", RC.fmtKr(p.vatOnPrice));
        h += RC.row("Utsalgspris inkl. MVA", RC.fmtKr(p.priceInclVat), "r-pris-inkl");
        h += "</dl>";
      }
      if (r.limit) {
        var L = r.limit;
        h += "<h3>50 000-kronersgrensen</h3><dl>";
        h += RC.row("Omsetning siste 12 måneder", RC.fmtKr(L.turnover));
        h += RC.row("Ny faktura", RC.fmtKr(L.invoice));
        h += RC.row("Omsetning etter ny faktura", RC.fmtKr(L.total));
        h += RC.row("Gjenstår før 50 000 kr (før ny faktura)", RC.fmtKr(L.remainingBefore), "r-rom");
        h += RC.row("Gjenstår før 50 000 kr (etter ny faktura)", RC.fmtKr(L.remainingAfter));
        h += "</dl>";
        if (L.status === "over") h += '<p class="warn" id="r-grense">Omsetningen har allerede passert 50 000 kr. Virksomheten skal være registrert, og salg skal faktureres med MVA.</p>';
        else if (L.status === "krysser") h += '<p class="warn" id="r-grense">Den nye fakturaen gjør at omsetningen passerer 50 000 kr. Virksomheten må registreres i Merverdiavgiftsregisteret, og hele fakturaen som passerer grensen skal faktureres med MVA etter registrering, eller MVA må etterfaktureres.</p>';
        else if (L.status === "paa-grensen") h += '<p class="note" id="r-grense">Omsetningen blir nøyaktig 50 000 kr. Registreringsplikt inntrer først når omsetningen overstiger 50 000 kr.</p>';
        else h += '<p class="note" id="r-grense">Omsetningen er under 50 000 kr. Ingen registreringsplikt ennå.</p>';
      }
      return h;
    });
  });
})();
