/* ROSÅSEN AS – felles visning for kalkulatorsidene. Ingen nettverkskall. */
(function () {
  "use strict";
  var kr = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var kr0 = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 0 });
  var pct = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 2 });
  var MONTHS = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
  var DAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];

  function fmtKr(x) { return kr.format(x) + " kr"; }
  function fmtPct(x) { return pct.format(x) + " %"; }
  function fmtDate(iso) {
    var y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    var wd = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return wd + " " + d + ". " + MONTHS[m - 1] + " " + y;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function row(label, value, id) { return "<dt>" + esc(label) + "</dt><dd" + (id ? ' id="' + id + '"' : "") + ">" + value + "</dd>"; }
  function val(form, name) { var el = form.elements[name]; if (!el) return ""; if (el.type === "checkbox") return el.checked; return el.value; }

  /** Kobler skjema til beregning. Regner ved innsending og ved hver endring. */
  function bind(formId, outId, compute, render) {
    var form = document.getElementById(formId);
    var out = document.getElementById(outId);
    function run() {
      try {
        var r = compute(form);
        out.className = "result";
        out.innerHTML = render(r);
      } catch (e) {
        out.className = "result error";
        out.textContent = e && e.name === "CalcError" ? e.message : "Kunne ikke beregne. Kontroller tallene.";
      }
      out.hidden = false;
    }
    form.addEventListener("submit", function (ev) { ev.preventDefault(); run(); });
    form.addEventListener("input", run);
    form.addEventListener("change", run);
    run();
  }

  window.RC = { fmtKr: fmtKr, fmtPct: fmtPct, fmtDate: fmtDate, esc: esc, row: row, val: val, bind: bind, kr0: kr0 };
})();
