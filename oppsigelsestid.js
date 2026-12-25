/* Oppsigelsestid – kobler skjema til RosaasenCalc.oppsigelsestid */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    RC.bind("form-oppsigelse", "ut-oppsigelse", function (f) {
      return RosaasenCalc.oppsigelsestid({
        who: RC.val(f, "who"), received: RC.val(f, "received"), employedFrom: RC.val(f, "employedFrom"),
        birthDate: RC.val(f, "birthDate"), probation: RC.val(f, "probation"), agreedMonths: RC.val(f, "agreedMonths")
      });
    }, function (r) {
      var h = '<p class="big" id="r-sistedag">Siste arbeidsdag: ' + RC.fmtDate(r.lastDay) + "</p><dl>";
      h += RC.row("Oppsigelsen mottatt", RC.fmtDate(r.received));
      h += RC.row("Ansiennitet ved mottak", r.seniorityYears + " år");
      h += RC.row("Alder ved mottak", r.age + " år");
      if (r.probation) {
        h += RC.row("Oppsigelsestid", "14 dager", "r-lengde");
        h += RC.row("Oppsigelsestiden starter", RC.fmtDate(r.periodStart) + " (dato til dato)");
      } else {
        h += RC.row("Oppsigelsestid", r.months + (r.months === 1 ? " måned" : " måneder"), "r-lengde");
        h += RC.row("Oppsigelsestiden starter", RC.fmtDate(r.periodStart));
      }
      h += RC.row("Siste arbeidsdag", RC.fmtDate(r.lastDay));
      h += "</dl><p class=\"note\">" + RC.esc(r.rule) + "</p>";
      if (r.probation && r.agreedIgnored) h += '<p class="note">Avtalt oppsigelsestid i måneder brukes ikke i prøvetiden. Er det skriftlig avtalt en annen frist i prøvetiden, gjelder den.</p>';
      return h;
    });
  });
})();
