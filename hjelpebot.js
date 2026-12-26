/* ROSÅSEN AS – hjelpebot. Kjører kun i nettleseren: ingen nettverkskall, ingen lagring, ingen nøkler. */
(function () {
  "use strict";
  if (window.__rbHb) return;
  window.__rbHb = true;

  var EN = /^en/i.test(document.documentElement.lang || "");
  var MAIL = "rosasen.h2q1@agentmail.to";
  var T = function (no, en) { return EN ? en : no; };
  var S = "https://buy.stripe.com/";

  var P = {
    privat: { u: S + "dRm9AS3Fc2Yt7Gldhm77O00", n: "Privatøkonomi og Boliglån 2027", p: T("299 kr", "299 NOK"),
      no: "Excel-arbeidsbok med seks faner (dashboard, forutsetninger, boliglån mot sparing, foreldrepermisjon, kontantstrøm januar–desember 2027, strøm og bil), bruksanvisning (PDF) og README.",
      en: "Excel workbook with six sheets (dashboard, assumptions, mortgage vs. saving, parental leave, monthly 2027 cash flow, power and car), a PDF guide and a README. In Norwegian." },
    skattepakke: { u: S + "3cIdR86Ro42x3q52CI77O01", n: "Årsoppgjør- og Skattepakke 2026/2027 (ENK & AS)", p: T("390 kr", "390 NOK"),
      no: "Fire Excel-ark (lønn mot utbytte, kjøregodtgjørelse og firmabil, MVA-avstemming og bilagssjekk, likviditet og skattebuffer for ENK), brukerveiledning (PDF) og README.",
      en: "Four Excel workbooks (salary vs. dividend, mileage and company car, VAT reconciliation, liquidity and tax buffer), a PDF guide and a README. In Norwegian." },
    bygg: { u: S + "6oU3cu8ZwbuZ4u95OU77O02", n: "ByggKalk v1 – Kalkyleverktøy for byggeoppdrag", p: T("390 kr", "390 NOK"),
      no: "Excel-kalkyle for byggeoppdrag, forhåndsvisning (PDF) og LES_MEG.",
      en: "Excel estimating tool for building jobs, a PDF preview and a readme. In Norwegian." },
    cs2: { u: S + "dRm4gyejQ6aF7Glelq77O03", n: "CS2 Frametime Guide 2027", p: T("9 USD", "$9"),
      no: "ZIP med 12 filer: PDF-guider på engelsk og norsk, sjekklister for Windows 11, BIOS, AMD og NVIDIA, START-HERE og et diagnoseskript som kun leser.",
      en: "ZIP with 12 files: PDF guides in English and Norwegian, checklists for Windows 11, BIOS, AMD and NVIDIA, a START-HERE file and a read-only diagnostic script." },
    desk: { u: S + "9B67sKcbI1Up1hXelq77O04", n: "SKÅDIS & Gridfinity 3D Desk Pack", p: T("14 USD", "$14"),
      no: "6 STL-filer (tre til SKÅDIS, to til Gridfinity, én kabelklips under bordet) med utskriftsinnstillinger.",
      en: "6 STL files (three for SKÅDIS, two for Gridfinity, one under-desk cable clip) with print settings." },
    ev: { u: S + "28E3cucbI9mR8Kpdhm77O05", n: "EV Charger 3D Holders Pack", p: T("9 USD", "$9"),
      no: "Tre veggholdere for Zaptec Go, Easee og Type 2 (STL og STEP) og en guide til utskrift og montering.",
      en: "Three wall holders for Zaptec Go, Easee and Type 2 (STL and STEP) plus a print and mounting guide." },
    finance: { u: S + "8x2eVc3Fc6aF0dT3GM77O06", n: "2027 Finance & Habit System (Excel)", p: T("14 USD", "$14"),
      no: "Engelsk Excel-system for økonomi og vaner i 2027, med dashboard.",
      en: "English Excel system for money and habits in 2027, with a dashboard." },
    lonn: { u: S + "bJebJ04JgeHb0dT5OU77O07", n: "Lønn, Skatt & Skattekort 2027", p: T("199 kr", "199 NOK"),
      no: "Excel-arbeidsbok med fem faner (oversikt, skatteberegning, pendler og reise, månedslønn og feriepenger, satser), bruksanvisning (PDF) og LES_MEG.",
      en: "Excel workbook with five sheets (overview, tax calculation, commuting, monthly pay and holiday pay, rates), a PDF guide and a readme. In Norwegian." },
    faktura: { u: S + "28E9AScbIaqV9Otcdi77O08", n: "Faktura-, Purre- og Inkassopakke for små AS/ENK 2027", p: T("290 kr", "290 NOK"),
      no: "Excel-fakturamal med KID, maler i DOCX og PDF for purring, inkassovarsel (§ 9) og betalingsoppfordring (§ 10), sjekkliste for salgsdokument og LES_MEG.",
      en: "Excel invoice template with KID, DOCX and PDF templates for reminders and Norwegian debt-collection notices, a checklist and a readme. In Norwegian." },
    ada: { u: S + "cNi6oGb7E0Ql4u9elq77O09", n: "ADA Pay Merchant Kit v1 (Cardano Preprod Testnet)", p: T("19 USD", "$19"),
      no: "Startpakke for butikk på Cardano Preprod (testnett, ikke mainnet): TypeScript-kildekode, engelsk README og guide, MIT-lisens.",
      en: "Merchant starter kit for Cardano Preprod (testnet only, no mainnet): TypeScript source, English README and guide, MIT license." }
  };

  var APPS = [
    ["Norskprøve-trener", "https://norskprove-trener.apps.grok.bot", T("Øv til Norskprøven A2–B2.", "Practice for the Norwegian language test, A2–B2.")],
    ["Klagehjelpen", "https://klagehjelpen.apps.grok.bot", T("Ferdig klagebrev med lovhenvisninger.", "Complaint letters with legal references (Norwegian).")],
    ["Teoriprøven klasse B", "https://teoriproven-b.apps.grok.bot", T("Øv til teoriprøven for bil.", "Practice the Norwegian driving theory test.")]
  ];

  // Sidenavn -> [pakker, kort om siden (no), kort om siden (en)]
  var PAGES = {
    "index": [[], "Her finner du gratis kalkulatorer, apper og nedlastbare pakker.", "Here you find free calculators, apps and downloadable packs."],
    "boliglan": [["privat"], "Du ser på boliglånskalkulatoren.", ""],
    "budsjettmal-2027": [["privat"], "Du ser på budsjettmalen for 2027.", ""],
    "dokumentavgift-boligkjop-2027": [["privat"], "Du ser på kalkulatoren for dokumentavgift og boligkjøp.", ""],
    "sykepenger-foreldrepenger": [["privat", "lonn"], "Du ser på kalkulatoren for sykepenger og foreldrepenger.", ""],
    "skattekort-2027": [["lonn"], "Du ser på skattekortkalkulatoren.", ""],
    "lonnskalkulator-2027": [["lonn", "privat"], "Du ser på lønnskalkulatoren.", ""],
    "feriepenger": [["lonn"], "Du ser på feriepengekalkulatoren.", ""],
    "reisefradrag": [["lonn"], "Du ser på reisefradragskalkulatoren.", ""],
    "bilgodtgjorelse-2027": [["lonn"], "Du ser på kalkulatoren for bilgodtgjørelse.", ""],
    "oppsigelsestid": [["lonn"], "Du ser på kalkulatoren for oppsigelsestid.", ""],
    "faktura": [["faktura"], "Du ser på fakturageneratoren.", ""],
    "purring-inkasso": [["faktura"], "Du ser på verktøyet for purring og inkassovarsel.", ""],
    "mva-kalkulator": [["skattepakke"], "Du ser på MVA-kalkulatoren.", ""],
    "formuesskatt-2027": [["skattepakke"], "Du ser på formuesskattkalkulatoren.", ""],
    "utbytte-vs-lonn-2027": [["skattepakke"], "Du ser på lønn mot utbytte.", ""],
    "timepris-bygg-kalkulator": [["bygg"], "Du ser på timeprisskalkulatoren for bygg.", ""],
    "oppussing-budsjett-kalkulator": [["bygg"], "Du ser på oppussingskalkulatoren.", ""],
    "elbil-lading": [["ev"], "Du ser på ladekalkulatoren for elbil.", ""],
    "cs2-config": [["cs2"], "Du ser på CS2-konfigverktøyet.", "You're on the CS2 config tool."],
    "cs2-edpi-calculator": [["cs2"], "Du ser på eDPI-kalkulatoren.", "You're on the CS2 eDPI calculator."],
    "cs2-launch-options-2027": [["cs2"], "Du ser på CS2 launch options.", "You're on the CS2 launch options generator."],
    "3d-generator": [["desk", "ev"], "Du ser på STL-generatoren.", "You're on the free STL generator."],
    "cardano-fee-staking-calculator": [["ada"], "Du ser på Cardano-kalkulatoren.", "You're on the Cardano fee and staking calculator."],
    "kjopsvilkar": [[], "Du ser på kjøpsvilkårene.", ""],
    "personvern": [[], "Du ser på personvernerklæringen.", ""]
  };

  var slug = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  var page = PAGES[slug] || PAGES.index;

  // Svar bygges av blokker: tekst (streng) eller lenke {a: tekst, h: adresse, btn: kjøpsknapp}
  function link(a, h, btn) { return { a: a, h: h, btn: !!btn }; }
  function product(k, withText) {
    var x = P[k], out = [x.n + " – " + x.p + (withText === false ? "" : ": " + (EN ? x.en : x.no))];
    out.push(link(T("Kjøp ", "Buy ") + "(" + x.p + ")", x.u, true));
    return out;
  }
  function mail(text) { return [text, link(MAIL, "mailto:" + MAIL)]; }
  function allProducts() {
    var out = [T("Alle 10 pakker (engangsbetaling, åpner i Stripe):", "All 10 packs (one-time payment, opens in Stripe):")];
    Object.keys(P).forEach(function (k) { out.push(link(P[k].n + " – " + P[k].p, P[k].u)); });
    return out;
  }
  function pack() {
    if (!page[0].length) return allProducts();
    var out = [];
    page[0].forEach(function (k) { out = out.concat(product(k)); });
    return out;
  }
  function payment() {
    return [T("Du betaler i Stripe Checkout med kort, eller Apple Pay / Google Pay når kassen viser det på enheten din. Etter betaling viser Stripe en bekreftelsesside med lenke til umiddelbar digital nedlasting. Ingenting sendes i posten.",
      "You pay in Stripe Checkout by card, or Apple Pay / Google Pay when the checkout offers it on your device. After payment, Stripe's confirmation page shows the link for instant digital download. Nothing is shipped."),
      T("Får du ikke lastet ned? Skriv til oss med e-posten du brukte i kassen:", "Download not working? Email us from the address you used at checkout:"), link(MAIL, "mailto:" + MAIL)];
  }
  function refund() {
    return [T("Forbrukere har som hovedregel 14 dagers angrerett. For digitalt innhold faller den bort etter angrerettloven § 22 bokstav n bare når du uttrykkelig har samtykket til umiddelbar levering, erkjent at angreretten da går tapt, og fått bekreftelse. Mangler ett av vilkårene, gjelder angreretten fortsatt.",
      "Consumers normally have a 14-day right of withdrawal. For digital content it is lost under section 22 (n) of the Norwegian Right of Withdrawal Act only when you have expressly consented to immediate delivery, acknowledged that you lose the right, and received confirmation. If any condition is missing, the right still applies."),
      link(T("Kjøpsvilkår", "Terms of Purchase (Norwegian)"), "/kjopsvilkar.html"), link(T("Personvern", "Privacy Policy (Norwegian)"), "/personvern.html")].concat(mail(T("Angre eller spørre:", "To withdraw or ask:")));
  }
  function support() { return mail(T("Kontakt oss på e-post:", "Contact us by email:")); }
  function privacy() {
    return [T("Kalkulatorene er gratis og regner i nettleseren din. Tallene du skriver inn lagres ikke på noen server. Denne hjelperen sender heller ikke noe.",
      "The calculators are free and run in your browser. The numbers you enter are not stored on any server. This helper sends nothing either."),
      link(T("Personvern", "Privacy Policy (Norwegian)"), "/personvern.html")];
  }
  function calculators() {
    return [T("Alle kalkulatorene er 100 % gratis, kjører i nettleseren og lagrer ikke tallene dine på server.", "All calculators are free, run in your browser and do not store your numbers on a server."),
      link(T("Skattekort 2027", "Tax card 2027 (Norwegian)"), "/skattekort-2027.html"), link(T("Boliglån", "Mortgage (Norwegian)"), "/boliglan.html"),
      link(T("Budsjettmal 2027", "Budget 2027 (Norwegian)"), "/budsjettmal-2027.html"), link(T("Fakturagenerator", "Invoice generator (Norwegian)"), "/faktura.html"),
      link("CS2 launch options", "/cs2-launch-options-2027.html"), link(T("3D STL-generator", "3D STL generator"), "/3d-generator.html"), link(T("Alle verktøy", "All tools"), "/")];
  }
  function apps() {
    var out = [T("Våre tre apper (gratis å prøve):", "Our three apps (free to try):")];
    APPS.forEach(function (a) { out.push(link(a[0], a[1])); out.push(a[2]); });
    return out;
  }
  function which() {
    if (page[0].length === 1) return [T("For denne siden passer:", "For this page:")].concat(product(page[0][0]));
    if (page[0].length) return pack();
    return [T("Velg etter behov: skatt og lønn → Lønn, Skatt & Skattekort (199 kr). Boliglån og budsjett → Privatøkonomi og Boliglån (299 kr). Faktura og purring → Fakturapakken (290 kr). ENK/AS årsoppgjør → Skattepakken (390 kr). Byggejobber → ByggKalk (390 kr). Spør gjerne om CS2, 3D eller Cardano.",
      "Pick by need: CS2 performance → Frametime Guide ($9). 3D printing → Desk Pack ($14) or EV Holders ($9). Money and habits in English → Finance & Habit System ($14). Cardano testnet development → ADA Pay Kit ($19). The Norwegian finance packs are listed under prices.")];
  }

  var TOPICS = [
    [/angre|refund|retur|return|pengene tilbake|money back|§ ?22|withdraw(al)?\b|cancel/, refund],
    [/support|kontakt|contact|e-?post|email|mail|hjelp|help|menneske|human|telefon|phone|\bring\b|adresse|address|virker ikke|not work|problem/, support],
    [/betal|\bkort\b|apple|google ?pay|vipps|stripe|nedlast|download|levering|deliver|\bpay(ment)?\b|checkout|faktura for kjøp/, payment],
    [/personvern|privacy|lagre|store|cookie|data\b|gdpr/, privacy],
    [/\bapp(s|er|ene)?\b|norskprøv|norwegian test|klage|complain|teoripr|driving|førerkort/, apps],
    [/alle (pakk|produkt|pris)|all (pack|product|price)|prisliste|price list|oversikt|overview/, allProducts],
    [/hvilken|passer|anbefal|which|recommend|suit|fits/, which],
    [/skattepakke|årsoppgj|utbytte|dividend|\bmva\b|\bvat\b|\benk\b|formue/, "skattepakke"],
    [/skatt|skattekort|\blønn|salary|\btax|feriepeng|pendler|reisefradrag/, "lonn"],
    [/bolig|lån|mortgage|budsjett|budget|sparing|privatøkonomi/, "privat"],
    [/faktura|invoice|purr|inkasso|kid\b/, "faktura"],
    [/bygg|tømrer|håndverk|oppussing|timepris|byggkalk/, "bygg"],
    [/cs2|counter|frametime|fps|launch option|edpi/, "cs2"],
    [/zaptec|easee|type ?2|\bev\b|elbil|lader|charger/, "ev"],
    [/skådis|skadis|gridfinity|stl\b|3d|desk/, "desk"],
    [/ada\b|cardano|preprod/, "ada"],
    [/habit|finance|vane/, "finance"],
    [/kalkulator|calculator|gratis|free|verktøy|tool/, calculators],
    [/pris|koster|price|cost|how much|hvor mye/, function () { return page[0].length ? pack() : allProducts(); }],
    [/innhold|får jeg|pakke|pack|what.?s in|include|get\b/, pack]
  ];

  function answer(q) {
    var s = q.toLowerCase();
    for (var i = 0; i < TOPICS.length; i++) {
      if (TOPICS[i][0].test(s)) return typeof TOPICS[i][1] === "string" ? product(TOPICS[i][1]) : TOPICS[i][1]();
    }
    return mail(T("Det har jeg ikke et sikkert svar på. Prøv en av knappene, eller send spørsmålet til:", "I don't have a reliable answer to that. Try one of the buttons, or send your question to:"));
  }

  var CSS = [
    ".rb-hb-root{position:fixed;right:12px;bottom:12px;z-index:2147483000;font:15px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1f1d1a;text-align:left;letter-spacing:normal;text-transform:none}",
    ".rb-hb-root *{box-sizing:border-box}",
    ".rb-hb-root [hidden]{display:none!important}",
    ".rb-hb-root button{font:inherit;margin:0;width:auto;min-height:0;min-width:0;box-shadow:none;filter:none;text-transform:none;letter-spacing:normal;cursor:pointer}",
    ".rb-hb-root .rb-hb-open{background:#2f4a3a;color:#fff;border:1px solid #fff;border-radius:999px;padding:9px 14px;font-weight:600;font-size:14px;min-height:40px;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".rb-hb-root.rb-hb-away .rb-hb-open{visibility:hidden}",
    ".rb-hb-root .rb-hb-panel{display:flex;flex-direction:column;width:min(360px,calc(100vw - 24px));height:min(520px,calc(100vh - 24px));background:#fffdf9;border:1px solid #cfc6b6;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.28);overflow:hidden}",
    ".rb-hb-root .rb-hb-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 8px 8px 14px;background:#2f4a3a;color:#fff;font-weight:700}",
    ".rb-hb-root .rb-hb-x{background:transparent;color:#fff;border:0;font-size:24px;line-height:1;width:40px;height:40px;padding:0;border-radius:8px}",
    ".rb-hb-root .rb-hb-log{flex:1;min-height:0;overflow-y:auto;padding:12px;overscroll-behavior:contain}",
    ".rb-hb-root .rb-hb-msg{margin:0 0 10px;padding:9px 11px;border-radius:10px;background:#f1ece1;overflow-wrap:anywhere}",
    ".rb-hb-root .rb-hb-me{background:#2f4a3a;color:#fff;margin-left:40px}",
    ".rb-hb-root .rb-hb-msg p{margin:0 0 6px;padding:0;color:inherit;font-size:inherit;max-width:none}",
    ".rb-hb-root .rb-hb-msg a{display:block;margin:4px 0;color:#2f4a3a;font-weight:600;text-decoration:underline}",
    ".rb-hb-root .rb-hb-msg a.rb-hb-buy{display:inline-block;background:#2f4a3a;color:#fff;text-decoration:none;border-radius:8px;padding:8px 14px;margin:2px 0 8px}",
    ".rb-hb-root .rb-hb-quick{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;border-top:1px solid #e3dccd}",
    ".rb-hb-root .rb-hb-q{background:#fff;color:#2f4a3a;border:1px solid #2f4a3a;border-radius:999px;padding:5px 10px;font-size:13px;text-align:left}",
    ".rb-hb-root .rb-hb-form{display:flex;gap:6px;margin:0;padding:8px 10px 10px;background:transparent;border:0;max-width:none}",
    ".rb-hb-root input.rb-hb-in{flex:1;width:100%;min-width:0;min-height:40px;margin:0;padding:6px 10px;font:inherit;font-size:16px;border:1px solid #9c9385;border-radius:8px;background:#fff;color:#1f1d1a}",
    ".rb-hb-root .rb-hb-send{background:#2f4a3a;color:#fff;border:0;border-radius:8px;padding:0 12px;font-weight:600}",
    ".rb-hb-root button:focus-visible,.rb-hb-root input:focus-visible,.rb-hb-root a:focus-visible{outline:3px solid #b5651d;outline-offset:1px}",
    "@media print{.rb-hb-root{display:none!important}}"
  ].join("");

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  function init() {
    var style = el("style"); style.textContent = CSS; document.head.appendChild(style);
    var root = el("div", "rb-hb-root");
    var open = el("button", "rb-hb-open", T("Lurer du på noe?", "Need help?"));
    open.type = "button"; open.setAttribute("aria-expanded", "false"); open.setAttribute("aria-haspopup", "dialog");
    var panel = el("div", "rb-hb-panel"); panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", T("Hjelp fra ROSÅSEN AS", "Help from ROSÅSEN AS"));
    var head = el("div", "rb-hb-head"); head.appendChild(el("span", "", T("Hjelp – ROSÅSEN AS", "Help – ROSÅSEN AS")));
    var x = el("button", "rb-hb-x", "×"); x.type = "button"; x.setAttribute("aria-label", T("Lukk", "Close")); head.appendChild(x);
    var log = el("div", "rb-hb-log"); log.setAttribute("aria-live", "polite");
    var quick = el("div", "rb-hb-quick");
    var form = el("form", "rb-hb-form");
    var input = el("input", "rb-hb-in"); input.type = "text"; input.autocomplete = "off"; input.maxLength = 200;
    input.placeholder = T("Skriv spørsmålet ditt", "Type your question"); input.setAttribute("aria-label", input.placeholder);
    var send = el("button", "rb-hb-send", T("Send", "Send")); send.type = "submit";
    form.appendChild(input); form.appendChild(send);
    [head, log, quick, form].forEach(function (n) { panel.appendChild(n); });
    root.appendChild(open); root.appendChild(panel); document.body.appendChild(root);

    function say(blocks, me) {
      var m = el("div", "rb-hb-msg" + (me ? " rb-hb-me" : ""));
      blocks.forEach(function (b) {
        if (typeof b === "string") { m.appendChild(el("p", "", b)); return; }
        var a = el("a", b.btn ? "rb-hb-buy" : "", b.a); a.href = b.h;
        if (/^https:/.test(b.h)) { a.target = "_blank"; a.rel = "noopener"; }
        m.appendChild(a);
      });
      log.appendChild(m);
      log.scrollTop = me ? log.scrollHeight : m.offsetTop - log.offsetTop - 8;
    }
    function ask(label, fn) { say([label], true); say(fn()); }

    [[T("Hva får jeg i pakken?", "What's in the pack?"), pack],
     [T("Hvordan fungerer betaling og nedlasting?", "Payment & instant download"), payment],
     [T("Hvilken pakke passer for meg?", "Which pack fits me?"), which],
     [T("Kontakt support", "Contact support"), support]].forEach(function (q) {
      var b = el("button", "rb-hb-q", q[0]); b.type = "button";
      b.addEventListener("click", function () { ask(q[0], q[1]); });
      quick.appendChild(b);
    });

    var greeted = false;
    function show(v) {
      panel.hidden = !v; open.hidden = v; open.setAttribute("aria-expanded", String(v));
      if (v && !greeted) {
        greeted = true;
        say([T("Hei! " + page[1] + " Hva lurer du på?", "Hi! " + (page[2] || "You're on a ROSÅSEN AS page.") + " How can I help?")]);
      }
      if (v) x.focus(); else open.focus();
    }
    open.addEventListener("click", function () { show(true); });
    x.addEventListener("click", function () { show(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) show(false); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim(); if (!q) return;
      input.value = "";
      ask(q, function () { return answer(q); });
    });

    // Skjul knappen mens den ellers ville dekket en kjøps- eller skjemaknapp.
    var pending = false;
    function avoid() {
      pending = false;
      if (!panel.hidden) return;
      var r = open.getBoundingClientRect(), hit = false;
      var els = document.querySelectorAll('a[href*="buy.stripe.com"], a.btn, button[type="submit"]:not(.rb-hb-send)');
      for (var i = 0; i < els.length && !hit; i++) {
        var b = els[i].getBoundingClientRect();
        hit = b.width > 0 && b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom;
      }
      root.classList.toggle("rb-hb-away", hit);
    }
    function queue() { if (!pending) { pending = true; requestAnimationFrame(avoid); } }
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    addEventListener("load", queue);
    queue();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
