/* ROSÅSEN AS – Skattekort 2027 og 6G-kalkulator.
   Satsene 2026/2027 og 6G leses fra app.js (window.RosasenVerktoy / require("./app.js")),
   slik at tallene er identiske med ENK vs. AS-kalkulatoren på forsiden.
   100 % klientside, ingen nettverkskall. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./app.js"));
  else root.RosaasenSkattekort = factory(root.RosasenVerktoy);
})(typeof self !== "undefined" ? self : this, function (hub) {
  "use strict";

  // 1G: 136 549 kr fra 01.05.2026 (Nav). 6G = 6 × 136 549 = 819 294 kr, samme verdi som app.js.
  var G1 = 136549;
  var G6 = hub.G6;
  // Særskilt fradrag i Finnmark og Nord-Troms: 45 000 kr i 2026 og 2027 (regjeringen.no, Skattesatser 2027, 08.12.2026).
  var FINNMARK_FRADRAG = { 2026: 45000, 2027: 45000 };
  var TREKK_MND = 10.5; // trekkfri juni + halv skatt før jul

  function SkattError(msg) { var e = new Error(msg); e.name = "CalcError"; return e; }

  function num(v, label, opt) {
    opt = opt || {};
    if (v === undefined || v === null || String(v).trim() === "") return opt.def !== undefined ? opt.def : 0;
    var s = String(v).trim().replace(/[\s\u00a0\u202f]/g, "");
    if (/^\+?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
    s = s.replace(",", ".");
    var n = Number(s);
    if (!isFinite(n)) throw SkattError(label + ": skriv inn et gyldig tall.");
    if (n < 0) throw SkattError(label + ": kan ikke være negativt.");
    if (n > 1e10) throw SkattError(label + ": tallet er for stort.");
    return n;
  }
  function year(y) {
    if (y === undefined || y === null || y === "") return 2027;
    var n = Number(y);
    if (n === 2026 || n === 2027) return n;
    throw SkattError("Inntektsår: velg 2026 eller 2027.");
  }
  function truthy(v) { return v === true || v === "true" || v === "on" || v === 1 || v === "tiltak"; }

  function trinnPerTrinn(pi, t) {
    var rows = [], sum = 0;
    for (var i = 0; i < t.trinn.length; i++) {
      var lo = t.trinn[i][0];
      var hi = i + 1 < t.trinn.length ? t.trinn[i + 1][0] : Infinity;
      var grunnlag = Math.max(0, Math.min(pi, hi) - lo);
      var skatt = grunnlag * t.trinn[i][1];
      rows.push({ trinn: i + 1, fra: lo, til: hi, sats: t.trinn[i][1], grunnlag: grunnlag, skatt: skatt });
      sum += skatt;
    }
    return { rows: rows, sum: sum };
  }
  function trygd(pi, rate, t) {
    if (pi <= t.nedre) return 0;
    return Math.min(pi * rate, (pi - t.nedre) * t.opptrapping);
  }

  /**
   * input: { year, salary, business, interestCosts, capitalIncome, otherDeductions, zone: "ordinaer"|"tiltak", g1 }
   */
  function beregn(input) {
    input = input || {};
    var y = year(input.year);
    var t = hub.TAX[y];
    if (!t) throw SkattError("Mangler skattesatser for " + y + ".");
    var salary = num(input.salary, "Lønnsinntekt");
    var business = num(input.business, "Næringsinntekt");
    var interest = num(input.interestCosts, "Gjeldsrenter");
    var capital = num(input.capitalIncome, "Kapitalinntekter");
    var other = num(input.otherDeductions, "Andre fradrag");
    var tiltak = input.zone === "tiltak" || truthy(input.tiltak);
    var g1 = num(input.g1, "Grunnbeløp (1G)", { def: G1 });
    if (g1 <= 0) g1 = G1;
    var g6 = input.g1 !== undefined && input.g1 !== null && String(input.g1).trim() !== "" && g1 !== G1 ? 6 * g1 : g6Default();

    var almSats = tiltak ? 0.185 : t.selskap;
    var minst = Math.min(salary * t.minstPct, t.minstMaks); // 46 % fra første krone, bare øvre grense
    var finnmark = tiltak ? Math.min(FINNMARK_FRADRAG[y], Math.max(0, salary + business + capital - minst - interest - other)) : 0;
    var almForPerson = salary + business + capital - minst - interest - other - finnmark;
    var almNetto = Math.max(0, almForPerson - t.personfradrag);
    var skattAlm = almNetto * almSats;

    var pi = salary + business; // personinntekt (forenklet: lønn + næringsinntekt)
    var trinn = trinnPerTrinn(pi, t);
    var trygdLonn = 0, trygdNaering = 0, trygdTotal = 0;
    if (pi > 0) {
      if (business === 0) { trygdLonn = trygd(pi, t.trygdLonn, t); trygdTotal = trygdLonn; }
      else if (salary === 0) { trygdNaering = trygd(pi, t.trygdNaering, t); trygdTotal = trygdNaering; }
      else {
        // Blandet inntekt: full avgift per inntektstype, deretter felles 25 %-tak.
        var fullLonn = salary * t.trygdLonn, fullNaering = business * t.trygdNaering;
        var full = fullLonn + fullNaering;
        trygdTotal = Math.min(full, Math.max(0, pi - t.nedre) * t.opptrapping);
        trygdLonn = full > 0 ? trygdTotal * fullLonn / full : 0;
        trygdNaering = trygdTotal - trygdLonn;
      }
    }
    var total = skattAlm + trinn.sum + trygdTotal;
    var brutto = salary + business + capital;

    return {
      year: y, zone: tiltak ? "tiltak" : "ordinaer", almSats: almSats,
      salary: salary, business: business, interestCosts: interest, capitalIncome: capital, otherDeductions: other,
      minstefradrag: minst, minstefradragMaks: t.minstMaks, minstefradragPct: t.minstPct,
      finnmarksfradrag: finnmark, personfradrag: t.personfradrag,
      alminneligForPersonfradrag: almForPerson, nettoAlminnelig: almNetto, skattAlminnelig: skattAlm,
      personinntekt: pi, trinn: trinn.rows, trinnskatt: trinn.sum,
      trygdeavgiftLonn: trygdLonn, trygdeavgiftNaering: trygdNaering, trygdeavgift: trygdTotal,
      trygdSatsLonn: t.trygdLonn, trygdSatsNaering: t.trygdNaering,
      totalSkatt: total,
      effektivSats: brutto > 0 ? total / brutto : 0,
      nettoAar: brutto - total,
      brutto: brutto,
      g1: g1, g6: g6,
      over6G: salary > g6,
      maksNavYtelse: Math.min(salary, g6),
      gapOver6G: Math.max(0, salary - g6),
      rates: t
    };
  }
  function g6Default() { return G6; }

  /** Marginalskatt på neste krone lønn (numerisk, +1 kr). */
  function marginal(input) {
    var a = beregn(input);
    var b = beregn(Object.assign({}, input, { salary: a.salary + 1 }));
    return b.totalSkatt - a.totalSkatt;
  }

  /**
   * Trekk: prosenttrekk = årsskatt / brutto lønn. Fordeles på 10,5 trekkmåneder.
   * Returnerer også netto per vanlig måned for lønn (lønn/12 − årsskatt/10,5), ikke under 0.
   */
  function trekk(input) {
    var r = beregn(input);
    var mndLonn = r.salary / 12;
    var trekkOrdinaer = r.totalSkatt / TREKK_MND;
    var nettoOrdinaer = Math.max(0, mndLonn - trekkOrdinaer);
    return {
      r: r,
      prosenttrekk: r.salary > 0 ? r.totalSkatt / r.salary : 0,
      trekkManeder: TREKK_MND,
      manedslonn: mndLonn,
      trekkOrdinaerManed: trekkOrdinaer,
      trekkHalvDesember: trekkOrdinaer / 2,
      trekkJuni: 0,
      nettoOrdinaerManed: nettoOrdinaer,
      nettoJuni: mndLonn,
      nettoDesember: Math.max(0, mndLonn - trekkOrdinaer / 2),
      marginal: marginal(input)
    };
  }

  return { beregn: beregn, trekk: trekk, marginal: marginal, G1: G1, G6: G6, FINNMARK_FRADRAG: FINNMARK_FRADRAG, TREKK_MND: TREKK_MND, TAX: hub.TAX };
});

