/* ROSÅSEN AS – gratisverktøy. Ren vanilla JS, ingen avhengigheter.
   Beregningene følger Klagehjelpen (forbrukerkjøpsloven § 27, EU 261/2004)
   og Skattepakken 2026/2027 (satser verifisert 24.12.2026). */
(function (root) {
  "use strict";

  // ---------- Dato ----------
  function parseISODate(s) {
    if (typeof s !== "string") return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return dt;
  }
  function toISO(dt) {
    return dt.toISOString().slice(0, 10);
  }
  function formatNO(dt) {
    var d = dt.getUTCDate(), m = dt.getUTCMonth() + 1;
    return (d < 10 ? "0" : "") + d + "." + (m < 10 ? "0" : "") + m + "." + dt.getUTCFullYear();
  }
  function addYears(dt, n) {
    var y = dt.getUTCFullYear() + n, m = dt.getUTCMonth(), d = dt.getUTCDate();
    var r = new Date(Date.UTC(y, m, d));
    if (r.getUTCMonth() !== m) return new Date(Date.UTC(y, m + 1, 0)); // 29. feb -> 28. feb
    return r;
  }
  function addMonths(dt, n) {
    var total = dt.getUTCFullYear() * 12 + dt.getUTCMonth() + n;
    var y = Math.floor(total / 12), m = total - y * 12, d = dt.getUTCDate();
    var r = new Date(Date.UTC(y, m, d));
    if (r.getUTCMonth() !== m) return new Date(Date.UTC(y, m + 1, 0)); // 31. des + 2 mnd -> 28./29. feb
    return r;
  }
  function daysBetween(a, b) {
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }
  function todayUTC(now) {
    var n = now || new Date();
    return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
  }

  /**
   * Reklamasjonsfrist, forbrukerkjøpsloven § 27.
   * input: { years: 2|5, delivery: "YYYY-MM-DD", discovered?: "YYYY-MM-DD", today?: "YYYY-MM-DD" }
   */
  function reklamasjon(input) {
    var years = Number(input.years) === 5 ? 5 : 2;
    var lev = parseISODate(input.delivery);
    if (!lev) throw new Error("Oppgi en gyldig kjøps- eller overtakelsesdato.");
    var today = input.today ? parseISODate(input.today) : todayUTC();
    if (!today) throw new Error("Ugyldig dato for i dag.");
    var deadline = addYears(lev, years);
    var daysLeft = daysBetween(today, deadline);
    var expired = daysLeft < 0;
    var res = {
      years: years,
      delivery: toISO(lev),
      deadline: toISO(deadline),
      deadlineText: formatNO(deadline),
      daysLeft: daysLeft,
      expired: expired,
      futureDelivery: lev.getTime() > today.getTime(),
      relative: null
    };
    if (input.discovered) {
      var disc = parseISODate(input.discovered);
      if (!disc) throw new Error("Ugyldig dato for når feilen ble oppdaget.");
      var rel = addMonths(disc, 2);
      var relDays = daysBetween(today, rel);
      // Den relative fristen kan ikke forlenge den absolutte fristen.
      var effective = rel.getTime() < deadline.getTime() ? rel : deadline;
      res.relative = {
        discovered: toISO(disc),
        deadline: toISO(rel),
        deadlineText: formatNO(rel),
        daysLeft: relDays,
        within: relDays >= 0,
        beforeDiscovery: disc.getTime() < lev.getTime(),
        effectiveDeadline: toISO(effective),
        effectiveDeadlineText: formatNO(effective)
      };
    }
    return res;
  }

  // ---------- EU 261/2004 ----------
  var BANDS = {
    a: { base: 250, reroute: 120, label: "1 500 km eller mindre" },
    b: { base: 400, reroute: 180, label: "1 500–3 500 km, eller innenfor EØS over 1 500 km" },
    c: { base: 600, reroute: 240, label: "over 3 500 km utenfor EØS" }
  };
  function num(v) {
    if (v === undefined || v === null || v === "") return undefined;
    var n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  }

  /**
   * input: {
   *   event: "forsinkelse" | "kansellering",
   *   band: "a" | "b" | "c",
   *   arrivalDelayMinutes,            // forsinkelse
   *   notice: "ge14" | "7to13" | "lt7", // kansellering
   *   rerouted: boolean,
   *   earlierDepartureMinutes,        // omrutingsflyet gikk X min tidligere
   *   rerouteArrivalMinutes,          // ankomst X min etter opprinnelig planlagt ankomst
   *   extraordinary: boolean
   * }
   */
  function eu261(input) {
    var band = BANDS[input.band] ? input.band : "a";
    var b = BANDS[band];
    var event = input.event === "kansellering" ? "kansellering" : "forsinkelse";
    var out = { event: event, band: band, base: b.base, amount: 0, reduced: false, conditional: false, exception: null, reasons: [] };
    var eligible = true;

    if (event === "forsinkelse") {
      var delay = num(input.arrivalDelayMinutes);
      if (delay === undefined) throw new Error("Oppgi ankomstforsinkelsen.");
      if (delay < 180) {
        eligible = false;
        out.reasons.push("Ankomstforsinkelsen er under 3 timer. Standardkompensasjon krever normalt minst 3 timers forsinkelse ved ankomst (EU-domstolen, Sturgeon m.fl.).");
      } else {
        out.reasons.push("Ankomst " + delay + " minutter forsinket, som er minst 3 timer. Da gjelder standardkompensasjon på " + b.base + " EUR for strekningen (" + b.label + "), jf. art. 7 nr. 1.");
      }
    } else {
      var notice = input.notice;
      if (notice === "ge14") {
        eligible = false;
        out.reasons.push("Ble du varslet minst 14 dager før planlagt avgang, har du ikke krav på kompensasjon, jf. art. 5 nr. 1 bokstav c i.");
      } else if (notice !== "7to13" && notice !== "lt7") {
        throw new Error("Velg når du ble varslet om kanselleringen.");
      } else {
        out.reasons.push("Kansellering varslet " + (notice === "7to13" ? "7–13 dager" : "mindre enn 7 dager") + " før avgang gir som hovedregel rett til " + b.base + " EUR, jf. art. 5 nr. 1 bokstav c og art. 7 nr. 1.");
      }
    }

    var amount = eligible ? b.base : 0;
    var rerouted = !!input.rerouted && event === "kansellering";
    var earlier = num(input.earlierDepartureMinutes);
    var arr = num(input.rerouteArrivalMinutes);

    // Art. 5 nr. 1 bokstav c ii/iii: unntak ved kansellering med omruting.
    if (eligible && rerouted) {
      var c2 = input.notice === "7to13";
      var depLimit = c2 ? 120 : 60;
      var arrLimit = c2 ? 240 : 120;
      var letter = c2 ? "ii" : "iii";
      if ((arr !== undefined && arr >= arrLimit) || (earlier !== undefined && earlier > depLimit)) {
        out.exception = "ikke_oppfylt";
        out.reasons.push("Omrutingen lå utenfor grensene i art. 5 nr. 1 bokstav c " + letter + " (avgang høyst " + depLimit + " minutter før og ankomst mindre enn " + arrLimit + " minutter etter planen), så unntaket gjelder ikke.");
      } else if (earlier !== undefined && arr !== undefined) {
        out.exception = "oppfylt";
        amount = 0;
        out.reasons.push("Omrutingsflyet gikk høyst " + depLimit + " minutter før og du kom fram mindre enn " + arrLimit + " minutter etter planen. Da faller kompensasjonen bort, jf. art. 5 nr. 1 bokstav c " + letter + ".");
      } else {
        out.exception = "ukjent";
        out.conditional = true;
        out.reasons.push("Oppgi både hvor mye tidligere omrutingsflyet gikk og når du kom fram. Uten begge kan det ikke avgjøres om unntaket i art. 5 nr. 1 bokstav c " + letter + " gjelder, og beløpet er derfor betinget.");
      }
    } else if (eligible && event === "kansellering" && !rerouted) {
      out.reasons.push("Uten tilbud om omruting gjelder ikke unntaket for omruting i art. 5 nr. 1 bokstav c ii og iii.");
    }

    // Art. 7 nr. 2: 50 % reduksjon ved omruting med kort ankomstforsinkelse.
    if (amount > 0 && rerouted && arr !== undefined && arr <= b.reroute) {
      out.reduced = true;
      amount = b.base / 2;
      out.reasons.push("Du kom fram høyst " + b.reroute / 60 + " timer etter opprinnelig planlagt ankomst. Flyselskapet kan da redusere kompensasjonen med 50 %, jf. art. 7 nr. 2.");
    }

    if (input.extraordinary && amount > 0) {
      amount = 0;
      out.reduced = false;
      out.conditional = false;
      out.reasons.push("Ved ekstraordinære omstendigheter som ikke kunne vært unngått, faller kompensasjonen bort, jf. art. 5 nr. 3. Flyselskapet må dokumentere dette. Tekniske feil er i utgangspunktet ikke ekstraordinære.");
    } else if (input.extraordinary) {
      out.reasons.push("Ekstraordinære omstendigheter er krysset av, jf. art. 5 nr. 3.");
    }
    out.amount = amount;
    return out;
  }

  // ---------- Skatt 2026/2027 ----------
  var TAX = {
    2026: { selskap: 0.22, oppjustering: 1.72, personfradrag: 114540, minstPct: 0.46, minstMaks: 95700, trygdLonn: 0.076, trygdNaering: 0.108, nedre: 99650, opptrapping: 0.25, aga: 0.141,
      trinn: [[226100, 0.017], [318300, 0.04], [725050, 0.137], [980100, 0.168], [1467200, 0.178]] },
    2027: { selskap: 0.22, oppjustering: 1.72, personfradrag: 121155, minstPct: 0.46, minstMaks: 99550, trygdLonn: 0.075, trygdNaering: 0.107, nedre: 99650, opptrapping: 0.25, aga: 0.141,
      trinn: [[235150, 0.017], [331050, 0.04], [754050, 0.137], [1019300, 0.169], [1525900, 0.179]] }
  };
  function trinnskatt(pi, t) {
    var s = 0;
    for (var i = 0; i < t.trinn.length; i++) {
      var lo = t.trinn[i][0];
      var hi = i + 1 < t.trinn.length ? t.trinn[i + 1][0] : Infinity;
      s += Math.max(0, Math.min(pi, hi) - lo) * t.trinn[i][1];
    }
    return s;
  }
  function trygdeavgift(pi, rate, t) {
    if (pi <= t.nedre) return 0;
    return Math.min(pi * rate, (pi - t.nedre) * t.opptrapping);
  }
  function skattENK(profit, t) {
    var p = Math.max(0, profit);
    var alm = Math.max(0, p - t.personfradrag) * t.selskap;
    return alm + trygdeavgift(p, t.trygdNaering, t) + trinnskatt(p, t);
  }
  function skattLonn(salary, t) {
    var s = Math.max(0, salary);
    var minst = Math.min(s * t.minstPct, t.minstMaks);
    var alm = Math.max(0, s - minst - t.personfradrag) * t.selskap;
    return alm + trygdeavgift(s, t.trygdLonn, t) + trinnskatt(s, t);
  }

  function asScenario(P, W, S, t) {
    var aga = S * t.aga;
    var res = P - S - aga;
    var selskapsskatt = Math.max(0, res) * t.selskap;
    var etter = Math.max(0, res - selskapsskatt);
    var nettoLonn = S - skattLonn(S, t);
    var divRate = t.selskap * t.oppjustering;
    var behov = Math.max(0, W - nettoLonn);
    var utbytte = Math.min(etter, behov / (1 - divRate));
    var nettoUtbytte = utbytte * (1 - divRate);
    var beholdt = etter - utbytte;
    var privat = nettoLonn + nettoUtbytte;
    return {
      lonn: S, aga: aga, selskapsskatt: selskapsskatt, utbytte: utbytte,
      nettoLonn: nettoLonn, nettoUtbytte: nettoUtbytte,
      privat: privat, beholdt: beholdt, total: privat + beholdt,
      dekket: privat >= W - 1,
      skatt: aga + selskapsskatt + skattLonn(S, t) + utbytte * divRate
    };
  }

  /**
   * input: { profit, withdrawal, year: 2026|2027, highRisk: bool, sickFromDay1: bool }
   */
  function enkVsAs(input) {
    var year = Number(input.year) === 2026 ? 2026 : 2027;
    var t = TAX[year];
    var P = num(input.profit), W = num(input.withdrawal);
    if (P === undefined || P < 0) throw new Error("Oppgi forventet årsoverskudd (0 eller mer).");
    if (W === undefined || W < 0) throw new Error("Oppgi hvor mye du vil ta ut privat (0 eller mer).");

    var enkSkatt = skattENK(P, t);
    var enkNetto = P - enkSkatt;
    var enkPrivat = Math.min(W, enkNetto);
    var enk = { skatt: enkSkatt, netto: enkNetto, privat: enkPrivat, beholdt: enkNetto - enkPrivat, total: enkNetto, dekket: enkNetto >= W - 1 };

    // Søk beste lønn i AS: først dekke ønsket uttak, deretter mest samlet verdi (privat + beholdt i selskapet).
    var maxS = P / (1 + t.aga);
    var best = null;
    var steps = 400;
    function consider(S) {
      var sc = asScenario(P, W, S, t);
      if (!best) { best = sc; return; }
      if (sc.dekket !== best.dekket) { if (sc.dekket) best = sc; return; }
      if (sc.dekket) { if (sc.total > best.total + 0.5) best = sc; }
      else if (sc.privat > best.privat + 0.5) best = sc;
    }
    for (var i = 0; i <= steps; i++) consider(maxS * i / steps);
    // Finjuster rundt beste lønn.
    var center = best.lonn, span = maxS / steps;
    for (var j = 0; j <= 40; j++) consider(Math.max(0, Math.min(maxS, center - span + (2 * span * j) / 40)));
    var as = best;

    var diff = as.total - enk.total;
    var reasons = [];
    var rec;
    if (input.highRisk) {
      rec = "AS";
      reasons.push("Ved høy økonomisk risiko eller ansatte begrenser AS det personlige ansvaret til innskutt kapital. I ENK hefter du personlig for hele virksomhetens gjeld.");
    } else if (input.sickFromDay1 && diff > -15000) {
      rec = "AS";
      reasons.push("Som ansatt i eget AS har du sykepenger med 100 % fra første dag (arbeidsgiverperioden de første 16 dagene). I ENK gir folketrygden 80 % fra dag 17.");
    }
    if (!rec) {
      if (diff > 10000) { rec = "AS"; reasons.push("Med disse tallene gir AS omtrent " + Math.round(diff).toLocaleString("nb-NO") + " kr mer samlet etter skatt, fordi overskudd som blir stående i selskapet bare skattlegges med 22 %."); }
      else if (diff < -10000) { rec = "ENK"; reasons.push("Med disse tallene gir ENK omtrent " + Math.round(-diff).toLocaleString("nb-NO") + " kr mer samlet etter skatt. ENK er også enklere og har ikke krav om aksjekapital."); }
      else { rec = "Omtrent likt"; reasons.push("Skatteforskjellen er under 10 000 kr. Da veier ansvar, sykepenger, administrasjon og aksjekapital på 30 000 kr tyngst."); }
    } else {
      reasons.push("Samlet verdi etter skatt (privat uttak + det som blir stående): ENK " + Math.round(enk.total).toLocaleString("nb-NO") + " kr, AS " + Math.round(as.total).toLocaleString("nb-NO") + " kr.");
    }
    if (input.sickFromDay1 && rec !== "AS") reasons.push("Sykepenger fra dag 1 taler for AS: ENK gir 80 % fra dag 17 uten frivillig forsikring hos Nav.");
    return { year: year, profit: P, withdrawal: W, enk: enk, as: as, difference: diff, recommendation: rec, reasons: reasons };
  }

  var api = {
    parseISODate: parseISODate, addYears: addYears, addMonths: addMonths,
    reklamasjon: reklamasjon, eu261: eu261, enkVsAs: enkVsAs,
    skattENK: function (p, y) { return skattENK(p, TAX[y === 2026 ? 2026 : 2027]); },
    skattLonn: function (s, y) { return skattLonn(s, TAX[y === 2026 ? 2026 : 2027]); },
    TAX: TAX
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RosasenVerktoy = api;

  // ---------- Nettleser ----------
  if (typeof document === "undefined") return;

  var kr = function (n) { return Math.round(n).toLocaleString("nb-NO").replace(/\u00a0/g, " ") + " kr"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function show(el, html, isError) {
    el.innerHTML = html;
    el.hidden = false;
    el.classList.toggle("error", !!isError);
  }

  var fRek = document.getElementById("form-reklamasjon");
  if (fRek) fRek.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("ut-reklamasjon");
    try {
      var r = reklamasjon({ years: fRek.elements.varetype.value, delivery: fRek.elements.levert.value, discovered: fRek.elements.oppdaget.value });
      var h = "<p class=\"big\">" + (r.expired ? "Fristen er utløpt" : "Fristen løper ut " + esc(r.deadlineText)) + "</p>";
      h += "<dl>";
      h += "<dt>Absolutt frist (" + r.years + " år)</dt><dd>" + esc(r.deadlineText) + "</dd>";
      h += "<dt>Dager igjen</dt><dd>" + (r.expired ? "Utløpt for " + Math.abs(r.daysLeft) + " dager siden" : r.daysLeft + " dager") + "</dd>";
      if (r.relative) {
        h += "<dt>2-månedersfristen etter oppdagelse</dt><dd>" + esc(r.relative.deadlineText) + " – " + (r.relative.within ? "innenfor, " + r.relative.daysLeft + " dager igjen" : "passert for " + Math.abs(r.relative.daysLeft) + " dager siden") + "</dd>";
      } else {
        h += "<dt>2-månedersfristen</dt><dd>Ikke beregnet. Oppgi når feilen ble oppdaget.</dd>";
      }
      h += "</dl>";
      if (r.futureDelivery) h += "<p class=\"note\">Leveringsdatoen ligger fram i tid. Kontroller datoen.</p>";
      if (r.relative && r.relative.beforeDiscovery) h += "<p class=\"note\">Datoen feilen ble oppdaget ligger før levering. Kontroller datoene.</p>";
      if (r.relative && !r.relative.within && !r.expired) h += "<p class=\"note\">Du må reklamere innen rimelig tid etter at du oppdaget mangelen. To måneder er alltid rimelig tid, men en senere reklamasjon kan fortsatt være rettidig. Vurder å reklamere straks.</p>";
      if (r.expired && r.years === 2) h += "<p class=\"note\">Gjelder femårsfristen for denne varen, kan kravet fortsatt være i behold.</p>";
      if (r.expired) h += "<p class=\"note\">Kravet kan likevel være i behold ved grov uaktsomhet eller svik hos selgeren, eller ved lengre garanti.</p>";
      h += "<p><a class=\"btn\" href=\"https://klagehjelpen.apps.grok.bot\">Lag ferdig reklamasjonsbrev i Klagehjelpen</a></p>";
      show(out, h, false);
    } catch (err) { show(out, "<p>" + esc(err.message) + "</p>", true); }
  });

  var fFly = document.getElementById("form-fly");
  if (fFly) {
    var syncFly = function () {
      var kans = fFly.elements.hendelse.value === "kansellering";
      document.getElementById("felt-forsinkelse").hidden = kans;
      document.getElementById("felt-kansellering").hidden = !kans;
      var rer = kans && fFly.elements.omrutet.checked;
      document.getElementById("felt-omruting").hidden = !rer;
    };
    fFly.addEventListener("change", syncFly);
    syncFly();
    fFly.addEventListener("submit", function (e) {
      e.preventDefault();
      var out = document.getElementById("ut-fly");
      try {
        var kans = fFly.elements.hendelse.value === "kansellering";
        var h = +fFly.elements.timer.value || 0, m = +fFly.elements.minutter.value || 0;
        var r = eu261({
          event: fFly.elements.hendelse.value,
          band: fFly.elements.avstand.value,
          arrivalDelayMinutes: kans ? undefined : h * 60 + m,
          notice: fFly.elements.varsel.value,
          rerouted: kans && fFly.elements.omrutet.checked,
          earlierDepartureMinutes: fFly.elements.tidligere.value,
          rerouteArrivalMinutes: fFly.elements.omrutingAnkomst.value,
          extraordinary: fFly.elements.ekstraordinaer.checked
        });
        var html = "<p class=\"big\">" + (r.conditional ? "Mulig kompensasjon: " : "Kompensasjon: ") + r.amount + " EUR per passasjer</p><ul>";
        r.reasons.forEach(function (x) { html += "<li>" + esc(x) + "</li>"; });
        html += "</ul><p class=\"note\">Gjelder når flygingen går fra EU/EØS, eller til EU/EØS med et flyselskap fra EU/EØS (art. 3 nr. 1). Du kan i tillegg ha rett til refusjon, omruting og forpleining.</p>";
        html += "<p><a class=\"btn\" href=\"https://klagehjelpen.apps.grok.bot\">Lag ferdig kravbrev i Klagehjelpen</a></p>";
        show(out, html, false);
      } catch (err) { show(out, "<p>" + esc(err.message) + "</p>", true); }
    });
  }

  var fS = document.getElementById("form-selskapsform");
  if (fS) fS.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("ut-selskapsform");
    try {
      var r = enkVsAs({
        profit: fS.elements.overskudd.value, withdrawal: fS.elements.uttak.value, year: fS.elements.aar.value,
        highRisk: fS.elements.risiko.checked, sickFromDay1: fS.elements.sykepenger.checked
      });
      var a = r.as, k = r.enk;
      var h = "<p class=\"big\">Anbefaling: " + esc(r.recommendation) + "</p><ul>";
      r.reasons.forEach(function (x) { h += "<li>" + esc(x) + "</li>"; });
      h += "</ul><div class=\"tablewrap\"><table><caption>Sammenligning for " + r.year + "</caption><thead><tr><th scope=\"col\">Post</th><th scope=\"col\">ENK</th><th scope=\"col\">AS</th></tr></thead><tbody>";
      var rows = [
        ["Skatt og avgifter totalt", kr(k.skatt), kr(a.skatt)],
        ["Lønn fra AS (brutto)", "–", kr(a.lonn)],
        ["AGA (sone I, 14,1 %)", "–", kr(a.aga)],
        ["Selskaps&shy;skatt 22 %", "–", kr(a.selskapsskatt)],
        ["Utbytte (brutto)", "–", kr(a.utbytte)],
        ["Til privat etter skatt", kr(k.privat), kr(a.privat)],
        ["Blir stående etter skatt", kr(k.beholdt), kr(a.beholdt)],
        ["Samlet verdi", kr(k.total), kr(a.total)],
        ["Ønsket uttak dekket", k.dekket ? "Ja" : "Nei", a.dekket ? "Ja" : "Nei"],
        ["Sykepenger", "80 % fra dag 17", "100 % fra dag 1 (som ansatt med lønn)"],
        ["Personlig ansvar", "Ubegrenset", "Begrenset til innskutt kapital"],
        ["Kapitalkrav", "Ingen", "Minst 30 000 kr i aksjekapital"]
      ];
      rows.forEach(function (x) { h += "<tr><th scope=\"row\">" + x[0] + "</th><td>" + x[1] + "</td><td>" + x[2] + "</td></tr>"; });
      h += "</tbody></table></div>";
      h += "<p class=\"note\">Veiledende beregning med vedtatte satser for " + r.year + ". AS-et velger lønn og utbytte som gir mest samlet verdi når ønsket uttak er dekket. Forutsetninger: ingen annen inntekt, ingen skjermingsfradrag, ingen OTP, feriepenger inngår i bruttolønnen, arbeidsgiveravgift sone I. Skatt på beholdt overskudd i AS ved senere utbytte (37,84 %) er ikke trukket. Ikke individuell skatterådgivning.</p>";
      h += "<p><a class=\"btn\" href=\"https://rosaasen.gumroad.com/l/dtcuek\">Årsoppgjør- og Skattepakke 2026/2027</a> <a class=\"btn secondary\" href=\"https://rosaasen.gumroad.com/l/qrwvlp\">ByggKalk v1</a></p>";
      show(out, h, false);
    } catch (err) { show(out, "<p>" + esc(err.message) + "</p>", true); }
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
