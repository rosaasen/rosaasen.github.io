/* ROSÅSEN AS – Gratis interaktiv CV- og ATS-sjekker (kjører 100 % lokalt i nettleseren). */
(function () {
  "use strict";

  var form = document.getElementById("cv-sjekker-form");
  if (!form) return;

  var textEl = document.getElementById("cv-tekst");
  var outEl = document.getElementById("cv-resultat");
  var scoreEl = document.getElementById("cv-poeng");
  var summaryEl = document.getElementById("cv-oppsummering");
  var listEl = document.getElementById("cv-tiltak");
  var btnReset = document.getElementById("cv-nullstill");

  var checks = [
    { id: "chk-a4", pts: 10, tip: "Bruk ekte A4-format (210 × 297 mm) og eksporter til PDF før innsending." },
    { id: "chk-lengde", pts: 10, tip: "Hold CV-en på 1–2 sider og søknadsbrevet på maks 1 side." },
    { id: "chk-ats", pts: 15, tip: "Bruk ren 1-kolonne-struktur uten tekstbokser eller grafiske ferdighetsbarer når du søker via søknadsportal (ATS)." },
    { id: "chk-tall", pts: 15, tip: "Legg inn minst 3–5 kulepunkter med konkrete tall, omfang eller målbare resultater." },
    { id: "chk-nokkelord", pts: 15, tip: "Tilpass CV-en med 5–8 nøkkelord og fagbegreper direkte fra stillingsannonsen." },
    { id: "chk-kronologi", pts: 10, tip: "Sett siste jobb og siste utdanning øverst (omvendt kronologisk rekkefølge)." },
    { id: "chk-personvern", pts: 10, tip: "Fjern fødselsnummer og unødvendige personopplysninger – oppgi navn, poststed, telefon og e-post." },
    { id: "chk-filnavn", pts: 15, tip: "Bruk ryddig filnavn som CV_Fornavn_Etternavn.pdf og dobbeltsjekk skrivefeil og firmanavn." }
  ];

  function evaluate() {
    var total = 0;
    var tips = [];
    var privacyWarning = false;

    for (var i = 0; i < checks.length; i++) {
      var c = checks[i];
      var el = document.getElementById(c.id);
      if (el && el.checked) {
        total += c.pts;
      } else {
        tips.push(c.tip);
      }
    }

    var raw = textEl ? textEl.value.trim() : "";
    if (raw.length > 30000) raw = raw.slice(0, 30000);
    if (raw.length > 0) {
      var words = raw.split(/\s+/).filter(Boolean).length;
      var hasNumbers = /\d+\s*(%|kr|mill|timer|kunder|prosjekter|ansatte|personer|medarbeidere|brukere|elever|pasienter|henvendelser|varelinjer|år)/i.test(raw) || /\b(?:ledet|reduserte|økte|besvarte|organiserte|solgte)\b[^.\n]{0,60}\b\d+\b/i.test(raw);
      var hasEmail = /[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,24}/i.test(raw);
      var fnrText = raw.replace(/(?:\+47|0047)[\s-]?[4-9]\d(?:[\s-]?\d){6}(?!\d)/g, " ");
      var hasFnr = /(?:^|[^\d])\d{6}(?:[\s.\-–]{0,3})\d{5}(?!\d)/.test(fnrText);

      if (words > 900) {
        tips.unshift("Teksten du limte inn er lang (" + words + " ord). Vurder å stramme inn til 400–700 ord (1–2 sider A4).");
        total = Math.max(0, total - 5);
      }
      if (!hasNumbers) {
        tips.unshift("Fant ingen målbare tall (%, kr, timer, antall) i teksten du limte inn. Legg til konkrete resultater.");
      }
      if (!hasEmail) {
        tips.unshift("Fant ingen e-postadresse i CV-teksten – husk oppdatert kontaktinfo øverst.");
      }
      if (hasFnr) {
        privacyWarning = true;
        tips.unshift("Advarsel: Teksten ser ut til å inneholde et 11-sifret nummer. Ikke skriv fødselsnummer i CV-en.");
        total = Math.max(0, total - 10);
      }
    }

    scoreEl.textContent = total + " / 100 poeng";
    var noInput = raw.length === 0 && !form.querySelector("input[type=checkbox]:checked");
    if (privacyWarning) {
      summaryEl.textContent = "Fjern fødselsnummeret eller det 11-sifrede nummeret før du sender CV-en.";
    } else if (noInput) {
      summaryEl.textContent = "Huk av punktene som stemmer for CV-en din, eller lim inn et utdrag, og beregn poengene på nytt.";
    } else if (total >= 85) {
      summaryEl.textContent = "Sterkt grunnlag. CV-en din dekker de viktigste kravene til norske rekrutterere og ATS-systemer.";
    } else if (total >= 55) {
      summaryEl.textContent = "På god vei. Se forslagene nedenfor for å forbedre CV-en.";
    } else {
      summaryEl.textContent = "Flere viktige punkter mangler. En ferdig, ATS-vennlig norsk mal sparer deg for prøving og feiling.";
    }

    listEl.innerHTML = "";
    if (tips.length === 0) {
      var liOk = document.createElement("li");
      liOk.textContent = "Ingen mangler funnet i sjekklisten. Husk å lese teksten høyt én gang før du sender.";
      listEl.appendChild(liOk);
    } else {
      for (var j = 0; j < tips.length; j++) {
        var li = document.createElement("li");
        li.textContent = tips[j];
        listEl.appendChild(li);
      }
    }
    outEl.hidden = false;
  }

  function clearResult() {
    outEl.hidden = true;
    scoreEl.textContent = "";
    summaryEl.textContent = "";
    listEl.textContent = "";
  }
  form.addEventListener("input", clearResult);
  form.addEventListener("change", clearResult);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    evaluate();
  });

  if (btnReset) {
    btnReset.addEventListener("click", function () {
      form.reset();
      clearResult();
    });
  }
})();
