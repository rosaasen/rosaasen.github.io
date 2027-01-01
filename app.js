/* ============================================================
   PRODUKTBRYTER – én bryter per produkt.
   live: false = produktet vises som «Kommer» uten lenke
                 (både i produktkortet og i kalkulator-CTA-ene).
   live: true  = lenken slås på både i produktkortet og i kalkulatorene.
   Status 25.12.2026: Teoriprøven og Klagehjelpen krever innlogging
   for uinnloggede (sign-in-side), og alle Gumroad-produktene er upubliserte.
   ============================================================ */
const PRODUCTS = {
  teoriproven:   { live: true, url: "https://teoriproven-b.apps.grok.bot",                label: "Åpne Teoriprøven", cta: "Åpne Teoriprøven", name: "Teoriprøven" },
  klagehjelpen:  { live: true, url: "https://klagehjelpen.apps.grok.bot",                 label: "Åpne Klagehjelpen", cta: "Lag ferdig brev i Klagehjelpen", name: "Klagehjelpen" },
  skattepakke:   { live: true,  url: "https://buy.stripe.com/6oUdR9eip0cSe17dqk1Jm02",     label: "Kjøp Skattepakken (390 kr)", cta: "Kjøp Årsoppgjør- og Skattepakke (390 kr)", name: "Skattepakken" },
  byggkalk:      { live: true,  url: "https://buy.stripe.com/4gMaEX5LT4t8f5bae81Jm03",     label: "Kjøp ByggKalk (390 kr)", cta: "Kjøp ByggKalk v1 (390 kr)", name: "ByggKalk" },
  privatokonomi: { live: true,  url: "https://buy.stripe.com/14AcN55LT6BgbSZfys1Jm01",     label: "Kjøp Privatøkonomi og Boliglån (299 kr)", cta: "Kjøp Privatøkonomi og Boliglån (299 kr)", name: "Privatøkonomi og Boliglån" }
};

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
    if (!lev) throw new Error("Oppgi en gyldig overtakelsesdato (leveringsdato).");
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
        effectiveDeadlineText: formatNO(effective),
        // Absolutt frist avskjærer 2-månedersfristen når 2-månedersfristen er senere.
        absoluteCuts: rel.getTime() > deadline.getTime(),
        effectiveDaysLeft: daysBetween(today, effective),
        effectiveWithin: daysBetween(today, effective) >= 0
      };
    }
    return res;
  }

  // ---------- EU 261/2004 ----------
  var BANDS = {
    a: { base: 250, reroute: 120, care: 2, label: "opptil 1 500 km" },
    b: { base: 400, reroute: 180, care: 3, label: "over 1 500 km til og med 3 500 km, eller innenfor EØS over 1 500 km" },
    c: { base: 600, reroute: 240, care: 4, label: "over 3 500 km utenfor EØS" }
  };
  // Art. 3 nr. 1: virkeområde.
  var SCOPE = {
    "avgang-eos": true,
    "ankomst-eos-selskap": true,
    "ankomst-tredjeland-selskap": false,
    "utenfor": false
  };
  // Norsk tusenskille: «600.000», «1.200.000», «1.200.000,50», «600 000». «600.50» er desimalpunktum.
  function normTall(v) {
    if (typeof v !== "string") return v;
    var s = v.trim().replace(/[\s\u00a0\u202f]/g, "");
    if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
    return s.replace(",", ".");
  }
  function num(v) {
    if (v === undefined || v === null || v === "") return undefined;
    var n = Number(normTall(v));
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
    var out = { event: event, band: band, base: b.base, amount: 0, reduced: false, conditional: false, exception: null, reasons: [], inScope: true, scope: null, extraordinary: !!input.extraordinary, notes: [] };

    // Virkeområde (art. 3 nr. 1). Uten oppgitt virkeområde regnes flygingen som omfattet (bakoverkompatibelt);
    // skjemaet krever at brukeren velger.
    if (input.scope !== undefined && input.scope !== null && input.scope !== "") {
      if (!Object.prototype.hasOwnProperty.call(SCOPE, input.scope)) throw new Error("Velg hvor flygingen gikk, og hvilket flyselskap som fløy.");
      out.scope = input.scope;
      if (!SCOPE[input.scope]) {
        out.inScope = false;
        out.amount = 0;
        out.reasons.push(input.scope === "utenfor"
          ? "Flygingen omfattes ikke av EU 261/2004: både avreise og ankomst er utenfor EU/EØS (art. 3 nr. 1). Standardkompensasjon etter forordningen gjelder derfor ikke."
          : "Flygingen omfattes ikke av EU 261/2004: ved ankomst i EU/EØS fra et land utenfor EU/EØS gjelder forordningen bare når flyselskapet er fra EU/EØS (art. 3 nr. 1 bokstav b). Et flyselskap utenfor EU/EØS gir derfor ikke rett til standardkompensasjon.");
        out.notes.push("Lokale regler i avreiselandet eller flyselskapets egne vilkår kan gi andre rettigheter.");
        return out;
      }
    }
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
    }
    if (input.extraordinary) {
      out.reasons.push("Ekstraordinære omstendigheter som ikke kunne vært unngått selv om alle rimelige tiltak var truffet, fritar bare for standardkompensasjonen, jf. art. 5 nr. 3. Det er flyselskapet som må bevise at slike omstendigheter forelå. At flyselskapet viser til dem, er ikke nok. Tekniske feil er i utgangspunktet ikke ekstraordinære.");
      out.notes.push("Selv ved ekstraordinære omstendigheter har du fortsatt rett til forpleining (mat, drikke og eventuelt overnatting) og til refusjon av billettprisen eller omruting, jf. art. 5 nr. 1 bokstav a og b, art. 8 og art. 9.");
    }
    // A3: forpleining ved forsinket avgang, art. 6 nr. 1.
    out.notes.push("Blir avgangen forsinket med minst " + b.care + " timer (" + b.label + "), har du rett til forpleining, jf. art. 6 nr. 1. Er avgangen forsinket med minst 5 timer, kan du kreve billettprisen refundert, jf. art. 6 nr. 1 bokstav c iii og art. 8 nr. 1 bokstav a.");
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
    var ubrukt = Math.max(0, t.personfradrag - Math.max(0, S - Math.min(S * t.minstPct, t.minstMaks)));
    var skattefrittUtbytte = ubrukt / t.oppjustering;
    var bruttoBehov = behov <= skattefrittUtbytte ? behov : skattefrittUtbytte + (behov - skattefrittUtbytte) / (1 - divRate);
    var utbytte = Math.min(etter, bruttoBehov);
    var utbytteskatt = Math.max(0, utbytte * t.oppjustering - ubrukt) * t.selskap;
    var nettoUtbytte = utbytte - utbytteskatt;
    var beholdt = etter - utbytte;
    var privat = nettoLonn + nettoUtbytte;
    return {
      lonn: S, aga: aga, selskapsskatt: selskapsskatt, utbytte: utbytte,
      nettoLonn: nettoLonn, nettoUtbytte: nettoUtbytte, utbytteskatt: utbytteskatt,
      restPersonfradrag: Math.max(0, ubrukt - utbytte * t.oppjustering),
      privat: privat, beholdt: beholdt, total: privat + beholdt,
      dekket: privat >= W - 1,
      skatt: aga + selskapsskatt + skattLonn(S, t) + utbytteskatt
    };
  }

  /**
   * input: { profit, withdrawal, year: 2026|2027, highRisk: bool, sickFromDay1: bool }
   */
  // L4: bare 2026 og 2027 har satser. Ukjent år gir feil i stedet for stille å bli 2027.
  // Utelatt år (undefined/null/"") bruker 2027, som er standardvalget i skjemaet.
  function taxYear(year) {
    if (year === undefined || year === null || year === "") return 2027;
    var y = typeof year === "number" ? year : (typeof year === "string" && /^\s*\d{4}\s*$/.test(year) ? Number(year) : NaN);
    if (y === 2026 || y === 2027) return y;
    throw new Error("Ukjent inntektsår: " + String(year) + ". Velg 2026 eller 2027.");
  }

  // 6G fra 01.05.2026 (NAV). 1G for 2027 fastsettes i mai 2027.
  var G6 = 819294;
  var DIVRATE = 0.22 * 1.72; // 37,84 %

  function enkVsAs(input) {
    var year = taxYear(input.year);
    var t = TAX[year];
    var P = num(input.profit), W = num(input.withdrawal);
    if (P === undefined || P < 0) throw new Error("Oppgi forventet årsoverskudd (0 eller mer).");
    if (W === undefined || W < 0) throw new Error("Oppgi hvor mye du vil ta ut privat (0 eller mer).");

    var enkSkatt = skattENK(P, t);
    var enkNetto = P - enkSkatt;
    var enkPrivat = Math.min(W, enkNetto);
    var enk = { skatt: enkSkatt, netto: enkNetto, privat: enkPrivat, beholdt: enkNetto - enkPrivat, total: enkNetto, dekket: enkNetto >= W - 1 };

    // Søk beste lønn i AS: først dekke ønsket uttak, deretter mest samlet verdi (privat + beholdt i selskapet).
    // L1: grovt søk, alle knekkpunkter (nedre grense trygdeavgift, slutt på opptrapping, minstefradragstak,
    // start alminnelig inntekt, trinnskattens trinn), og finjustering ned til 0,001 kr rundt de beste kandidatene.
    var maxS = P / (1 + t.aga);
    var best = null;
    var top = [];
    function consider(S) {
      S = Math.max(0, Math.min(maxS, S));
      var sc = asScenario(P, W, S, t);
      top.push(sc);
      if (!best) { best = sc; return; }
      if (sc.dekket !== best.dekket) { if (sc.dekket) best = sc; return; }
      if (sc.dekket) { if (sc.total > best.total + 1e-9) best = sc; }
      else if (sc.privat > best.privat + 1e-9) best = sc;
    }
    var steps = 400;
    for (var i = 0; i <= steps; i++) consider(maxS * i / steps);
    var kinks = [0, maxS, t.nedre, t.opptrapping * t.nedre / (t.opptrapping - t.trygdLonn), t.minstMaks / t.minstPct, t.personfradrag / (1 - t.minstPct)];
    t.trinn.forEach(function (x) { kinks.push(x[0]); });
    kinks.forEach(function (S) { if (S >= 0 && S <= maxS) { consider(S); consider(S - 0.01); consider(S + 0.01); } });
    // Kandidater nær beste: samme dekning og innen 50 kr av beste verdi.
    var span = maxS / steps;
    var pool = top.filter(function (sc) { return sc.dekket === best.dekket; })
      .sort(function (x, y) { return best.dekket ? y.total - x.total : y.privat - x.privat; }).slice(0, 12);
    pool.forEach(function (c) {
      var lo = Math.max(0, c.lonn - span), hi = Math.min(maxS, c.lonn + span);
      for (var j = 0; j <= 80; j++) consider(lo + (hi - lo) * j / 80);
    });
    var c2 = best.lonn, w2 = span / 40;
    for (var k = 0; k <= 200; k++) consider(c2 - w2 + 2 * w2 * k / 200);
    var c3 = best.lonn;
    for (var m = 0; m <= 400; m++) consider(c3 - 2 + 4 * m / 400);
    var c4 = best.lonn;
    for (var q = 0; q <= 400; q++) consider(c4 - 0.02 + 0.04 * q / 400);
    var as = best;

    var diff = as.total - enk.total;
    // M1: beholdt overskudd i AS er bare skattlagt med 22 %. Tas det ut som utbytte senere, kommer 37,84 % utbytteskatt.
    var minstLonn = Math.min(as.lonn * t.minstPct, t.minstMaks);
    var ubruktPersonfradrag = Math.max(0, t.personfradrag - Math.max(0, as.lonn - minstLonn));
    var latentUtbytteskatt = Math.max(0, as.beholdt * t.oppjustering - as.restPersonfradrag) * t.selskap;
    var asEtterUtbytte = as.privat + as.beholdt - latentUtbytteskatt;
    as.latentUtbytteskatt = latentUtbytteskatt;
    as.totalEtterUtbytte = asEtterUtbytte;
    var diffEtter = asEtterUtbytte - enk.total;

    // K1: sykepengegrunnlag. AS = lønnen (maks 6G), ENK = overskuddet (maks 6G, forenklet).
    var asGrunnlag = Math.min(as.lonn, G6);
    var enkGrunnlag = Math.min(P, G6);
    var syk = {
      g6: G6,
      asGrunnlag: asGrunnlag, asAarssats: asGrunnlag,
      enkGrunnlag: enkGrunnlag, enkAarssats: enkGrunnlag * 0.8,
      enkForsikring100: enkGrunnlag
    };
    syk.asLavere = syk.asAarssats < syk.enkAarssats - 0.5;
    var krTxt = function (n) { return Math.round(n).toLocaleString("nb-NO").replace(/\u00a0/g, " "); };
    var sykTxt = "Sykepengegrunnlag: AS 100 % av lønn " + krTxt(as.lonn) + " kr" + (as.lonn > G6 ? " (begrenset til 6G)" : "") + " = " + krTxt(syk.asAarssats) + " kr/år; ENK 80 % av " + krTxt(enkGrunnlag) + " kr = " + krTxt(syk.enkAarssats) + " kr/år. Sykepengegrunnlaget kan ikke overstige 6G (819 294 kr fra 01.05.2026; 1G for 2027 fastsettes i mai 2027).";
    var sykAdvarsel = syk.asLavere
      ? "Advarsel: Med valgt lønn på " + krTxt(as.lonn) + " kr gir AS lavere sykepenger per år (" + krTxt(syk.asAarssats) + " kr) enn ENK (" + krTxt(syk.enkAarssats) + " kr). AS er bare best de første 16 dagene. Lønnen i AS må settes høyere, opp mot " + krTxt(Math.min(enkGrunnlag * 0.8, G6)) + " kr, for at AS skal gi like gode sykepenger per år som ENK."
      : "";

    var reasons = [];
    var warnings = [];
    var rec;
    var sickDecided = false;
    if (input.highRisk) {
      rec = "AS";
      reasons.push("Ved høy økonomisk risiko eller ansatte begrenser AS som hovedregel det personlige ansvaret til innskutt kapital, men ikke hvis du har stilt personlig garanti eller kausjon. I ENK hefter du personlig for hele virksomhetens gjeld.");
    } else if (input.sickFromDay1 && diff > -15000 && !syk.asLavere) {
      rec = "AS";
      sickDecided = true;
      reasons.push("Som ansatt i eget AS har du sykepenger med 100 % fra første dag av lønnen (arbeidsgiverperioden de første 16 dagene). I ENK gir folketrygden 80 % fra dag 17.");
      reasons.push(sykTxt);
    } else if (input.sickFromDay1 && diff > -15000 && syk.asLavere) {
      // K1: sykepengevalget skal ikke alene gi anbefaling AS når valgt lønn gir lavere årssats enn ENK.
      warnings.push(sykAdvarsel);
    }
    if (!rec) {
      if (diff > 10000) { rec = "AS"; reasons.push("Med disse tallene gir AS omtrent " + krTxt(diff) + " kr mer samlet før utbytteskatt på det som står igjen i AS, fordi overskudd som blir stående i selskapet bare skattlegges med 22 %."); }
      else if (diff < -10000) { rec = "ENK"; reasons.push("Med disse tallene gir ENK omtrent " + krTxt(-diff) + " kr mer samlet etter skatt. ENK er også enklere og har ikke krav om aksjekapital."); }
      else { rec = "Omtrent likt"; reasons.push("Skatteforskjellen er under 10 000 kr. Da veier ansvar, sykepenger, administrasjon og aksjekapital på 30 000 kr tyngst."); }
    } else {
      reasons.push("Samlet verdi før utbytteskatt på det som står igjen i AS (privat uttak + det som blir stående): ENK " + krTxt(enk.total) + " kr, AS " + krTxt(as.total) + " kr.");
    }
    // M1: alltid vis verdien etter senere utbytteskatt.
    reasons.push("Hvis det som står igjen i AS tas ut som utbytte senere (37,84 % utbytteskatt, etter ubrukt personfradrag og uten skjermingsfradrag): AS " + krTxt(asEtterUtbytte) + " kr mot ENK " + krTxt(enk.total) + " kr" +
      (Math.abs(diffEtter) < 0.5 ? " (likt)." : ", altså " + krTxt(Math.abs(diffEtter)) + " kr " + (diffEtter > 0 ? "mer" : "mindre") + " i AS.") +
      " I ENK er alt ferdig beskattet privat.");
    if (rec === "AS" && diffEtter < -10000) {
      warnings.push("Merk: Etter 37,84 % utbytteskatt på det som står igjen i AS gir ENK omtrent " + krTxt(-diffEtter) + " kr mer. AS-fordelen over gjelder bare så lenge overskuddet blir stående i selskapet.");
    }
    if (input.sickFromDay1 && !sickDecided) {
      reasons.push(sykTxt);
      if (syk.asLavere && warnings.indexOf(sykAdvarsel) < 0) warnings.push(sykAdvarsel);
      if (!syk.asLavere && rec !== "AS") reasons.push("Sykepenger fra dag 1 taler for AS, men bare hvis lønnen i AS er høy nok.");
    }
    // M2: frivillig sykepengeforsikring for ENK.
    var forsikring = "ENK kan tegne forsikring hos Nav: 80 % fra dag 1 (2,9 %), 100 % fra dag 17 (1,24 %) eller 100 % fra dag 1 (6,1 %) av premiegrunnlaget, maks 6G (819 294 kr).";
    return { year: year, profit: P, withdrawal: W, enk: enk, as: as, difference: diff, differenceAfterDividend: diffEtter, sickPay: syk, recommendation: rec, reasons: reasons, warnings: warnings, insuranceNote: forsikring };
  }


  // ---------- Produktlenker styrt av PRODUCTS ----------
  function escAttr(v) {
    return String(v).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function safeUrl(u) {
    return typeof u === "string" && /^https:\/\/[a-z0-9.-]+(\/[^\s"<>]*)?$/i.test(u) ? u : "";
  }
  /**
   * Returnerer en lenke bare når produktet har live === true og URL-en er https.
   * Ellers returneres et ikke-klikkbart «Kommer»-merke uten href.
   * kind: "card" (produktkort) | "btn" | "btn secondary" (kalkulator-CTA)
   */
  function productCta(key, kind, text, products) {
    var list = products || PRODUCTS;
    var p = list[key];
    var label = text || (p && (kind === "card" ? p.label : p.cta)) || "";
    var url = p && p.live === true ? safeUrl(p.url) : "";
    if (url) {
      var cls = kind === "card" ? "" : ' class="' + escAttr(kind || "btn") + '"';
      return "<a" + cls + ' href="' + escAttr(url) + '" rel="noopener">' + escAttr(label) + "</a>";
    }
    var name = p && p.name ? p.name : label;
    return '<span class="coming' + (kind === "card" ? " coming-card" : " coming-btn") + '"><span class="badge">Kommer</span> <span class="coming-text">' + escAttr(name) + " er ikke åpnet ennå</span></span>";
  }
  function applyProductCards(doc) {
    var cards = doc.querySelectorAll("[data-product]");
    for (var i = 0; i < cards.length; i++) {
      var slot = cards[i].querySelector("[data-product-cta]");
      if (slot) slot.innerHTML = productCta(cards[i].getAttribute("data-product"), "card");
    }
  }

  var api = {
    parseISODate: parseISODate, addYears: addYears, addMonths: addMonths,
    reklamasjon: reklamasjon, eu261: eu261, enkVsAs: enkVsAs,
    skattENK: function (p, y) { return skattENK(p, TAX[taxYear(y)]); },
    skattLonn: function (s, y) { return skattLonn(s, TAX[taxYear(y)]); },
    G6: G6,
    TAX: TAX,
    PRODUCTS: PRODUCTS,
    productCta: productCta
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RosasenVerktoy = api;

  // ---------- Nettleser ----------
  if (typeof document === "undefined") return;

  applyProductCards(document);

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
      var rel = r.relative;
      var h;
      if (rel && rel.absoluteCuts) {
        // M2: absolutt frist avskjærer 2-månedersfristen.
        h = "<p class=\"big\">" + (rel.effectiveWithin ? "Reklamer senest " + esc(rel.effectiveDeadlineText) + " (absolutt frist)" : "Fristen er utløpt " + esc(rel.effectiveDeadlineText) + " (absolutt frist)") + "</p>";
      } else {
        h = "<p class=\"big\">" + (r.expired ? "Fristen er utløpt" : "Fristen løper ut " + esc(r.deadlineText)) + "</p>";
      }
      h += "<dl>";
      h += "<dt>Absolutt frist (" + r.years + " år etter overtakelse)</dt><dd>" + esc(r.deadlineText) + "</dd>";
      if (rel && rel.absoluteCuts) {
        h += "<dt>Dager igjen til absolutt frist</dt><dd>" + (rel.effectiveWithin ? rel.effectiveDaysLeft + " dager" : "Utløpt for " + Math.abs(rel.effectiveDaysLeft) + " dager siden") + "</dd>";
        h += "<dt>2-månedersfristen etter oppdagelse</dt><dd>" + esc(rel.deadlineText) + " – avskåret av den absolutte fristen. Siste frist er " + esc(rel.effectiveDeadlineText) + (rel.effectiveWithin ? ", " + (rel.effectiveDaysLeft === 0 ? "siste dag i dag" : rel.effectiveDaysLeft + " dager igjen") : ", utløpt for " + Math.abs(rel.effectiveDaysLeft) + " dager siden") + "</dd>";
      } else {
        h += "<dt>Dager igjen</dt><dd>" + (r.expired ? "Utløpt for " + Math.abs(r.daysLeft) + " dager siden" : r.daysLeft + " dager") + "</dd>";
        if (rel) {
          h += "<dt>2-månedersfristen etter oppdagelse</dt><dd>" + esc(rel.deadlineText) + " – " + (rel.within ? "innenfor, " + rel.daysLeft + " dager igjen" : "passert for " + Math.abs(rel.daysLeft) + " dager siden") + "</dd>";
        } else {
          h += "<dt>2-månedersfristen</dt><dd>Ikke beregnet. Oppgi når feilen ble oppdaget, eller burde ha blitt oppdaget.</dd>";
        }
      }
      h += "</dl>";
      if (rel && rel.absoluteCuts) h += "<p class=\"note\">2-månedersfristen ville løpt til " + esc(rel.deadlineText) + ", men reklamasjon må senest skje " + r.years + " år etter at varen ble levert (overtatt), jf. forbrukerkjøpsloven § 27 annet ledd. Den absolutte fristen " + esc(r.deadlineText) + " avskjærer derfor 2-månedersfristen.</p>";
      if (r.futureDelivery) h += "<p class=\"note\">Overtakelsesdatoen (leveringsdatoen) ligger fram i tid. Kontroller datoen.</p>";
      if (rel && rel.beforeDiscovery) h += "<p class=\"note\">Datoen feilen ble oppdaget ligger før overtakelse (levering). Kontroller datoene.</p>";
      if (rel && !rel.absoluteCuts && !rel.within && !r.expired) h += "<p class=\"note\">Du må reklamere innen rimelig tid etter at du oppdaget eller burde ha oppdaget mangelen. To måneder er alltid rimelig tid, men en senere reklamasjon kan fortsatt være rettidig. Vurder å reklamere straks.</p>";
      if (r.expired && r.years === 2) h += "<p class=\"note\">Gjelder femårsfristen for denne varen, kan kravet fortsatt være i behold.</p>";
      if (r.expired) h += "<p class=\"note\">Kravet kan likevel være i behold dersom selgeren har opptrådt grovt uaktsomt eller for øvrig i strid med redelighet og god tro (forbrukerkjøpsloven § 27 fjerde ledd), ved mangel etter § 16 første ledd bokstav d, eller dersom selgeren ved garanti eller annen avtale har påtatt seg ansvar i lengre tid.</p>";
      h += "<p class=\"note\">Faller fristen på en lørdag, søndag eller helligdag, er det ikke sikkert at den flyttes til neste virkedag. Reklamer før en slik fristdag.</p>";
      h += "<p>" + productCta("klagehjelpen", "btn", "Lag ferdig reklamasjonsbrev i Klagehjelpen") + "</p>";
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
        var h = +normTall(fFly.elements.timer.value) || 0, m = +normTall(fFly.elements.minutter.value) || 0;
        var r = eu261({
          event: fFly.elements.hendelse.value,
          band: fFly.elements.avstand.value,
          arrivalDelayMinutes: kans ? undefined : h * 60 + m,
          notice: fFly.elements.varsel.value,
          rerouted: kans && fFly.elements.omrutet.checked,
          earlierDepartureMinutes: fFly.elements.tidligere.value,
          rerouteArrivalMinutes: fFly.elements.omrutingAnkomst.value,
          extraordinary: fFly.elements.ekstraordinaer.checked,
          scope: fFly.elements.virkeomraade.value
        });
        if (!fFly.elements.virkeomraade.value) throw new Error("Velg hvor flygingen gikk, og hvilket flyselskap som fløy.");
        var html;
        if (!r.inScope) {
          html = "<p class=\"big\">Omfattes ikke av EU 261/2004</p><ul>";
        } else {
          html = "<p class=\"big\">" + (r.conditional ? "Mulig kompensasjon: " : "Kompensasjon: ") + r.amount + " EUR per passasjer</p><ul>";
        }
        r.reasons.forEach(function (x) { html += "<li>" + esc(x) + "</li>"; });
        html += "</ul>";
        r.notes.forEach(function (x) { html += "<p class=\"note\">" + esc(x) + "</p>"; });
        if (r.inScope) html += "<p class=\"note\">Gjelder når flygingen går fra EU/EØS, eller til EU/EØS med et flyselskap fra EU/EØS (art. 3 nr. 1). Du kan i tillegg ha rett til refusjon, omruting og forpleining.</p>";
        html += "<p>" + productCta("klagehjelpen", "btn", "Lag ferdig kravbrev i Klagehjelpen") + "</p>";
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
      h += "</ul>";
      r.warnings.forEach(function (x) { h += "<p class=\"warn\">" + esc(x) + "</p>"; });
      h += "<div class=\"tablewrap\"><table><caption>Sammenligning for " + r.year + "</caption><thead><tr><th scope=\"col\">Post</th><th scope=\"col\">ENK</th><th scope=\"col\">AS</th></tr></thead><tbody>";
      var rows = [
        ["Skatt og avgifter totalt", kr(k.skatt), kr(a.skatt)],
        ["Lønn fra AS (brutto)", "–", kr(a.lonn)],
        ["AGA (sone I, 14,1 %)", "–", kr(a.aga)],
        ["Selskaps&shy;skatt 22 %", "–", kr(a.selskapsskatt)],
        ["Utbytte (brutto)", "–", kr(a.utbytte)],
        ["Til privat etter skatt", kr(k.privat), kr(a.privat)],
        ["Blir stående etter skatt", kr(k.beholdt), kr(a.beholdt)],
        ["Samlet verdi før utbytteskatt på det som står igjen i AS", kr(k.total), kr(a.total)],
        ["Latent utbytteskatt på det som står igjen i AS (37,84 %, etter ubrukt personfradrag)", "– (ferdig beskattet privat)", kr(a.latentUtbytteskatt)],
        ["Samlet verdi hvis beholdt i AS tas ut som utbytte senere", kr(k.total), kr(a.totalEtterUtbytte)],
        ["Ønsket uttak dekket", k.dekket ? "Ja" : "Nei", a.dekket ? "Ja" : "Nei"],
        ["Sykepenger", "80 % fra dag 17", "100 % fra dag 1 av lønnen (som ansatt)"],
        ["Sykepengegrunnlag per år", "80 % av " + kr(r.sickPay.enkGrunnlag) + " = " + kr(r.sickPay.enkAarssats), "100 % av " + kr(r.sickPay.asGrunnlag) + " = " + kr(r.sickPay.asAarssats)],
        ["Personlig ansvar", "Ubegrenset", "Som hovedregel begrenset til innskutt kapital (ikke ved personlig garanti eller kausjon; styreansvar kan gjelde)"],
        ["Kapitalkrav", "Ingen", "Minst 30 000 kr i aksjekapital"]
      ];
      rows.forEach(function (x) { h += "<tr><th scope=\"row\">" + x[0] + "</th><td>" + x[1] + "</td><td>" + x[2] + "</td></tr>"; });
      h += "</tbody></table></div>";
      h += "<p class=\"note sykeforsikring\">" + esc(r.insuranceNote) + "</p>";
      h += "<p class=\"note\">Sykepengegrunnlaget er lønnen i AS og (forenklet) overskuddet i ENK, begge begrenset til 6G. For ENK er grunnlaget i hovedsak gjennomsnittet av pensjonsgivende inntekt de tre siste årene.</p>";
      h += "<p class=\"note\">Veiledende beregning med vedtatte satser for " + r.year + ". AS-et velger lønn og utbytte som gir mest samlet verdi når ønsket uttak er dekket. Forutsetninger: ingen annen inntekt, ingen skjermingsfradrag, ingen OTP, feriepenger inngår i bruttolønnen, arbeidsgiveravgift sone I. Skatt på beholdt overskudd i AS ved senere utbytte (37,84 %) er vist som egen rad og er ikke trukket i «Samlet verdi før utbytteskatt». Satsene gjelder ikke tiltakssonen (Finnmark og Nord-Troms), der skatt på alminnelig inntekt er 18,5 %. Ikke individuell skatterådgivning.</p>";
      h += "<p class=\"cta-row\">" + productCta("skattepakke", "btn") + " " + productCta("byggkalk", "btn secondary") + "</p>";
      show(out, h, false);
    } catch (err) { show(out, "<p>" + esc(err.message) + "</p>", true); }
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
