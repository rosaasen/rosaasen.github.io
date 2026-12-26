/* ROSÅSEN AS – gratis fakturagenerator med KID (MOD10/MOD11).
   100 % klientside, ingen nettverkskall. Virker i nettleser (window.RosaasenFaktura)
   og i Node (require("./faktura.js")). Eksempeldata er fiktive. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RosaasenFaktura = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VAT_RATES = [25, 15, 12, 0];
  var KID_MIN = 2, KID_MAX = 25; // norsk KID: 2–25 tegn inkl. kontrollsiffer

  function FakturaError(msg) { var e = new Error(msg); e.name = "FakturaError"; return e; }

  function digitsOnly(s) { return String(s === undefined || s === null ? "" : s).replace(/\D/g, ""); }

  function parseNum(v, label, opt) {
    opt = opt || {};
    if (v === undefined || v === null || String(v).trim() === "") {
      if (opt.def !== undefined) return opt.def;
      throw FakturaError(label + ": mangler verdi.");
    }
    var s = String(v).trim().replace(/[\s\u00a0\u202f]/g, "");
    if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
    s = s.replace(",", ".");
    var n = Number(s);
    if (!isFinite(n)) throw FakturaError(label + ": skriv inn et gyldig tall.");
    if (opt.min !== undefined && n < opt.min) throw FakturaError(label + ": kan ikke være mindre enn " + opt.min + ".");
    return n;
  }
  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }

  // ---------- Dato ----------
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return dt;
  }
  function isoOf(dt) { return dt.toISOString().slice(0, 10); }
  function formatNO(iso) { return iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4); }
  /** Forfallsdato = fakturadato + antall dager (kalenderdager). */
  function dueDate(invoiceDate, days) {
    var dt = parseISO(invoiceDate);
    if (!dt) throw FakturaError("Fakturadato: velg en gyldig dato.");
    var n = parseNum(days, "Betalingsfrist (dager)", { def: 14, min: 0 });
    if (Math.floor(n) !== n) throw FakturaError("Betalingsfrist (dager): bruk hele dager.");
    if (n > 3650) throw FakturaError("Betalingsfrist (dager): kan ikke være mer enn 3650.");
    return isoOf(new Date(dt.getTime() + n * 86400000));
  }

  // ---------- KID ----------
  function assertBase(base) {
    var b = String(base === undefined || base === null ? "" : base).replace(/[\s.]/g, "");
    if (!/^\d+$/.test(b)) throw FakturaError("KID-grunnlag: bruk bare sifre.");
    if (b.length < KID_MIN - 1 || b.length > KID_MAX - 1) throw FakturaError("KID: grunnlaget må ha 1–24 sifre, slik at KID blir 2–25 tegn.");
    return b;
  }

  /** MOD10 (Luhn): vekter 2,1,2,1 … fra høyre i grunnlaget. */
  function mod10CheckDigit(base) {
    var b = assertBase(base), sum = 0;
    for (var i = 0; i < b.length; i++) {
      var d = +b[b.length - 1 - i];
      if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return String((10 - (sum % 10)) % 10);
  }

  /** MOD11: vekter 2,3,4,5,6,7,2,3 … fra høyre. Rest 0 → 0, rest 1 → «-», ellers 11 − rest. */
  function mod11CheckDigit(base) {
    var b = assertBase(base), sum = 0;
    for (var i = 0; i < b.length; i++) {
      var w = 2 + (i % 6);
      sum += (+b[b.length - 1 - i]) * w;
    }
    var rest = sum % 11;
    if (rest === 0) return "0";
    if (rest === 1) return "-";
    return String(11 - rest);
  }

  function checkDigit(base, method) {
    if (method === "mod10") return mod10CheckDigit(base);
    if (method === "mod11") return mod11CheckDigit(base);
    throw FakturaError("KID-metode: velg MOD10 eller MOD11.");
  }

  /**
   * Lager KID. opts: { method: "mod10"|"mod11", avoidDash: bool }
   * avoidDash (bare MOD11): hvis kontrollsifferet blir «-», økes grunnlaget med 1 om gangen
   * til kontrollsifferet er et siffer. Returnerer { kid, base, check, method, adjusted, dash }.
   */
  function makeKid(base, opts) {
    opts = opts || {};
    var method = opts.method || "mod10";
    var b = assertBase(base);
    var c = checkDigit(b, method);
    var adjusted = false, tries = 0;
    if (method === "mod11" && c === "-" && opts.avoidDash) {
      var n = b;
      while (c === "-" && tries < 30) {
        var inc = (BigInt(n) + 1n).toString();
        while (inc.length < n.length) inc = "0" + inc;
        if (inc.length > n.length) throw FakturaError("KID: fant ikke et grunnlag uten bindestrek innenfor samme lengde.");
        n = inc; tries++;
        c = mod11CheckDigit(n);
      }
      adjusted = n !== b;
      b = n;
    }
    return { kid: b + c, base: b, check: c, method: method, adjusted: adjusted, dash: c === "-" };
  }

  /** Bygger grunnlag fra kundenummer + fakturanummer (bare sifre beholdes). */
  function buildBase(customerNo, invoiceNo) {
    return digitsOnly(customerNo) + digitsOnly(invoiceNo);
  }

  /** Verifiserer en KID. Sjekker MOD10 og MOD11 hver for seg. */
  function verifyKid(kid) {
    var k = String(kid === undefined || kid === null ? "" : kid).replace(/[\s.]/g, "").replace(/[\u2212\u2013\u2014]/g, "-").toUpperCase();
    var out = { input: k, validFormat: false, mod10: false, mod11: false, reason: "" };
    if (!/^\d+[\d-]$/.test(k)) { out.reason = "KID kan bare inneholde sifre, og eventuelt «-» som siste tegn."; return out; }
    if (k.length < KID_MIN || k.length > KID_MAX) { out.reason = "KID må ha 2–25 tegn inkludert kontrollsiffer."; return out; }
    out.validFormat = true;
    var base = k.slice(0, -1), last = k.slice(-1);
    out.mod10 = last !== "-" && mod10CheckDigit(base) === last;
    out.mod11 = mod11CheckDigit(base) === last;
    if (!out.mod10 && !out.mod11) out.reason = "Kontrollsifferet stemmer ikke med MOD10 eller MOD11.";
    return out;
  }

  // ---------- Kontonummer og org.nr ----------
  /** Norsk kontonummer: 11 sifre, siste er MOD11-kontrollsiffer (vekter 5,4,3,2,7,6,5,4,3,2 fra venstre). */
  function checkAccount(acc) {
    var d = digitsOnly(acc);
    var res = { digits: d, formatted: d, valid: false, reason: "" };
    if (!d) { res.reason = ""; return res; }
    if (d.length !== 11) { res.reason = "Kontonummer skal ha 11 sifre."; res.formatted = d; return res; }
    res.formatted = d.slice(0, 4) + "." + d.slice(4, 6) + "." + d.slice(6);
    var w = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2], sum = 0;
    for (var i = 0; i < 10; i++) sum += (+d[i]) * w[i];
    var c = 11 - (sum % 11);
    if (c === 11) c = 0;
    if (c === 10) { res.reason = "Kontonummeret er ikke gyldig (kontrollsiffer 10 brukes ikke)."; return res; }
    res.valid = c === +d[10];
    if (!res.valid) res.reason = "Kontrollsifferet i kontonummeret stemmer ikke. Kontroller nummeret.";
    return res;
  }

  /** Org.nr: 9 sifre, MOD11-kontroll (vekter 3,2,7,6,5,4,3,2 fra venstre). */
  function checkOrgNr(org) {
    var d = digitsOnly(org);
    var res = { digits: d, formatted: d, valid: false, reason: "" };
    if (!d) return res;
    if (d.length !== 9) { res.reason = "Organisasjonsnummer skal ha 9 sifre."; return res; }
    res.formatted = d.slice(0, 3) + " " + d.slice(3, 6) + " " + d.slice(6);
    var w = [3, 2, 7, 6, 5, 4, 3, 2], sum = 0;
    for (var i = 0; i < 8; i++) sum += (+d[i]) * w[i];
    var c = 11 - (sum % 11);
    if (c === 11) c = 0;
    res.valid = c !== 10 && c === +d[8];
    if (!res.valid) res.reason = "Kontrollsifferet i organisasjonsnummeret stemmer ikke.";
    return res;
  }

  // ---------- Summering ----------
  /**
   * lines: [{ description, qty, price, vat }]  price = enhetspris eks. MVA
   * vatRegistered: false låser alle linjer til 0 % MVA.
   */
  function totals(lines, vatRegistered) {
    var reg = vatRegistered !== false;
    var byRate = {}, net = 0, vatSum = 0, out = [];
    (lines || []).forEach(function (l, idx) {
      var qty = parseNum(l.qty, "Antall på linje " + (idx + 1), { def: 0, min: 0 });
      var price = parseNum(l.price, "Enhetspris på linje " + (idx + 1), { def: 0, min: 0 });
      var rate = reg ? parseNum(l.vat, "MVA-sats på linje " + (idx + 1), { def: 25 }) : 0;
      if (VAT_RATES.indexOf(rate) === -1) throw FakturaError("MVA-sats på linje " + (idx + 1) + ": velg 25, 15, 12 eller 0 %.");
      var amount = round2(qty * price);
      var vat = round2(amount * rate / 100);
      net += amount; vatSum += vat;
      if (!byRate[rate]) byRate[rate] = { rate: rate, base: 0, vat: 0 };
      byRate[rate].base += amount; byRate[rate].vat += vat;
      out.push({ description: l.description || "", qty: qty, price: price, vat: rate, amount: amount, vatAmount: vat });
    });
    var groups = Object.keys(byRate).map(Number).sort(function (a, b) { return b - a; }).map(function (r) {
      return { rate: r, base: round2(byRate[r].base), vat: round2(byRate[r].vat) };
    });
    net = round2(net); vatSum = round2(vatSum);
    return { lines: out, net: net, vat: vatSum, gross: round2(net + vatSum), byRate: groups, vatRegistered: reg };
  }

  return {
    VAT_RATES: VAT_RATES, KID_MIN: KID_MIN, KID_MAX: KID_MAX,
    mod10CheckDigit: mod10CheckDigit, mod11CheckDigit: mod11CheckDigit,
    makeKid: makeKid, buildBase: buildBase, verifyKid: verifyKid,
    checkAccount: checkAccount, checkOrgNr: checkOrgNr,
    dueDate: dueDate, formatNO: formatNO, totals: totals, round2: round2, digitsOnly: digitsOnly
  };
});