/* ---------- Nettleser ---------- */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  document.addEventListener("DOMContentLoaded", function () {
    var S = window.RosaasenSkattekort, RC = window.RC;
    var form = document.getElementById("form-skatt");
    if (!S || !form) return;
    var g1Edited = false;
    var g1El = document.getElementById("g1");
    g1El.addEventListener("input", function () { g1Edited = true; });

    function input() {
      return {
        year: RC.val(form, "year"),
        salary: RC.val(form, "salary"),
        business: RC.val(form, "business"),
        interestCosts: RC.val(form, "interestCosts"),
        capitalIncome: RC.val(form, "capitalIncome"),
        otherDeductions: RC.val(form, "otherDeductions"),
        zone: RC.val(form, "zone"),
        g1: g1Edited ? g1El.value : undefined
      };
    }
    var kr0 = function (x) { return RC.kr0.format(Math.round(x)) + " kr"; };
    var pct1 = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    RC.bind("form-skatt", "ut-skatt", function () { return S.trekk(input()); }, function (t) {
      var r = t.r;
      var h = '<p class="big" id="r-skatt">Beregnet skatt ' + r.year + ": " + kr0(r.totalSkatt) + "</p><dl>";
      h += RC.row("Minstefradrag (" + pct1.format(r.minstefradragPct * 100) + " % av lønn, maks " + kr0(r.minstefradragMaks) + ")", kr0(r.minstefradrag), "r-minst");
      if (r.zone === "tiltak") h += RC.row("Finnmarksfradrag", kr0(r.finnmarksfradrag), "r-finnmark");
      h += RC.row("Personfradrag", kr0(r.personfradrag));
      h += RC.row("Netto alminnelig inntekt", kr0(r.nettoAlminnelig), "r-alm");
      h += RC.row("Skatt på alminnelig inntekt (" + pct1.format(r.almSats * 100) + " %)", kr0(r.skattAlminnelig), "r-skattalm");
      h += RC.row("Trinnskatt", kr0(r.trinnskatt), "r-trinn");
      h += RC.row("Trygdeavgift lønn (" + pct1.format(r.trygdSatsLonn * 100) + " %)", kr0(r.trygdeavgiftLonn), "r-trygd-lonn");
      if (r.business > 0) h += RC.row("Trygdeavgift næring (" + pct1.format(r.trygdSatsNaering * 100) + " %)", kr0(r.trygdeavgiftNaering), "r-trygd-naering");
      h += RC.row("Sum skatt", kr0(r.totalSkatt));
      h += RC.row("Effektiv skattesats", pct1.format(r.effektivSats * 100) + " %", "r-effektiv");
      h += RC.row("Marginalskatt på neste krone lønn", pct1.format(t.marginal * 100) + " %", "r-marginal");
      h += RC.row("Netto etter skatt per år", kr0(r.nettoAar));
      h += "</dl>";

      h += '<h3>Trinnskatt per trinn</h3><div class="tablewrap"><table><thead><tr><th scope="col">Trinn</th><th scope="col">Fra</th><th scope="col">Sats</th><th scope="col">Grunnlag</th><th scope="col">Skatt</th></tr></thead><tbody>';
      r.trinn.forEach(function (x) {
        h += '<tr><th scope="row">Trinn ' + x.trinn + "</th><td>" + kr0(x.fra) + "</td><td>" + pct1.format(x.sats * 100) + " %</td><td>" + kr0(x.grunnlag) + '</td><td id="r-trinn-' + x.trinn + '">' + kr0(x.skatt) + "</td></tr>";
      });
      h += '<tr><th scope="row">Sum</th><td></td><td></td><td></td><td>' + kr0(r.trinnskatt) + "</td></tr></tbody></table></div>";

      var modus = RC.val(form, "trekkform");
      h += "<h3>" + (modus === "tabell" ? "Tabelltrekk (estimat)" : "Prosenttrekk (estimat)") + "</h3><dl>";
      h += RC.row("Prosenttrekk av lønn", pct1.format(t.prosenttrekk * 100) + " %", "r-prosent");
      h += RC.row("Månedslønn brutto (årslønn / 12)", kr0(t.manedslonn));
      h += RC.row("Trekk i en vanlig måned (årsskatt / 10,5)", kr0(t.trekkOrdinaerManed), "r-trekk");
      h += RC.row("Trekk i juni", "0 kr (trekkfri)");
      h += RC.row("Trekk før jul (halv skatt)", kr0(t.trekkHalvDesember));
      h += RC.row("Netto utbetalt i en vanlig måned", kr0(t.nettoOrdinaerManed), "r-netto-mnd");
      h += RC.row("Netto utbetalt i juni (uten trekk)", kr0(t.nettoJuni));
      h += RC.row("Netto utbetalt før jul (halvt trekk)", kr0(t.nettoDesember));
      h += "</dl>";
      h += '<p class="note">' + (modus === "tabell"
        ? "Tabelltrekket følger Skatteetatens trekktabeller, som er avrundet i trinn. Estimatet her bruker beregnet årsskatt fordelt på 10,5 trekkmåneder og kan avvike noe fra tabellen på skattekortet ditt."
        : "Prosenttrekket er beregnet årsskatt delt på årslønn. Skattekortet ditt kan vise en annen prosent hvis Skatteetaten har lagt inn andre opplysninger.") + " Har du både lønn og næringsinntekt, betales skatten på næring som forskuddsskatt, men hele årsskatten er fordelt på lønnstrekkmånedene her.</p>";

      h += "<h3>6G-oversikt</h3><dl>";
      h += RC.row("1G", kr0(r.g1), "r-1g");
      h += RC.row("6G", kr0(r.g6), "r-6g");
      h += RC.row("Lønnen overstiger 6G", r.over6G ? "Ja" : "Nei", "r-over6g");
      h += RC.row("Maks sykepenger / foreldrepenger fra Nav (6G per år)", kr0(r.maksNavYtelse), "r-nav");
      h += RC.row("Gap mellom lønn og 6G", kr0(r.gapOver6G), "r-gap");
      h += "</dl>";
      h += '<p class="note">Nav dekker sykepenger og foreldrepenger bare opp til 6G. Lønn over 6G må arbeidsgiver eventuelt dekke selv hvis avtalen gir full lønn. 1G er ' + kr0(S.G1) + " fra 01.05.2026 (Nav), og 6G er " + kr0(S.G6) + ", samme verdi som i ENK vs. AS-kalkulatoren. 1G for 2027 fastsettes i mai 2027.</p>";
      h += '<p class="note">Veiledende beregning med vedtatte satser for ' + r.year + ". Forutsetninger: personinntekt = lønn + næringsinntekt, ingen pensjonsinntekt, ingen formuesskatt, ingen fagforenings- eller BSU-grenser utover beløpet du legger inn. Ikke individuell skatterådgivning.</p>";
      return h;
    });

    document.getElementById("year").addEventListener("change", function () { /* satser følger året; 1G er den samme */ });
  });
})();
