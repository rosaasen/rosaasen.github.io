/* Lokal kopi for CV-siden. Utvidet slik at § 22 n-samtykket også gjelder Gumroad-lenker med data-gumroad-kjop. Den felles hjelpebot.js er ikke endret. */
/* ROSÅSEN AS – samtykke til umiddelbar levering av digitalt innhold (angrerettloven § 22 bokstav n). */
(function () {
  "use strict";
  if (window.__rbKjop) return;
  window.__rbKjop = true;
  var EN = /^en/i.test(document.documentElement.lang || "");
  var T = function (no, en) { return EN ? en : no; };
  var SEL = 'a[href*="buy.stripe.com"], a[data-href*="buy.stripe.com"], a[data-gumroad-kjop][data-href*="gumroad.com"], a[data-gumroad-kjop][href*="gumroad.com"]';
  var map = new WeakMap();
  var counter = 0;

  var css = [
    ".rb-kjop{display:block;flex:1 0 100%;grid-column:1/-1;width:100%;max-width:100%;box-sizing:border-box;margin:.45rem 0 .35rem;text-align:left;white-space:normal;scroll-margin-top:1rem}",
    ".card > .rb-kjop,.cards .rb-kjop{flex:0 0 auto;width:100%;margin-top:.15rem}",
    ".card-cta .rb-kjop{flex:0 0 auto}",
    ".rb-kjop .rb-kjop-label{display:flex;gap:.5rem;align-items:flex-start;margin:0;font-size:.86rem;line-height:1.35;font-weight:500;color:var(--ink,#1f1d1a);cursor:pointer}",
    ".rb-kjop input[type=checkbox]{width:1.15rem;height:1.15rem;min-width:1.15rem;min-height:0;margin:.08rem 0 0;padding:0;flex:none;accent-color:#2f4a3a}",
    ".rb-kjop .rb-kjop-feil{display:block;margin:.2rem 0 0;color:var(--error,#8a2b1e);font-size:.84rem;font-weight:700}",
    ".rb-kjop [hidden]{display:none!important}",
    ".angre-boks{scroll-margin-top:1rem}",
    'a[href*="buy.stripe.com"][aria-disabled="true"],a[data-href*="buy.stripe.com"][aria-disabled="true"],a[data-gumroad-kjop][aria-disabled="true"]{opacity:.5;cursor:not-allowed;filter:none;box-shadow:none}',
    ".calc-feil{color:var(--error,#8a2b1e);font-weight:600;margin:.4rem 0}",
    'input[aria-invalid="true"]{border-color:var(--error,#8a2b1e)!important}',
    "button:disabled{opacity:.5;cursor:not-allowed}"
  ].join("");

  function isStripe(a) { return a && a.getAttribute && (a.getAttribute("href") || "").indexOf("buy.stripe.com") >= 0; }
  function target(a) { return a.getAttribute("data-href") || a.getAttribute("href") || ""; }
  function code(url) {
    var s = String(url || "");
    var part = s.split("buy.stripe.com/")[1];
    if (part == null) part = s.split("/l/")[1];
    if (part == null) part = s;
    return String(part).split(/[?#]/)[0].replace(/[^a-zA-Z0-9_-]/g, "");
  }

  function create(link) {
    var parent = link.parentElement;
    var point = link;
    if (parent && parent.tagName === "P") {
      var anchors = parent.querySelectorAll("a");
      if (anchors.length === 1 && parent.textContent.trim() === link.textContent.trim()) point = parent;
    }
    counter += 1;
    var id = "rb-kjop-samtykke-" + counter;
    while (document.getElementById(id)) { counter += 1; id = "rb-kjop-samtykke-" + counter; }
    var box = document.createElement("span");
    box.className = "rb-kjop angre-boks";
    var label = document.createElement("label");
    label.className = "rb-kjop-label";
    label.htmlFor = id;
    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.id = id;
    cb.required = true;
    cb.defaultChecked = false;
    cb.checked = false;
    cb.setAttribute("autocomplete", "off");
    cb.setAttribute("aria-required", "true");
    var text = document.createElement("span");
    text.textContent = T(
      "Jeg samtykker uttrykkelig til umiddelbar levering av det digitale innholdet og erkjenner at jeg mister 14 dagers angrerett når leveringen starter.",
      "I expressly consent to immediate delivery of the digital content and acknowledge that I lose my 14-day right of withdrawal once delivery begins."
    );
    label.appendChild(cb);
    label.appendChild(text);
    var err = document.createElement("span");
    err.className = "rb-kjop-feil";
    err.setAttribute("role", "alert");
    err.hidden = true;
    err.textContent = T("Kryss av i boksen før du går til betaling.", "Check this box before going to payment.");
    box.appendChild(label);
    box.appendChild(err);
    point.parentNode.insertBefore(box, point);
    return box;
  }

  function existing(link) {
    var old = map.get(link);
    if (old && old.isConnected) return old;
    var parent = link.parentElement;
    var candidates = [link.previousElementSibling];
    if (parent && parent.tagName === "P") candidates.push(parent.previousElementSibling);
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      if (c && (c.classList.contains("angre-boks") || c.classList.contains("rb-kjop"))) return c;
    }
    return null;
  }

  function sync() {
    var links = document.querySelectorAll(SEL);
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.closest(".rb-hb-root")) continue;
      var box = existing(a);
      if (!box) {
        box = create(a);
      }
      map.set(a, box);
      var cb = box.querySelector('input[type="checkbox"]');
      var ok = !!(cb && cb.checked);
      /* Kjøpslenker med data-href får Stripe-adresse først etter avkryssing. */
      var dest = a.getAttribute("data-href");
      if (dest) {
        if (ok) {
          var cur = a.getAttribute("href") || "";
          if (cur !== dest && cur.indexOf(dest + "?") !== 0) a.setAttribute("href", dest);
        } else if (a.hasAttribute("href")) {
          a.removeAttribute("href");
        }
      }
      if (a.getAttribute("aria-disabled") !== String(!ok)) a.setAttribute("aria-disabled", String(!ok));
      if (cb) {
        var desc = a.getAttribute("aria-describedby") || "";
        if (desc.split(/\s+/).indexOf(cb.id) < 0) a.setAttribute("aria-describedby", (desc ? desc + " " : "") + cb.id);
      }
      if (!box.id) {
        var anchor = "kjopssamtykke-" + code(target(a));
        if (!document.getElementById(anchor)) box.id = anchor;
        else {
          var k = 2;
          while (document.getElementById(anchor + "-" + k)) k++;
          box.id = anchor + "-" + k;
        }
      }
    }
  }

  function find(url) {
    sync();
    var want = code(url), links = document.querySelectorAll(SEL);
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.closest(".rb-hb-root")) continue;
      if (code(target(a)) !== want) continue;
      var box = map.get(a);
      if (box && box.getClientRects().length) return box;
    }
    return null;
  }

  function go(box) {
    if (!box) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    var cb = box.querySelector('input[type="checkbox"]');
    if (cb) cb.focus({ preventScroll: true });
  }

  function block(e) {
    var t = e.target;
    if (t && t.nodeType !== 1) t = t.parentElement;
    var a = t && t.closest ? t.closest(SEL) : null;
    if (!a) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    sync();
    var box = map.get(a);
    var cb = box && box.querySelector('input[type="checkbox"]');
    if (cb && cb.checked && !a.closest(".rb-hb-root")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (box) {
      var err = box.querySelector(".rb-kjop-feil, .angre-feil");
      if (err && e.type !== "contextmenu" && e.type !== "dragstart") err.hidden = false;
    }
    if (cb && e.type !== "contextmenu" && e.type !== "dragstart") cb.focus();
  }
  ["click", "auxclick", "keydown", "contextmenu", "dragstart"].forEach(function (name) {
    window.addEventListener(name, block, true);
  });

  document.addEventListener("change", function (e) {
    var cb = e.target;
    if (!cb || !cb.matches || !cb.matches('input[type="checkbox"]')) return;
    var box = cb.closest(".rb-kjop, .angre-boks");
    if (!box) return;
    var err = box.querySelector(".rb-kjop-feil, .angre-feil");
    if (err && cb.checked) err.hidden = true;
    sync();
  }, true);

  function reset() {
    document.querySelectorAll(".rb-kjop input, .angre-boks input").forEach(function (cb) { cb.checked = false; });
    sync();
  }

  window.RosasenKjop = { code: code, find: find, go: go, sync: sync };

  var started = false;
  function start() {
    if (started) return;
    started = true;
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    sync();
    reset();
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.target.closest && m.target.closest(".rb-hb-root")) continue;
        sync();
        return;
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
    function initialHash() {
      var h = location.hash.slice(1);
      if (h.indexOf("kjopssamtykke-") === 0) {
        var b = document.getElementById(h);
        if (b) go(b);
      }
    }
    initialHash();
    window.addEventListener("hashchange", initialHash);
    // Nettleseren kan flytte fokus når den fullfører en navigasjon til et anker.
    window.addEventListener("load", function () {
      requestAnimationFrame(function () { requestAnimationFrame(initialHash); });
    }, { once: true });
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) reset(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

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
    privat: { u: S + "14AcN55LT6BgbSZfys1Jm01", n: "Privatøkonomi og Boliglån 2027", p: ["299 kr", "299 NOK"],
      no: "Excel-arbeidsbok med seks faner (dashboard, forutsetninger, boliglån mot sparing, foreldrepermisjon, kontantstrøm januar–desember 2027, strøm og bil), bruksanvisning (PDF) og README.",
      en: "Excel workbook with six sheets (dashboard, assumptions, mortgage vs. saving, parental leave, monthly 2027 cash flow, power and car), a PDF guide and a README. In Norwegian." },
    skattepakke: { u: S + "6oUdR9eip0cSe17dqk1Jm02", n: "Årsoppgjør- og Skattepakke 2026/2027 (ENK & AS)", p: ["390 kr", "390 NOK"],
      no: "Fire Excel-filer (lønn mot utbytte, kjøregodtgjørelse og firmabil, MVA-avstemming og bilagssjekk, likviditet og skattebuffer for ENK), brukerveiledning (PDF) og README.",
      en: "Four Excel workbooks (salary vs. dividend, mileage and company car, VAT reconciliation, liquidity and tax buffer), a PDF guide and a README. In Norwegian." },
    bygg: { u: S + "4gMaEX5LT4t8f5bae81Jm03", n: "ByggKalk v1 – Kalkyleverktøy for byggeoppdrag", p: ["390 kr", "390 NOK"],
      no: "Excel-kalkyle for byggeoppdrag, forhåndsvisning (PDF) og LES_MEG.",
      en: "Excel estimating tool for building jobs, a PDF preview and a readme. In Norwegian." },
    cs2: { u: S + "3cI7sL0rz5xc7CJ2LG1Jm06", n: "CS2 Frametime Guide 2027", p: ["9 USD", "$9"],
      no: "ZIP med 12 filer: PDF-guider på engelsk og norsk, sjekklister for Windows 11, BIOS, AMD og NVIDIA, START-HERE og et diagnoseskript som kun leser.",
      en: "ZIP with 12 files: PDF guides in English and Norwegian, checklists for Windows 11, BIOS, AMD and NVIDIA, a START-HERE file and a read-only diagnostic script." },
    desk: { u: S + "3cI5kD7U17FkaOV71W1Jm07", n: "SKÅDIS & Gridfinity 3D Desk Pack", p: ["14 USD", "$14"],
      no: "6 STL-filer (tre til SKÅDIS, to til Gridfinity, én kabelklips under bordet) med utskriftsinnstillinger. Modellene er digitalt kontrollert (tette STL-filer), men ikke fysisk testprintet ennå. Print en prøvedel og sjekk toleransene først.",
      en: "6 STL files (three for SKÅDIS, two for Gridfinity, one under-desk cable clip) with print settings. The models have been checked digitally (watertight STL files) but have not yet been physically test-printed. Print a test part and check the tolerances first." },
    ev: { u: S + "5kQ9ATgqx0cS4qxbic1Jm08", n: "EV Charger 3D Holders Pack", p: ["9 USD", "$9"],
      no: "Tre veggholdere for Zaptec Go, Easee og Type 2 (STL og STEP) og en guide til utskrift og montering. Modellene er digitalt kontrollert (tette STL/STEP-filer), men ikke fysisk testprintet ennå. Print en prøvedel og sjekk passformen mot egen plugg og kabel først.",
      en: "Three wall holders for Zaptec Go, Easee and Type 2 (STL and STEP) plus a print and mounting guide. The models have been checked digitally (watertight STL/STEP files) but have not yet been physically test-printed. Print a test part and check the fit with your own plug and cable first." },
    finance: { u: S + "6oUaEX0rz1gW1elae81Jm09", n: "2027 Finance & Habit System (Excel)", p: ["14 USD", "$14"],
      no: "Engelsk Excel-system for økonomi og vaner i 2027, med dashboard.",
      en: "English Excel system for money and habits in 2027, with a dashboard." },
    lonn: { u: S + "14A28rb6d4t8cX3cmg1Jm04", n: "Lønn, Skatt & Skattekort 2027", p: ["199 kr", "199 NOK"],
      no: "Excel-arbeidsbok med fem faner (oversikt, skatteberegning, pendler og reise, månedslønn og feriepenger, satser), bruksanvisning (PDF) og LES_MEG.",
      en: "Excel workbook with five sheets (overview, tax calculation, commuting, monthly pay and holiday pay, rates), a PDF guide and a readme. In Norwegian." },
    faktura: { u: S + "fZu9ATa291gW8GNeuo1Jm05", n: "Faktura-, Purre- og Inkassopakke for små AS/ENK 2027", p: ["290 kr", "290 NOK"],
      no: "Excel-fakturamal med KID, maler i DOCX og PDF for purring, inkassovarsel (§ 9) og betalingsoppfordring (§ 10), sjekkliste for salgsdokument og LES_MEG.",
      en: "Excel invoice template with KID, DOCX and PDF templates for reminders and Norwegian debt-collection notices, a checklist and a readme. In Norwegian." },
    ada: { u: S + "4gMeVd3DL0cS5uBfys1Jm0a", n: "ADA Pay Merchant Kit v1 (Cardano Preprod Testnet)", p: ["19 USD", "$19"],
      no: "Startpakke for butikk på Cardano Preprod (testnett, ikke mainnet): TypeScript-kildekode, engelsk README og guide, MIT-lisens.",
      en: "Merchant starter kit for Cardano Preprod (testnet only, no mainnet): TypeScript source, English README and guide, MIT license." }
  };

  var APPS = [
    ["Norskprøve-trener", "https://norskprove-trener.apps.grok.bot", ["Øv til Norskprøven A2–B2. 10 oppgaver er gratis. Full tilgang: 79 kr for 1 måned eller 299 kr til du har bestått.", "Practice for the Norwegian language test, A2–B2. 10 tasks are free. Full access: 79 NOK for 1 month or 299 NOK until you pass."]],
    ["Klagehjelpen", "https://klagehjelpen.apps.grok.bot", ["Ferdig klagebrev med lovhenvisninger. 79 kr per brev, ingen abonnement.", "Complaint letters with legal references (Norwegian). 79 NOK per letter, no subscription."]],
    ["Teoriprøven klasse B", "https://teoriproven-b.apps.grok.bot", ["Øv til teoriprøven for bil.", "Practice the Norwegian driving theory test."]]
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
    "skattepakke-2026-2027": [["skattepakke"], "Du ser på Årsoppgjør- og Skattepakken 2026/2027.", ""],
    "mva-kalkulator": [["skattepakke"], "Du ser på MVA-kalkulatoren.", ""],
    "formuesskatt-2027": [["skattepakke"], "Du ser på formuesskattkalkulatoren.", ""],
    "utbytte-vs-lonn-2027": [["skattepakke"], "Du ser på lønn mot utbytte.", ""],
    "timepris-bygg-kalkulator": [["bygg"], "Du ser på timepriskalkulatoren for bygg.", ""],
    "oppussing-budsjett-kalkulator": [["bygg"], "Du ser på oppussingskalkulatoren.", ""],
    "elbil-lading": [["ev"], "Du ser på ladekalkulatoren for elbil.", ""],
    "cs2-config": [["cs2"], "Du ser på CS2-konfigverktøyet.", "You're on the CS2 config tool."],
    "cs2-edpi-calculator": [["cs2"], "Du ser på eDPI-kalkulatoren.", "You're on the CS2 eDPI calculator."],
    "cs2-launch-options-2027": [["cs2"], "Du ser på CS2 launch options.", "You're on the CS2 launch options generator."],
    "3d-generator": [["desk", "ev"], "Du ser på STL-generatoren.", "You're on the free STL generator."],
    "cardano-fee-staking-calculator": [["ada"], "Du ser på Cardano-kalkulatoren.", "You're on the Cardano fee and staking calculator."],
    "kjopsvilkar": [[], "Du ser på kjøpsvilkårene.", ""],
    "kjopsvilkar-en": [[], "Du ser på kjøpsvilkårene.", "You're on the Terms of Purchase page."],
    "personvern": [[], "Du ser på personvernerklæringen.", ""],
    "personvern-en": [[], "Du ser på personvernerklæringen.", "You're on the Privacy Policy page."]
  };

  var slug = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  var page = PAGES[slug] || PAGES.index;

  // Svar bygges av blokker: tekst (streng) eller lenke {a: tekst, h: adresse, btn: kjøpsknapp}
  function link(a, h, btn) { return { a: a, h: h, btn: !!btn }; }
  // Engelske svar lenker til den engelske vilkårssiden, norske svar til den norske.
  function termsLink() { return link(T("Kjøpsvilkår", "Terms of Purchase"), T("/kjopsvilkar.html", "/kjopsvilkar-en.html")); }
  function privacyLink() { return link(T("Personvern", "Privacy Policy"), T("/personvern.html", "/personvern-en.html")); }
  function product(k, withText) {
    var x = P[k], pr = EN ? x.p[1] : x.p[0], out = [x.n + " – " + pr + (withText === false ? "" : ": " + (EN ? x.en : x.no))];
    if (k === "cs2" || k === "ada") {
      pr = k === "cs2" ? "9 USD" : "19 USD";
      out[0] = x.n + " – " + pr + (withText === false ? "" : ": " + (EN ? x.en : x.no));
      out.push(T("Engangsbetaling i USD. Stripe-kassen kan vise prisen i USD eller norske kroner (NOK). Omregning til NOK kan inkludere et vekslingsgebyr som vises i kassen. Forbrukere har normalt 14 dagers angrerett. Den faller bort for digitalt innhold bare når leveringen starter etter ditt uttrykkelige samtykke og din erkjennelse av at angreretten faller bort, og du har fått bekreftelse.",
        "One-time payment in USD. Stripe checkout may show the price in USD or Norwegian kroner (NOK). Conversion to NOK may include a currency conversion fee shown at checkout. Consumers normally have a 14-day right of withdrawal. For digital content, this right is lost only if delivery starts after your express consent and acknowledgment that the right is lost, and you receive confirmation."));
      if (k === "ada") out.push(T("Bare for Cardano Preprod-testnettet; mainnet er blokkert. Widget og servermeldinger er på norsk. Ingen ekte lommebok er testet.", "Cardano Preprod testnet only; mainnet is blocked. Widget and server messages are in Norwegian. No real wallet has been tested."));
      out.push(termsLink());
    }
    out.push(link(T("Kjøp ", "Buy ") + "(" + pr + ")", x.u, true));
    return out;
  }
  function mail(text) { return [text, link(MAIL, "mailto:" + MAIL)]; }
  function allProducts() {
    var out = [T("Alle 10 pakker (engangsbetaling, betaling i Stripe etter samtykke):", "All 10 packs (one-time payment, payment in Stripe after consent):")];
    Object.keys(P).forEach(function (k) { out.push(link(P[k].n + " – " + (EN ? P[k].p[1] : P[k].p[0]), P[k].u)); });
    return out;
  }
  function pack() {
    var keys = page[0].length ? page[0] : Object.keys(P);
    var out = [];
    keys.forEach(function (k) { out = out.concat(product(k)); });
    return out;
  }
  function payment() {
    return [T("Du betaler i Stripe Checkout med kort, eller Apple Pay / Google Pay når kassen viser det på enheten din. Kassen viser hvilke betalingsmåter som gjelder for deg, også om Vipps eller PayPal tilbys. Etter betaling sender Stripe deg videre til nedlastingssiden vår for umiddelbar digital nedlasting. Ingenting sendes i posten.",
      "You pay in Stripe Checkout by card, or Apple Pay / Google Pay when the checkout offers it on your device. The checkout shows which payment methods apply to you, including whether Vipps or PayPal is offered. After payment, Stripe redirects you to our download page for instant digital download. Nothing is shipped."),
      T("Får du ikke lastet ned? Skriv til oss med e-posten du brukte i kassen:", "Download not working? Email us from the address you used at checkout:"), link(MAIL, "mailto:" + MAIL)];
  }
  function refund() {
    return [T("Forbrukere har som hovedregel 14 dagers angrerett. For digitalt innhold faller den bort etter angrerettloven § 22 bokstav n bare når du uttrykkelig har samtykket til umiddelbar levering, erkjent at angreretten da går tapt, og fått bekreftelse. Mangler ett av vilkårene, gjelder angreretten fortsatt.",
      "Consumers normally have a 14-day right of withdrawal. For digital content it is lost under section 22 (n) of the Norwegian Right of Withdrawal Act only when you have expressly consented to immediate delivery, acknowledged that you lose the right, and received confirmation. If any condition is missing, the right still applies."),
      termsLink(), privacyLink()].concat(mail(T("Angre eller spørre:", "To withdraw or ask:")));
  }
  function support() { return mail(T("Kontakt oss på e-post:", "Contact us by email:")); }
  function privacy() {
    return [T("Kalkulatorene er gratis og regner i nettleseren din. Tallene du skriver inn lagres ikke på noen server. Denne hjelperen sender heller ikke noe.",
      "The calculators are free and run in your browser. The numbers you enter are not stored on any server. This helper sends nothing either."),
      privacyLink()];
  }
  function calculators() {
    return [T("Alle kalkulatorene er 100 % gratis, kjører i nettleseren og lagrer ikke tallene dine på server.", "All calculators are free, run in your browser and do not store your numbers on a server."),
      link(T("Skattekort 2027", "Tax card 2027 (Norwegian)"), "/skattekort-2027.html"), link(T("Boliglån", "Mortgage (Norwegian)"), "/boliglan.html"),
      link(T("Budsjettmal 2027", "Budget 2027 (Norwegian)"), "/budsjettmal-2027.html"), link(T("Fakturagenerator", "Invoice generator (Norwegian)"), "/faktura.html"),
      link("CS2 launch options", "/cs2-launch-options-2027.html"), link(T("3D STL-generator", "3D STL generator"), "/3d-generator.html"), link(T("Alle verktøy", "All tools"), "/")];
  }
  function apps() {
    var out = [T("Våre tre apper (gratis å prøve):", "Our three apps (free to try):")];
    APPS.forEach(function (a) { out.push(link(a[0], a[1])); out.push(T(a[2][0], a[2][1])); });
    return out;
  }
  function which() {
    if (page[0].length === 1) return [T("For denne siden passer:", "For this page:")].concat(product(page[0][0]));
    if (page[0].length) return pack();
    return [T("Velg etter behov: skatt og lønn → Lønn, Skatt & Skattekort (199 kr). Boliglån og budsjett → Privatøkonomi og Boliglån (299 kr). Faktura og purring → Fakturapakken (290 kr). ENK/AS årsoppgjør → Skattepakken (390 kr). Byggejobber → ByggKalk (390 kr). Spør gjerne om CS2, 3D eller Cardano.",
      "Pick by need: CS2 performance → Frametime Guide ($9). 3D printing → Desk Pack ($14) or EV Holders ($9). Money and habits in English → Finance & Habit System ($14). Cardano testnet development → ADA Pay Kit ($19). The Norwegian finance packs are listed under prices.")];
  }

  function receipt() {
    return mail(T("Kvittering for kjøpet kommer fra Stripe. Trenger du faktura eller finner du ikke kvitteringen, skriv til oss med e-posten du brukte i kassen:",
      "The receipt for your purchase comes from Stripe. If you need an invoice or cannot find the receipt, email us from the address you used at checkout:"));
  }
  function vat() {
    return [T("ROSÅSEN AS er ikke registrert i Merverdiavgiftsregisteret. Prisene er uten merverdiavgift, og det kommer ingen merverdiavgift i tillegg.",
      "ROSÅSEN AS is not registered for Norwegian VAT. Prices are without VAT, and no VAT is added.")];
  }
  function subscription() {
    return [T("Nei. Pakkene er engangskjøp. Det er ikke et abonnement, og ingenting fornyes automatisk. Klagehjelpen koster 79 kr per brev, uten abonnement. Norskprøve-trener har full tilgang for 79 kr i 1 måned eller 299 kr til du har bestått; se vilkårene i appen.",
      "No. The packs are one-time purchases. There is no subscription and nothing renews automatically. Klagehjelpen costs 79 NOK per letter, with no subscription. Norskprøve-trener offers full access for 79 NOK for 1 month or 299 NOK until you pass; see the terms in the app.")];
  }
  function files() {
    return [T("Regnearkene er .xlsx-filer uten makroer. De er testet i LibreOffice Calc. Microsoft Excel og Google Sheets er ikke testet separat.",
      "The spreadsheets are .xlsx files without macros. They are tested in LibreOffice Calc. Microsoft Excel and Google Sheets have not been tested separately.")];
  }
  function license() {
    return [T("Du kan bruke filene privat eller i egen virksomhet, men ikke selge, dele eller legge dem ut for andre. Unntak: filer med egen åpen lisens, som MIT-lisensen i ADA Pay Merchant Kit v1.",
      "You may use the files privately or in your own business, but not sell, share or publish them for others. Exception: files with their own open license, such as the MIT license in ADA Pay Merchant Kit v1."),
      termsLink()];
  }
  function printed() {
    return [T("EV-holderne og SKÅDIS/Gridfinity-modellene er digitalt kontrollert (tette STL/STEP-filer), men ikke fysisk testprintet ennå. Print en prøvedel og sjekk toleranser og passform først.",
      "The EV holders and the SKÅDIS/Gridfinity models have been checked digitally (watertight STL/STEP files), but they have not yet been physically test-printed. Print a test part and check tolerances and fit first.")]
      .concat(product("desk")).concat(product("ev"));
  }
  // HB-15: gateadressen skal bare stå i kjopsvilkar.html og personvern.html, så svaret lenker dit.
  function currency() {
    return [T("Fem pakker er priset i norske kroner og fem i amerikanske dollar. Pris og valuta står ved hver pakke og i Stripe-kassen. For pakker i USD kan kassen vise prisen i USD eller NOK; omregning til NOK kan inkludere et vekslingsgebyr som vises i kassen.",
      "Prices are shown in US dollars on the English pages: CS2 Frametime Guide $9, EV Charger Holders $9, 3D Desk Pack $14, Finance & Habit System $14, ADA Pay Merchant Kit v1 $19. The Norwegian packs are priced in NOK. For packs priced in USD, Stripe checkout may show the price in USD or Norwegian kroner (NOK); conversion to NOK may include a currency conversion fee shown at checkout.")];
  }
  function terms() {
    return [T("Kjøpsvilkårene for ROSÅSEN AS:", "The Terms of Purchase:"), termsLink(),
      privacyLink()];
  }
  function address() {
    return [T("ROSÅSEN AS, org.nr 938 915 741. Forretningsadressen står i kjøpsvilkårene:", "ROSÅSEN AS, org. no. 938 915 741. The business address is listed in the terms of purchase:"),
      termsLink()].concat(mail(T("Kontakt oss på e-post:", "Contact us by email:")));
  }

  var PRODUCTS = [
    [/skattepakke|årsoppgj|utbytte|dividend|\bmva\b|\bvat\b|\benk\b|formue/, "skattepakke"],
    [/skatt|skattekort|\blønn|salary|\btax|feriepeng|pendler|reisefradrag/, "lonn"],
    [/bolig|lån|mortgage|budsjett|budget|sparing|privatøkonomi/, "privat"],
    [/faktura|invoice|purr|inkasso|kid\b/, "faktura"],
    [/bygg|tømrer|håndverk|oppussing|timepris|byggkalk/, "bygg"],
    [/cs2|counter|frametime|fps|launch option|edpi|diagnostic|diagnoseskript|script/, "cs2"],
    [/zaptec|easee|type ?2|\bev\b|elbil|lader|charger/, "ev"],
    [/skådis|skadis|gridfinity|stl\b|3d|desk/, "desk"],
    [/ada\b|cardano|preprod/, "ada"],
    [/habit|finance|vane/, "finance"]
  ];

  var TOPICS = [
    [/mainnet|testnet|testnett/, "ada"],
    [/currency|valuta|\busd\b|dollars?|\bnok\b/, currency],
    [/\bterms\b|vilkår|vilkar|kj[øo]psvilk/, terms],
    // Kvittering/faktura for eget kjøp (HB-03), før refusjon og betaling
    [/kvittering|kvitering|receipt|reciept|recipt|faktura for (kj[øo]pet|kj[øo]p)|faktua|invoice for (my |the |your )?(purchase|order)/, receipt],
    [/angre|refund|refnd|refunsjon|refusjon|retur|return|pengene tilbake|money back|§ ?22|withdraw(al)?\b|cancel/, refund],
    [/abonnement|abonnemnt|abonnemang|abonnere|subscription|subscribe|forny|renew/, subscription],
    [/\bmva\b.*\b(pris|prisen|inkludert|inkl|kommer|p[åa])|\b(pris|prisen).*\bmva\b|\bvat\b|merverdi/, vat],
    [/lisens|license|licence|\bmit\b|resale|videreselg|videresalg|selge .{0,20}videre|resell|kommersiell|commercial/, license],
    [/excel|exel|libreoffice|google ?sheets|\bsheets\b|kompatib|compatible|\bmac\b/, files],
    [/test(ed|et)? ?(print|på en ekte|on a real)|real printer|physically|fysisk test|testprint|ekte printer|printer\?|printet\?/, printed],
    [/betal|\bkort\b|apple ?pay|google ?pay|vipps|paypal|stripe|nedlast|last\w* ned|last\w* (jeg|du|man) ned|download|downlod|levering|deliver|\bpay(ment)?\b|checkout|f[åa]r jeg fil|get (the |my )?files?|etter kj[øo]p|after (my |the )?purchase|ship|posten|physical item|fysisk/,
      payment],
    [/personvern|privacy|lagre|store|cookie|data\b|gdpr/, privacy],
    [/\bapp(s|er|ene)?\b|norskprøv|norwegian test|klage|complain|teoripr|driving|førerkort/, apps],
    [/alle (pakk|produkt|pris)|all (pack|product|price)|prisliste|price list|oversikt|overview/, allProducts],
    [/hvilken|passer|anbefal|velge|which|recommend|suit|fits/, which]
  ].concat(PRODUCTS).concat([
    [/kalkulator|calculator|gratis|free|verktøy|tool/, calculators],
    [/adresse|address|organisasjonsnummer|org\.? ?nr/, address],
    [/support|supprt|suport|kontakt|contact|e-?post|email|mail|(?<!klage)hjelp|help|menneske|human|telefon|phone|\bring\w*|virker ikke|not work|problem/, support],
    [/pris|koster|price|cost|how much|hvor mye/, function () { return page[0].length ? pack() : allProducts(); }],
    [/innhold|hva f[åa]r jeg|pakke|pack|what.?s in|include/, pack]
  ]);

  var PAGE_EN = EN;
  function answer(q) {
    var s = q.toLowerCase();
    // HB-11: svarspråk følger spørsmålet når det er tydelig, ellers siden.
    EN = PAGE_EN;
    if (/\b(the|what|what's|how|can|do|does|is|are|my|refund|download|price|which|you|your)\b/.test(s) && !/[æøå]|\b(hva|hvordan|kan|jeg|er|og|hvilken|dere|deres)\b/.test(s)) EN = true;
    else if (/[æøå]|\b(hva|hvordan|kan|jeg|er|og|hvilken|dere|deres|koster|pakken|pakke)\b/.test(s)) EN = false;
    var res = null, hit = -1;
    for (var i = 0; i < TOPICS.length; i++) {
      if (TOPICS[i][0].test(s)) { hit = i; res = typeof TOPICS[i][1] === "string" ? product(TOPICS[i][1]) : TOPICS[i][1](); break; }
    }
    if (!res) return mail(T("Det har jeg ikke et sikkert svar på. Prøv en av knappene, eller send spørsmålet til:", "I don't have a reliable answer to that. Try one of the buttons, or send your question to:"));
    // HB-13: kombispørsmål (f.eks. pris + angrerett) får også den navngitte pakken.
    if (TOPICS[hit][1] === refund && /koster|pris|price|cost|how much/.test(s)) {
      for (var j = 0; j < PRODUCTS.length; j++) {
        if (PRODUCTS[j][0].test(s)) { res = res.concat(product(PRODUCTS[j][1])); break; }
      }
    }
    return res;
  }

  var CSS = [
    ".rb-hb-root{position:fixed;right:12px;bottom:12px;z-index:2147483000;font:15px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1f1d1a;text-align:left;letter-spacing:normal;text-transform:none}",
    ".rb-hb-root *{box-sizing:border-box}",
    ".rb-hb-root [hidden]{display:none!important}",
    ".rb-hb-root button{font:inherit;margin:0;width:auto;min-height:0;min-width:0;box-shadow:none;filter:none;text-transform:none;letter-spacing:normal;cursor:pointer}",
    ".rb-hb-root .rb-hb-open{background:#2f4a3a;color:#fff;border:1px solid #fff;border-radius:999px;padding:9px 14px;font-weight:600;font-size:14px;min-height:40px;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".rb-hb-root .rb-hb-open{white-space:nowrap}",
    ".rb-hb-root.rb-hb-away{pointer-events:none}",
    ".rb-hb-root.rb-hb-away .rb-hb-open{visibility:hidden}",
    ".rb-hb-root.rb-hb-mini .rb-hb-open{display:block;width:44px;min-width:44px;max-width:44px;height:44px;min-height:44px;max-height:44px;padding:0;border-radius:50%;font-size:20px;line-height:1;text-align:center}",
    ".rb-hb-root.rb-hb-mini .rb-hb-full{display:none}",
    ".rb-hb-root .rb-hb-icon{display:none}",
    ".rb-hb-root.rb-hb-mini .rb-hb-icon{display:inline}",
    ".rb-hb-end{display:block;margin:1.25rem 0 0;}",
    ".rb-hb-end button{background:#2f4a3a;color:#fff;border:1px solid #2f4a3a;border-radius:999px;padding:9px 16px;font:600 14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;min-height:44px;width:auto;cursor:pointer}",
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
    "@media print{.rb-hb-root{display:none!important}}",
    "@media (max-width:40rem){footer.foot,footer{padding-bottom:4.5rem}footer.foot>.wrap,footer>.wrap{padding-right:170px}}",
    "body.rb-hb-has-help{padding-bottom:64px!important}"
  ].join("");

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  function init() {
    var style = el("style"); style.textContent = CSS; document.head.appendChild(style);
    var root = el("div", "rb-hb-root");
    var open = el("button", "rb-hb-open", T("Lurer du på noe?", "Need help?"));
    open.id = "rb-hb-open";
    var helpLabel = open.textContent;
    open.textContent = "";
    var fullLabel = el("span", "rb-hb-full", helpLabel);
    var iconLabel = el("span", "rb-hb-icon", "?");
    iconLabel.setAttribute("aria-hidden", "true");
    open.appendChild(fullLabel); open.appendChild(iconLabel);
    open.setAttribute("aria-label", helpLabel);
    open.setAttribute("title", helpLabel);
    open.setAttribute("aria-controls", "rb-hb-panel");
    open.type = "button"; open.setAttribute("aria-expanded", "false"); open.setAttribute("aria-haspopup", "dialog");
    var panel = el("div", "rb-hb-panel"); panel.hidden = true;
    panel.id = "rb-hb-panel";
    panel.setAttribute("aria-modal", "true");
    panel.tabIndex = -1; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", T("Hjelp fra ROSÅSEN AS", "Help from ROSÅSEN AS"));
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
    root.appendChild(open); root.appendChild(panel); document.body.appendChild(root); document.body.classList.add("rb-hb-has-help");
    // Fast knapp i vanlig flyt nederst, slik at hjelpen alltid kan nås.
    var endWrap = el("div", "rb-hb-end");
    var endOpen = el("button", "", helpLabel);
    endOpen.id = "rb-hb-end-open";
    endOpen.type = "button";
    endOpen.setAttribute("aria-controls", "rb-hb-panel");
    endOpen.setAttribute("aria-haspopup", "dialog");
    endWrap.appendChild(endOpen);
    var mainEl = document.querySelector("main");
    var footEl = document.querySelector("body > footer, footer");
    if (mainEl) mainEl.appendChild(endWrap);
    else if (footEl) footEl.parentNode.insertBefore(endWrap, footEl);
    else document.body.insertBefore(endWrap, root);
    var returnFocus = open;

    function say(blocks, me) {
      var m = el("div", "rb-hb-msg" + (me ? " rb-hb-me" : ""));
      blocks.forEach(function (b) {
        if (typeof b === "string") { m.appendChild(el("p", "", b)); return; }
        var a = el("a", b.btn ? "rb-hb-buy" : "", b.a); a.href = b.h;
        if (b.h.indexOf(S) === 0) {
          var purchaseUrl = b.h;
          var localBox = window.RosasenKjop.find(purchaseUrl);
          a.href = localBox ? "#" + localBox.id : "/index.html#kjopssamtykke-" + window.RosasenKjop.code(purchaseUrl);
          a.setAttribute("data-kjop", purchaseUrl);
          if (b.btn) {
            var price = b.a.replace(/^(Kjøp|Buy)\s*/, "");
            a.textContent = T("Gå til kjøpsboksen ", "Go to purchase box ") + price;
          }
          a.addEventListener("click", function (e) {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            var target = window.RosasenKjop.find(purchaseUrl);
            show(false);
            if (target) {
              e.preventDefault();
              window.RosasenKjop.go(target);
            } else {
              this.href = "/index.html#kjopssamtykke-" + window.RosasenKjop.code(purchaseUrl);
            }
          });
        } else if (/^https:/.test(b.h)) { a.target = "_blank"; a.rel = "noopener"; }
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
      panel.hidden = !v;
      root.classList.remove("rb-hb-mini", "rb-hb-away");
      root.style.top = ""; root.style.bottom = ""; root.style.left = ""; root.style.right = ""; open.hidden = v; open.setAttribute("aria-expanded", String(v));
      if (v && !greeted) {
        greeted = true;
        say([T("Hei! " + page[1] + " Hva lurer du på?", "Hi! " + (page[2] || "You're on a ROSÅSEN AS page.") + " How can I help?")]);
      }
      if (v) x.focus(); else {
        if (typeof avoid === "function") avoid(); else if (typeof queue === "function") queue();
        if (root.classList.contains("rb-hb-away")) {
          endOpen.focus({ preventScroll: returnFocus !== endOpen });
        } else if (returnFocus === endOpen) endOpen.focus({ preventScroll: true });
        else open.focus({ preventScroll: true });
      }
    }
    open.addEventListener("click", function () { returnFocus = open; show(true); });
    endOpen.addEventListener("click", function () { returnFocus = endOpen; show(true); });
    x.addEventListener("click", function () { show(false); });
    function focusables() {
      return Array.prototype.filter.call(panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'), function (n) {
        return n.getClientRects().length > 0 && getComputedStyle(n).visibility !== "hidden" && !n.closest("[hidden]");
      });
    }
    document.addEventListener("keydown", function (e) {
      if (panel.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); show(false); return; }
      if (e.key !== "Tab") return;
      var f = focusables();
      if (!f.length) { e.preventDefault(); panel.focus(); return; }
      var first = f[0], last = f[f.length - 1], active = document.activeElement;
      if (!panel.contains(active) || active === panel) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("focusin", function (e) {
      if (!panel.hidden && !panel.contains(e.target)) {
        var f = focusables();
        (f[0] || panel).focus();
      }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim(); if (!q) return;
      input.value = "";
      ask(q, function () { return answer(q); });
    });

    // Hjelpeknappen flyttes for ikke å dekke kjøp, samtykke, tekst eller kontroller. Uten ledig plass blir den et ikon eller skjules; en fast hjelpeknapp står nederst.
    var pending = false;
    var PAD = 4;
    function shown(elm) {
      if (elm.checkVisibility && !elm.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
      var cs = getComputedStyle(elm);
      if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) <= 0.05) return false;
      var d = elm.closest("details:not([open])");
      return !(d && !elm.closest("summary"));
    }
    function purchaseAreas() {
      var list = [];
      var links = document.querySelectorAll('a[href*="buy.stripe.com"], a[data-href*="buy.stripe.com"]');
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        if (root.contains(a) || !shown(a)) continue;
        list.push(a.getBoundingClientRect());
        var box = a.closest(".fm248-boks, .fm210-boks, .fm214-boks, .cta, .cta-blokk, .kjop-pakke, .pakke, .card, article, .fm228-tilbud");
        if (box && shown(box)) {
          var br = box.getBoundingClientRect();
          if (br.height <= window.innerHeight * 0.7) list.push(br);
          else list.push((a.closest("p") || a).getBoundingClientRect());
        }
      }
      var consents = document.querySelectorAll(".rb-kjop, .angre-boks");
      for (var j = 0; j < consents.length; j++) {
        if (shown(consents[j])) list.push(consents[j].getBoundingClientRect());
      }
      // FM-272 P2-2: hjelpeknappen skal ikke dekke Google Ads-samtykkeboksen.
      var ads = document.getElementById("rosaasen-samtykke");
      if (ads && shown(ads)) list.push(ads.getBoundingClientRect());
      return list;
    }

    function avoid() {
      pending = false;
      root.classList.remove("rb-hb-away", "rb-hb-mini");
      if (!panel.hidden) return;
      var areas = purchaseAreas();
      var W = document.documentElement.clientWidth || window.innerWidth;
      var H = window.innerHeight;
      var obstacles = [];
      function visibleRect(r) { return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; }
      function clipped(r, elm) {
        var out = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        for (var a = elm; a && a !== document.body; a = a.parentElement) {
          var cs = getComputedStyle(a);
          if (/(auto|scroll|hidden|clip)/.test(cs.overflowX + " " + cs.overflowY)) {
            var ar = a.getBoundingClientRect();
            out.left = Math.max(out.left, ar.left); out.right = Math.min(out.right, ar.right);
            out.top = Math.max(out.top, ar.top); out.bottom = Math.min(out.bottom, ar.bottom);
          }
        }
        out.width = out.right - out.left; out.height = out.bottom - out.top;
        return out;
      }
      var skip = ".skip, script, style, noscript, template, title";
      var controls = document.querySelectorAll('a[href], a[data-href], button, input:not([type="hidden"]), select, textarea, summary, label, img, svg, canvas, video, iframe, table, #rosaasen-samtykke');
      for (var c = 0; c < controls.length; c++) {
        var control = controls[c];
        if (root.contains(control) || control.closest(skip)) continue;
        var cr = control.getBoundingClientRect();
        if (!visibleRect(cr) || !shown(control)) continue;
        cr = clipped(cr, control.parentElement);
        if (visibleRect(cr)) obstacles.push(cr);
      }
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var node;
      var cache = new Map();
      while ((node = walker.nextNode())) {
        if (!node.nodeValue || !/\S/.test(node.nodeValue)) continue;
        var parent = node.parentElement;
        if (!parent || root.contains(parent) || parent.closest(skip)) continue;
        var pr = parent.getBoundingClientRect();
        if (!visibleRect(pr)) continue;
        var ok = cache.get(parent);
        if (ok === undefined) { ok = shown(parent); cache.set(parent, ok); }
        if (!ok) continue;
        var range = document.createRange();
        range.selectNodeContents(node);
        var rects = range.getClientRects();
        for (var q = 0; q < rects.length; q++) {
          if (!visibleRect(rects[q])) continue;
          var tr = clipped(rects[q], parent);
          if (visibleRect(tr)) obstacles.push(tr);
        }
      }
      function hits(r, list, pad) {
        for (var j = 0; j < list.length; j++) {
          var b = list[j];
          var w = Math.min(r.right + pad, b.right) - Math.max(r.left - pad, b.left);
          var hh = Math.min(r.bottom + pad, b.bottom) - Math.max(r.top - pad, b.top);
          if (w > 0 && hh > 0) return true;
        }
        return false;
      }
      function find(mini) {
        root.classList.toggle("rb-hb-mini", mini);
        var size = open.getBoundingClientRect();
        var bw = size.width, bh = size.height;
        var xs = [W - 12 - bw, 12];
        var extra = [W - 4 - bw, 4, (W - bw) / 2];
        var ys = [H - 12 - bh, 12];
        for (var y = H - 12 - bh - 12; y > 4; y -= 12) ys.push(y);
        ys.push(4);
        // Foretrekk høyre og venstre kant, nedenfra og opp.
        var orders = [xs, extra];
        for (var o = 0; o < orders.length; o++) {
          for (var i = 0; i < ys.length; i++) {
            var yy = o === 0 && i === 1 ? 12 : ys[i];
            // Ingen grunn til å dekke toppen før flere posisjoner lenger ned er prøvd.
            for (var k = 0; k < orders[o].length; k++) {
              var xx = orders[o][k];
              if (xx < 0 || yy < 0 || xx + bw > W || yy + bh > H) continue;
              var r = { left: xx, top: yy, right: xx + bw, bottom: yy + bh };
              if (!hits(r, areas, PAD) && !hits(r, obstacles, 2)) return { x: xx, y: yy };
            }
          }
        }
        if (mini) {
          // Sjekk også nøyaktige mellomrom mellom tekstlinjer.
          var exact = [];
          var all = areas.concat(obstacles);
          for (var z = 0; z < all.length; z++) {
            exact.push(all[z].bottom + 2, all[z].top - bh - 2);
          }
          exact.sort(function (a, b) { return b - a; });
          for (var ei = 0; ei < exact.length; ei++) {
            var ey = exact[ei];
            if (ey < 4 || ey + bh > H - 4) continue;
            var exs = [W - 4 - bw, 4, (W - bw) / 2];
            for (var ek = 0; ek < exs.length; ek++) {
              var ex = exs[ek];
              var er = { left: ex, top: ey, right: ex + bw, bottom: ey + bh };
              if (!hits(er, areas, PAD) && !hits(er, obstacles, 1.5)) return { x: ex, y: ey };
            }
          }
        }
        return null;
      }
      var found = find(false);
      if (!found) found = find(true);
      if (found) {
        root.style.left = found.x + "px"; root.style.top = found.y + "px";
        root.style.right = "auto"; root.style.bottom = "auto";
        var actual = open.getBoundingClientRect();
        if (actual.left < 0 || actual.top < 0 || actual.right > W + 0.5 || actual.bottom > H + 0.5 ||
            hits(actual, areas, 0) || hits(actual, obstacles, 0)) found = null;
      }
      if (!found) {
        // Ingen ledig plass: skjul den flytende knappen. Hjelpen finnes fortsatt nederst på siden.
        root.classList.remove("rb-hb-mini");
        root.classList.add("rb-hb-away");
        root.style.left = "auto"; root.style.top = "auto";
        root.style.right = "12px"; root.style.bottom = "12px";
      }
    }
    function queue() { if (!pending) { pending = true; requestAnimationFrame(avoid); } }
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    addEventListener("load", queue);
    document.addEventListener("input", queue, true);
    document.addEventListener("change", queue, true);
    document.addEventListener("click", function () { queue(); setTimeout(queue, 150); }, true);
    document.addEventListener("toggle", queue, true);
    if (window.MutationObserver) {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          var host = t.nodeType === 1 ? t : t.parentElement;
          if (host && (root.contains(host) || host === document.body && muts[i].type === "attributes" && muts[i].attributeName === "class")) continue;
          queue(); return;
        }
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "hidden", "open", "value"] });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    queue();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