/* ---------- Nettleser: fakturaskjema, forhåndsvisning og print ---------- */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var F = window.RosaasenFaktura;
  var kr = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function fmt(x) { return kr.format(x); }
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function v(id) { var el = $(id); return el ? el.value : ""; }
  var nf = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 3 });

  var linesBody = $("linjer");
  var lineSeq = 0;

  function addLine(data) {
    data = data || {};
    lineSeq++;
    var id = lineSeq;
    var tr = document.createElement("tr");
    tr.className = "linje";
    tr.innerHTML =
      '<td data-label="Beskrivelse"><input type="text" class="l-besk" aria-label="Beskrivelse linje ' + id + '" value="' + esc(data.description || "") + '" placeholder="Vare eller tjeneste"></td>' +
      '<td data-label="Antall"><input type="text" inputmode="decimal" class="l-ant" aria-label="Antall linje ' + id + '" value="' + esc(data.qty !== undefined ? data.qty : "1") + '"></td>' +
      '<td data-label="Pris eks. MVA"><input type="text" inputmode="decimal" class="l-pris" aria-label="Enhetspris eks. MVA linje ' + id + '" value="' + esc(data.price !== undefined ? data.price : "") + '"></td>' +
      '<td data-label="MVA"><select class="l-mva" aria-label="MVA-sats linje ' + id + '">' +
        [25, 15, 12, 0].map(function (r) { return '<option value="' + r + '"' + (Number(data.vat !== undefined ? data.vat : 25) === r ? " selected" : "") + ">" + r + " %</option>"; }).join("") +
      "</select></td>" +
      '<td data-label="Sum eks. MVA" class="l-sum num">0,00</td>' +
      '<td class="l-fjern"><button type="button" class="fjern" aria-label="Fjern linje ' + id + '">Fjern</button></td>';
    linesBody.appendChild(tr);
    tr.querySelector(".fjern").addEventListener("click", function () {
      if (linesBody.querySelectorAll("tr.linje").length <= 1) {
        tr.querySelector(".l-besk").value = ""; tr.querySelector(".l-ant").value = "1"; tr.querySelector(".l-pris").value = "";
      } else tr.remove();
      render();
    });
  }

  function readLines() {
    return Array.prototype.map.call(linesBody.querySelectorAll("tr.linje"), function (tr) {
      return {
        description: tr.querySelector(".l-besk").value,
        qty: tr.querySelector(".l-ant").value,
        price: tr.querySelector(".l-pris").value,
        vat: tr.querySelector(".l-mva").value,
        el: tr
      };
    });
  }

  function kidBase() {
    if (v("kid-kilde") === "egen") return v("kid-egen").replace(/[\s.]/g, "");
    return F.buildBase(v("kundenr"), v("fakturanr"));
  }

  function renderKid() {
    var method = v("kid-metode");
    var out = $("kid-ut");
    var kidShown = "";
    if (method === "ingen") {
      out.innerHTML = '<p class="note">Ingen KID. Betaleren bruker fakturanummer som referanse.</p>';
    } else {
      try {
        var base = kidBase();
        if (!base) throw new Error("Fyll inn kundenummer og fakturanummer, eller et eget grunnlag.");
        var r = F.makeKid(base, { method: method, avoidDash: $("kid-unngaa").checked });
        kidShown = r.kid;
        var h = '<p class="big" id="kid-verdi">KID: ' + esc(r.kid) + "</p><dl>";
        h += "<dt>Grunnlag</dt><dd>" + esc(r.base) + "</dd>";
        h += "<dt>Kontrollsiffer (" + (method === "mod10" ? "MOD10" : "MOD11") + ")</dt><dd id=\"kid-kontroll\">" + esc(r.check) + "</dd>";
        h += "<dt>Lengde</dt><dd>" + r.kid.length + " tegn</dd></dl>";
        if (r.dash) h += '<p class="warn" id="kid-dash">MOD11 gir kontrollsiffer «-». Noen banker godtar ikke «-» i KID. Kryss av for «Unngå bindestrek» eller bruk MOD10 hvis avtalen med banken krever det.</p>';
        if (r.adjusted) h += '<p class="note" id="kid-justert">Grunnlaget er justert opp til ' + esc(r.base) + " for å unngå «-». Kontroller at KID-en er unik i regnskapet ditt.</p>";
        out.innerHTML = h;
      } catch (e) {
        out.innerHTML = '<p class="warn">' + esc(e.message) + "</p>";
      }
    }
    $("kid-unngaa-wrap").hidden = method !== "mod11";
    $("kid-egen-wrap").hidden = v("kid-kilde") !== "egen";
    $("kid-bygg-wrap").hidden = v("kid-kilde") === "egen";
    return kidShown;
  }

  function renderVerify() {
    var s = v("kid-sjekk");
    var out = $("kid-sjekk-ut");
    if (!s.trim()) { out.textContent = ""; out.className = "kid-status"; return; }
    var r = F.verifyKid(s);
    if (r.mod10 || r.mod11) {
      out.className = "kid-status ok";
      out.textContent = "Gyldig KID: " + (r.mod10 && r.mod11 ? "kontrollsifferet stemmer med både MOD10 og MOD11." : r.mod10 ? "kontrollsifferet stemmer med MOD10." : "kontrollsifferet stemmer med MOD11.");
    } else {
      out.className = "kid-status feil";
      out.textContent = "Ikke gyldig: " + (r.reason || "ukjent feil");
    }
  }

  function addr(s) { return esc(s).replace(/\n/g, "<br>"); }
  function noDate(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? F.formatNO(iso) : "–"; }

  function render() {
    var reg = $("mva-reg").checked;
    var lines = readLines();
    lines.forEach(function (l) {
      var sel = l.el.querySelector(".l-mva");
      if (!reg) {
        if (sel.dataset.prev === undefined) sel.dataset.prev = sel.value;
        sel.value = "0";
      } else if (sel.dataset.prev !== undefined) {
        sel.value = sel.dataset.prev;
        delete sel.dataset.prev;
      }
      sel.disabled = !reg;
      l.vat = sel.value;
    });
    $("mva-status").textContent = reg ? "MVA" : "Ikke MVA-registrert";

    var err = [];
    var t;
    try { t = F.totals(lines, reg); }
    catch (e) { err.push(e.message); t = { lines: [], net: 0, vat: 0, gross: 0, byRate: [] }; }
    lines.forEach(function (l, i) { l.el.querySelector(".l-sum").textContent = t.lines[i] ? fmt(t.lines[i].amount) : "–"; });

    var forfall = "";
    try { forfall = F.dueDate(v("fakturadato"), v("frist")); $("forfall-ut").textContent = F.formatNO(forfall); }
    catch (e) { err.push(e.message); $("forfall-ut").textContent = "–"; }

    var org = F.checkOrgNr(v("orgnr"));
    $("orgnr-status").textContent = org.reason ? org.reason + (F.digitsOnly(v("orgnr")) === "999888777" ? " Eksempelnummeret er fiktivt." : "") : "";
    var acc = F.checkAccount(v("konto"));
    $("konto-status").textContent = v("konto").trim() ? (acc.valid ? "Gyldig kontonummer: " + acc.formatted : acc.reason) : "";
    $("konto-status").className = "hint " + (acc.valid ? "ok" : "feil");

    var kid = renderKid();
    renderVerify();

    var h = '<div class="inv-head"><div><p class="inv-title">Faktura</p></div><div class="inv-seller"><strong>' + esc(v("selger") || "Selger") + "</strong><br>" + addr(v("selger-adr"));
    if (v("selger-kontakt").trim()) h += "<br>" + esc(v("selger-kontakt"));
    h += "<br>Org.nr " + esc(org.formatted || "–") + (reg ? " MVA" : "<br>Ikke MVA-registrert");
    h += "</div></div>";
    h += '<div class="inv-meta"><div class="inv-buyer"><span class="inv-label">Fakturamottaker</span><br><strong>' + esc(v("kjoper") || "Kjøper") + "</strong><br>" + addr(v("kjoper-adr"));
    if (v("kjoper-ref").trim()) h += "<br>Ref.: " + esc(v("kjoper-ref"));
    h += '</div><table class="inv-facts"><tbody>';
    h += '<tr><th scope="row">Fakturanummer</th><td>' + esc(v("fakturanr") || "–") + "</td></tr>";
    h += '<tr><th scope="row">Fakturadato</th><td>' + noDate(v("fakturadato")) + "</td></tr>";
    if (v("leveringsdato")) h += '<tr><th scope="row">Leveringsdato</th><td>' + noDate(v("leveringsdato")) + "</td></tr>";
    h += '<tr><th scope="row">Forfallsdato</th><td id="p-forfall">' + (forfall ? F.formatNO(forfall) : "–") + "</td></tr>";
    h += "</tbody></table></div>";

    h += '<table class="inv-lines"><thead><tr><th scope="col">Beskrivelse</th><th scope="col" class="num">Antall</th><th scope="col" class="num">Pris</th>' + (reg ? '<th scope="col" class="num">MVA</th>' : "") + '<th scope="col" class="num">Sum eks. MVA</th></tr></thead><tbody>';
    t.lines.forEach(function (l) {
      if (!String(l.description).trim() && !l.amount) return;
      h += "<tr><td>" + esc(l.description) + '</td><td class="num">' + esc(nf.format(l.qty)) + '</td><td class="num">' + fmt(l.price) + "</td>" + (reg ? '<td class="num">' + l.vat + " %</td>" : "") + '<td class="num">' + fmt(l.amount) + "</td></tr>";
    });
    h += "</tbody></table>";
    h += '<table class="inv-sum"><tbody>';
    h += '<tr><th scope="row">Sum eks. MVA</th><td class="num" id="p-netto">' + fmt(t.net) + "</td></tr>";
    if (reg) {
      t.byRate.forEach(function (g) {
        if (g.rate === 0) h += '<tr><th scope="row">Grunnlag 0 % MVA</th><td class="num">' + fmt(g.base) + "</td></tr>";
        else h += '<tr><th scope="row">MVA ' + g.rate + " % av " + fmt(g.base) + '</th><td class="num" id="p-mva-' + g.rate + '">' + fmt(g.vat) + "</td></tr>";
      });
      h += '<tr><th scope="row">Sum MVA</th><td class="num" id="p-mva">' + fmt(t.vat) + "</td></tr>";
    }
    h += '<tr class="inv-total"><th scope="row">Å betale</th><td class="num" id="p-total">' + fmt(t.gross) + " kr</td></tr>";
    h += "</tbody></table>";
    h += '<div class="inv-pay"><strong>Betaling</strong><br>';
    if (v("konto").trim()) h += "Kontonummer: " + esc(acc.formatted) + "<br>";
    if (kid) h += 'KID: <span id="p-kid">' + esc(kid) + "</span><br>";
    else h += "Merk betalingen med fakturanummer " + esc(v("fakturanr") || "") + "<br>";
    h += "Betalingsfrist: " + (forfall ? F.formatNO(forfall) : "–") + "</div>";
    if (v("notat").trim()) h += '<p class="inv-note">' + addr(v("notat")) + "</p>";
    if (err.length) h = '<p class="warn">' + err.map(esc).join("<br>") + "</p>" + h;
    $("forhandsvisning").innerHTML = h;

    $("sum-ut").textContent = "Sum eks. MVA " + fmt(t.net) + " kr · MVA " + fmt(t.vat) + " kr · Å betale " + fmt(t.gross) + " kr";
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!$("faktura-skjema")) return;
    addLine({ description: "Rådgivning (eksempel)", qty: "2", price: "1000", vat: 25 });
    addLine({ description: "Materiell (eksempel)", qty: "1", price: "500", vat: 25 });
    $("legg-til").addEventListener("click", function () { addLine(); render(); var ins = linesBody.querySelectorAll(".l-besk"); ins[ins.length - 1].focus(); });
    var form = $("faktura-skjema");
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    $("kid-sjekk").addEventListener("input", renderVerify);
    $("skriv-ut").addEventListener("click", function () { window.print(); });
    if (!v("fakturadato")) { var d = new Date(); $("fakturadato").value = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
    render();
  });
})();
