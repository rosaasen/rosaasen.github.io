/* ROSÅSEN AS – beregningsmodul for fem kalkulatorer.
   Ren JavaScript uten avhengigheter. Virker i nettleser (window.RosaasenCalc)
   og i Node (require("./calculators.js")). Ingen nettverkskall. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RosaasenCalc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------- Felles hjelpere ----------
  function CalcError(msg) { var e = new Error(msg); e.name = "CalcError"; return e; }

  /** Tolker tall fra input. Godtar komma som desimaltegn og mellomrom som tusenskille. */
  function parseNum(v) {
    if (typeof v === "number") return v;
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim().replace(/[\s\u00a0\u202f]/g, "");
    if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
    s = s.replace(",", ".");
    if (s === "" || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
    return Number(s);
  }

  function num(v, label, opt) {
    opt = opt || {};
    var n = parseNum(v);
    if (opt.optional && (v === "" || v === null || v === undefined)) return opt.def !== undefined ? opt.def : 0;
    if (!isFinite(n)) throw CalcError(label + ": skriv inn et gyldig tall.");
    if (opt.min !== undefined && n < opt.min) throw CalcError(label + ": kan ikke være mindre enn " + String(opt.min).replace(".", ",") + ".");
    if (opt.max !== undefined && n > opt.max) throw CalcError(label + ": kan ikke være større enn " + String(opt.max).replace(".", ",") + ".");
    return n;
  }

  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function finite(x) { return typeof x === "number" && isFinite(x); }

  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m) { return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }

  function parseISODate(s, label) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw CalcError(label + ": velg en gyldig dato.");
    var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) throw CalcError(label + ": velg en gyldig dato.");
    return { y: y, m: m, d: d };
  }
  function toISO(p) { return String(p.y).padStart(4, "0") + "-" + String(p.m).padStart(2, "0") + "-" + String(p.d).padStart(2, "0"); }
  function utc(p) { return Date.UTC(p.y, p.m - 1, p.d); }
  function fromUtc(t) { var d = new Date(t); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function addDays(p, n) { return fromUtc(utc(p) + n * 86400000); }
  /** Hele fylte år mellom to datoer (29. feb fyller år 1. mars i ikke-skuddår). */
  function fullYears(from, to) {
    var years = to.y - from.y;
    var before = to.m < from.m || (to.m === from.m && to.d < from.d);
    if (from.m === 2 && from.d === 29 && !isLeap(to.y) && to.m === 2 && to.d === 28) before = false;
    if (before) years--;
    return years;
  }

  // ---------- 1. Boliglån ----------
  var TAX_INTEREST = 0.22;

  function annuityPayment(P, annualRatePct, n) {
    if (P === 0 || n === 0) return 0;
    var r = annualRatePct / 100 / 12;
    if (r === 0) return P / n;
    var f = Math.pow(1 + r, n);
    return P * r * f / (f - 1);
  }

  /** Simulerer nedbetaling måned for måned. Ekstra avdrag går til å korte ned løpetiden. */
  function simulate(P, annualRatePct, n, fee, extraMonthly, lump) {
    var r = annualRatePct / 100 / 12;
    var base = annuityPayment(P, annualRatePct, n);
    var bal = Math.max(0, P - lump);
    var months = 0, interest = 0, fees = 0, paid = 0;
    var first = null;
    var eps = 0.005;
    if (bal <= eps) {
      return { months: 0, interest: 0, fees: 0, paid: lump > P ? P : lump, basePayment: base, first: { payment: 0, interest: 0, fee: 0 } };
    }
    // Uten ekstra avdrag er lånet nedbetalt etter n terminer. Avrunding ved svært høy rente
    // kan ellers gi en ørliten rest; den gjøres opp i siste termin.
    var limit = extraMonthly > 0 ? n + 1 : n;
    while (bal > eps && months < limit) {
      var i = bal * r;
      var due = base + extraMonthly;
      if (due < i) due = i; // avrunding: terminbeløpet skal alltid dekke renten
      var payToLoan = Math.min(due, bal + i);
      if (months + 1 === limit && extraMonthly === 0) payToLoan = bal + i;
      var principalPaid = payToLoan - i;
      bal -= principalPaid;
      months++;
      interest += i;
      fees += fee;
      paid += payToLoan + fee;
      if (!first) first = { payment: payToLoan + fee, interest: i, fee: fee };
      if (bal <= eps) bal = 0;
    }
    return { months: months, interest: interest, fees: fees, paid: paid + Math.min(lump, P), basePayment: base, first: first };
  }

  function boliglan(input) {
    input = input || {};
    var P = num(input.amount, "Lånebeløp", { min: 0, max: 1e12 });
    var rate = num(input.rate, "Nominell rente", { min: 0, max: 100 });
    var years = num(input.years, "Løpetid", { min: 1, max: 40 });
    if (Math.abs(years - Math.round(years)) > 1e-9) throw CalcError("Løpetid: oppgi hele år.");
    years = Math.round(years);
    var fee = num(input.fee, "Termingebyr", { optional: true, def: 0, min: 0, max: 1e6 });
    var extra = num(input.extraMonthly, "Ekstra avdrag per måned", { optional: true, def: 0, min: 0, max: 1e12 });
    var lump = num(input.lumpSum, "Engangsbeløp", { optional: true, def: 0, min: 0, max: 1e12 });
    var n = years * 12;

    var plan = simulate(P, rate, n, fee, 0, 0);
    var withExtra = (extra > 0 || lump > 0) ? simulate(P, rate, n, fee, extra, lump) : plan;

    function monthView(sim) {
      var f = sim.first;
      var ded = f.interest * TAX_INTEREST;
      return {
        gross: round2(f.payment),
        interest: round2(f.interest),
        taxDeduction: round2(ded),
        net: round2(f.payment - ded)
      };
    }

    var savedMonths = Math.max(0, plan.months - withExtra.months);
    var stress = [1, 2, 3].map(function (pp) {
      var rr = rate + pp;
      var s = simulate(P, rr, n, fee, 0, 0);
      var mv = monthView(s);
      return { plus: pp, rate: rr, gross: mv.gross, net: mv.net, interest: mv.interest };
    });

    var res = {
      amount: P, rate: rate, years: years, months: n, fee: fee,
      monthlyRate: rate / 100 / 12,
      annuity: round2(plan.basePayment),
      plan: {
        months: plan.months,
        first: monthView(plan),
        totalInterest: round2(plan.interest),
        totalInterestNet: round2(plan.interest * (1 - TAX_INTEREST)),
        totalFees: round2(plan.fees),
        totalPaid: round2(plan.paid)
      },
      extra: {
        extraMonthly: extra, lumpSum: lump,
        applied: extra > 0 || lump > 0,
        months: withExtra.months,
        first: monthView(withExtra),
        totalInterest: round2(withExtra.interest),
        totalInterestNet: round2(withExtra.interest * (1 - TAX_INTEREST)),
        totalPaid: round2(withExtra.paid),
        interestSaved: round2(plan.interest - withExtra.interest),
        interestSavedNet: round2((plan.interest - withExtra.interest) * (1 - TAX_INTEREST)),
        monthsSaved: savedMonths,
        yearsSaved: Math.floor(savedMonths / 12),
        restMonthsSaved: savedMonths % 12
      },
      stress: stress
    };
    var flat = [res.annuity, res.plan.totalInterest, res.plan.first.gross, res.extra.totalInterest];
    for (var k = 0; k < flat.length; k++) if (!finite(flat[k])) throw CalcError("Tallene ble for store til å beregnes.");
    return res;
  }

  // ---------- 2. Feriepenger ----------
  // 1G: 130 160 kr fra 01.05.2025, 136 549 kr fra 01.05.2026 (Nav).
  // 6G-taket for tillegget over 60 år følger grunnbeløpet 31. desember i opptjeningsåret.
  var G_BY_PAYOUT_YEAR = {
    2026: { g: 130160, earningYear: 2025 },
    2027: { g: 136549, earningYear: 2026 }
  };

  function feriepenger(input) {
    input = input || {};
    var year = input.year === undefined || input.year === "" ? 2027 : Number(input.year);
    if (!G_BY_PAYOUT_YEAR[year]) throw CalcError("Utbetalingsår: velg 2026 eller 2027.");
    var basis = num(input.basis, "Feriepengegrunnlag", { min: 0, max: 1e10 });
    var monthly = num(input.monthlySalary, "Månedslønn", { optional: true, def: 0, min: 0, max: 1e9 });
    var scheme = String(input.scheme || "lov");
    if (scheme !== "lov" && scheme !== "tariff") throw CalcError("Ferielengde: velg 4 uker + 1 dag eller 5 uker.");
    var over60 = input.over60 === true || input.over60 === "true" || input.over60 === "on" || input.over60 === 1;
    var g = num(input.g, "Grunnbeløp (1G)", { optional: true, def: G_BY_PAYOUT_YEAR[year].g, min: 1, max: 1e7 });

    var rate = scheme === "tariff" ? 0.12 : 0.102;
    var holidayDays = scheme === "tariff" ? 30 : 25; // virkedager inkl. lørdager
    var ordinary = basis * rate;
    var cap = 6 * g;
    var extraBase = over60 ? Math.min(basis, cap) : 0;
    var extra60 = extraBase * 0.023;
    var total = ordinary + extra60;

    var deduction = monthly * holidayDays / 26;
    var june = monthly + total - deduction;

    return {
      year: year, earningYear: G_BY_PAYOUT_YEAR[year].earningYear,
      scheme: scheme, rate: rate, over60: over60,
      basis: basis, monthlySalary: monthly,
      g: g, cap6G: cap,
      holidayDays: holidayDays,
      ordinary: round2(ordinary),
      extra60: round2(extra60),
      extra60Capped: over60 && basis > cap,
      total: round2(total),
      deduction: round2(deduction),
      deductionShare: holidayDays + "/26",
      junePayout: round2(june),
      juneWithoutDeduction: round2(monthly + total),
      salaryAfterDeduction: round2(monthly - deduction)
    };
  }

  // ---------- 3. Oppsigelsestid ----------
  function noticeMonths(who, seniorityYears, age) {
    var m;
    if (seniorityYears < 5) m = 1;
    else if (seniorityYears < 10) m = 2;
    else m = 3;
    var extended = false;
    if (who === "arbeidsgiver" && seniorityYears >= 10 && age >= 50) {
      extended = true;
      if (age >= 60) m = 6;
      else if (age >= 55) m = 5;
      else m = 4;
    }
    return { months: m, extended: extended };
  }

  function oppsigelsestid(input) {
    input = input || {};
    var who = String(input.who || "");
    if (who !== "arbeidstaker" && who !== "arbeidsgiver") throw CalcError("Hvem sier opp: velg arbeidstaker eller arbeidsgiver.");
    var received = parseISODate(input.received, "Dato oppsigelsen ble mottatt");
    var start = parseISODate(input.employedFrom, "Ansettelsesdato");
    var birth = parseISODate(input.birthDate, "Fødselsdato");
    if (utc(start) > utc(received)) throw CalcError("Ansettelsesdato kan ikke være etter datoen oppsigelsen ble mottatt.");
    if (utc(birth) >= utc(start)) throw CalcError("Fødselsdato må være før ansettelsesdato.");
    var probation = input.probation === true || input.probation === "true" || input.probation === "on";
    var agreed = num(input.agreedMonths, "Avtalt oppsigelsestid", { optional: true, def: 0, min: 0, max: 24 });
    if (Math.abs(agreed - Math.round(agreed)) > 1e-9) throw CalcError("Avtalt oppsigelsestid: oppgi hele måneder.");
    agreed = Math.round(agreed);

    var seniorityYears = fullYears(start, received);
    var age = fullYears(birth, received);

    if (probation) {
      var days = 14;
      var last = addDays(received, days);
      return {
        who: who, probation: true,
        received: toISO(received), seniorityYears: seniorityYears, age: age,
        days: days, months: null,
        periodStart: toISO(received),
        lastDay: toISO(last),
        rule: "Prøvetid: 14 dager regnet fra dato til dato (arbeidsmiljøloven § 15-3 (7)).",
        agreedIgnored: agreed > 0
      };
    }

    var law = noticeMonths(who, seniorityYears, age);
    var months = Math.max(law.months, agreed);
    var sy = received.m === 12 ? received.y + 1 : received.y;
    var sm = received.m === 12 ? 1 : received.m + 1;
    var periodStart = { y: sy, m: sm, d: 1 };
    var endIndex = (sm - 1) + months - 1;
    var ey = sy + Math.floor(endIndex / 12);
    var em = (endIndex % 12) + 1;
    var lastDay = { y: ey, m: em, d: daysInMonth(ey, em) };

    var rule = "Oppsigelsestiden er " + law.months + " " + (law.months === 1 ? "måned" : "måneder") + " etter loven";
    if (law.extended) rule += " (forlenget fordi arbeidsgiver sier opp en arbeidstaker med minst 10 års ansiennitet som har fylt " + (age >= 60 ? 60 : age >= 55 ? 55 : 50) + " år)";
    if (who === "arbeidstaker" && seniorityYears >= 10 && age >= 50) rule += ". Når arbeidstakeren selv sier opp, er oppsigelsestiden høyst 3 måneder selv om vedkommende har fylt 50 år (§ 15-3 (3))";
    rule += ".";
    if (agreed > law.months) rule += " Avtalt oppsigelsestid på " + agreed + " måneder er lengre og gjelder.";
    else if (agreed > 0) rule += " Avtalt oppsigelsestid på " + agreed + " " + (agreed === 1 ? "måned" : "måneder") + " er ikke lengre enn lovens og endrer ikke resultatet.";

    return {
      who: who, probation: false,
      received: toISO(received), seniorityYears: seniorityYears, age: age,
      lawMonths: law.months, agreedMonths: agreed, months: months, extended: law.extended,
      periodStart: toISO(periodStart),
      lastDay: toISO(lastDay),
      rule: rule
    };
  }

  // ---------- 4. MVA ----------
  var VAT_RATES = [25, 15, 12, 0];
  var VAT_LIMIT = 50000;

  function mva(input) {
    input = input || {};
    var rate = num(input.rate, "MVA-sats", { min: 0, max: 100 });
    if (VAT_RATES.indexOf(rate) === -1) throw CalcError("MVA-sats: velg 25, 15, 12 eller 0 %.");
    var direction = String(input.direction || "eks");
    if (direction !== "eks" && direction !== "inkl") throw CalcError("Retning: velg beløp eks. MVA eller inkl. MVA.");
    var amount = num(input.amount, "Beløp", { min: 0, max: 1e12 });
    var f = rate / 100;
    var eks, vat, inkl;
    if (direction === "eks") { eks = amount; vat = amount * f; inkl = amount + vat; }
    else { inkl = amount; eks = amount / (1 + f); vat = inkl - eks; }

    var out = {
      rate: rate, direction: direction, amount: amount,
      eks: round2(eks), vat: round2(vat), inkl: round2(inkl)
    };

    // Påslag og margin (valgfritt)
    var hasCost = !(input.cost === undefined || input.cost === null || input.cost === "");
    if (hasCost) {
      var cost = num(input.cost, "Innkjøpspris eks. MVA", { min: 0, max: 1e12 });
      var mode = String(input.priceMode || "pris");
      var price;
      if (mode === "pris") price = num(input.price, "Utsalgspris eks. MVA", { min: 0, max: 1e12 });
      else if (mode === "paslag") {
        var mk = num(input.markup, "Påslag", { min: -100, max: 1e6 });
        price = cost * (1 + mk / 100);
      } else if (mode === "margin") {
        var mg = num(input.margin, "Dekningsgrad", { max: 99.99, min: -1e6 });
        price = cost / (1 - mg / 100);
      } else throw CalcError("Prisgrunnlag: velg utsalgspris, påslag eller dekningsgrad.");
      var db = price - cost;
      out.pricing = {
        cost: round2(cost), price: round2(price),
        contribution: round2(db),
        markupPct: cost > 0 ? round2(db / cost * 100) : null,
        marginPct: price > 0 ? round2(db / price * 100) : null,
        priceInclVat: round2(price * (1 + f)),
        vatOnPrice: round2(price * f)
      };
    }

    // 50 000-kronersgrensen (valgfritt)
    var hasTurn = !(input.turnover === undefined || input.turnover === null || input.turnover === "");
    if (hasTurn) {
      var turnover = num(input.turnover, "Omsetning siste 12 måneder", { min: 0, max: 1e12 });
      var invoice = num(input.invoice, "Ny faktura", { optional: true, def: 0, min: 0, max: 1e12 });
      var after = turnover + invoice;
      var alreadyOver = turnover > VAT_LIMIT;
      var crosses = !alreadyOver && after > VAT_LIMIT;
      out.limit = {
        turnover: round2(turnover), invoice: round2(invoice), total: round2(after),
        remainingBefore: round2(Math.max(0, VAT_LIMIT - turnover)),
        remainingAfter: round2(Math.max(0, VAT_LIMIT - after)),
        alreadyOver: alreadyOver,
        crosses: crosses,
        registrationRequired: alreadyOver || crosses,
        status: alreadyOver ? "over" : crosses ? "krysser" : (after === VAT_LIMIT ? "paa-grensen" : "under")
      };
    }
    return out;
  }

  // ---------- 5. Elbil-lading ----------
  function elbil(input) {
    input = input || {};
    var km = num(input.kmPerYear, "Kjørelengde per år", { min: 0, max: 1e7 });
    var cons = num(input.kwhPerMil, "Forbruk (kWh per mil)", { min: 0, max: 100 });
    var homeShare = num(input.homeShare, "Andel hjemmelading", { optional: true, def: 80, min: 0, max: 100 });
    var homePrice = num(input.homePrice, "Strømpris hjemme", { min: 0, max: 1000 });
    var loss = num(input.homeLoss, "Ladetap hjemme", { optional: true, def: 10, min: 0, max: 90 });
    var fastPrice = num(input.fastPrice, "Hurtigladepris", { optional: true, def: 0, min: 0, max: 1000 });
    var fossilUse = num(input.fossilLitresPerMil, "Forbruk fossilbil", { optional: true, def: 0, min: 0, max: 10 });
    var fossilPrice = num(input.fossilPrice, "Drivstoffpris", { optional: true, def: 0, min: 0, max: 1000 });

    var mil = km / 10;
    var battery = mil * cons;                 // kWh levert til batteriet
    var homeBattery = battery * homeShare / 100;
    var fastBattery = battery - homeBattery;
    var homeGrid = homeBattery / (1 - loss / 100); // kjøpt strøm inkl. ladetap
    var homeCost = homeGrid * homePrice;
    var fastCost = fastBattery * fastPrice;
    var total = homeCost + fastCost;
    var fossil = mil * fossilUse * fossilPrice;
    var saving = fossil - total;

    return {
      kmPerYear: km, mil: mil,
      kwhPerMil: cons, kwhPer100km: round2(cons * 10),
      homeShare: homeShare, fastShare: 100 - homeShare,
      batteryKwh: round2(battery),
      homeGridKwh: round2(homeGrid),
      fastKwh: round2(fastBattery),
      totalKwh: round2(homeGrid + fastBattery),
      homeCost: round2(homeCost),
      fastCost: round2(fastCost),
      totalCost: round2(total),
      perMonth: round2(total / 12),
      perMil: mil > 0 ? round2(total / mil) : 0,
      fossilCost: round2(fossil),
      saving: round2(saving),
      savingPct: fossil > 0 ? round2(saving / fossil * 100) : null
    };
  }

  return {
    parseNum: parseNum,
    boliglan: boliglan,
    feriepenger: feriepenger,
    oppsigelsestid: oppsigelsestid,
    mva: mva,
    elbil: elbil,
    annuityPayment: annuityPayment,
    G_BY_PAYOUT_YEAR: G_BY_PAYOUT_YEAR,
    VAT_LIMIT: VAT_LIMIT,
    _dates: { isLeap: isLeap, daysInMonth: daysInMonth, fullYears: fullYears, parseISODate: parseISODate }
  };
});
