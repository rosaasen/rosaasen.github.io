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
    var out = [T("Alle 10 pakker (engangsbetaling, åpner i Stripe):", "All 10 packs (one-time payment, opens in Stripe):")];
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
    "@media print{.rb-hb-root{display:none!important}}",
    "@media (max-width:40rem){footer.foot,footer{padding-bottom:4.5rem}footer.foot>.wrap,footer>.wrap{padding-right:170px}}",
    "body.rb-hb-pad{padding-bottom:76px!important}"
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

    // Skjul knappen mens den ellers ville dekket en lenke, knapp, skjemafelt eller synlig tekst (også resultattall og priser).
    // Nederst på siden legges det inn tom bunnluft (body.rb-hb-pad), slik at knappen alltid kan nås der.
    var pending = false;
    var PAD = 4;
    function rectsHit(list, r) {
      for (var k = 0; k < list.length; k++) {
        var b = list[k];
        if (b.width > 0 && b.height > 0 && b.right > r.left - PAD && b.left < r.right + PAD && b.bottom > r.top - PAD && b.top < r.bottom + PAD) return true;
      }
      return false;
    }
    function shown(elm) {
      // checkVisibility fanger også innhold i lukkede <details>, som ellers gir usynlige tekstbokser.
      if (elm.checkVisibility && !elm.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
      var cs = getComputedStyle(elm);
      if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) <= 0.05) return false;
      var d = elm.closest("details:not([open])");
      return !(d && !elm.closest("summary"));
    }
    function overlapsContent(r) {
      var els = document.querySelectorAll('a[href], a.btn, button, input, select, textarea, summary, label, [role="button"], [contenteditable="true"], img, svg, canvas, video, iframe, .rel-kort, .kjop-trygg li, .kjop-trygg a');
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (root.contains(e) || !shown(e)) continue;
        if (rectsHit([e.getBoundingClientRect()], r)) return true;
      }
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !/\S/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
          var p = n.parentElement;
          if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(p.tagName) || root.contains(p)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var node;
      while ((node = walker.nextNode())) {
        var parent = node.parentElement;
        var pb = parent.getBoundingClientRect();
        // Rask forhåndssjekk: bare tekstnoder der forelderens boks er nær knappen måles med Range.
        if (!(pb.right > r.left - 8 && pb.left < r.right + 8 && pb.bottom > r.top - 8 && pb.top < r.bottom + 8)) continue;
        if (!shown(parent) || parent.closest("[hidden]")) continue;
        var range = document.createRange();
        range.selectNodeContents(node);
        if (rectsHit(range.getClientRects(), r)) return true;
      }
      return false;
    }
    function avoid() {
      pending = false;
      if (!panel.hidden) return;
      var r = open.getBoundingClientRect();
      var hit = overlapsContent(r);
      var doc = document.documentElement;
      var atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
      if (hit && atBottom && !document.body.classList.contains("rb-hb-pad")) {
        // Nederst og fortsatt treff: legg til tom bunnluft og mål på nytt etter layout.
        document.body.classList.add("rb-hb-pad");
        hit = overlapsContent(open.getBoundingClientRect());
      }
      root.classList.toggle("rb-hb-away", hit);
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
