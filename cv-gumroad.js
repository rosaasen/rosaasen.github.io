/* ROSÅSEN AS – kobler kjøpsknappene på CV-siden til én Gumroad-konstant.
   Konstanten GUMROAD_URL_PLASSHOLDER står i cv-og-jobbsoknad-2027.html.
   Er den ikke byttet til en ekte https://….gumroad.com/l/<slug>-lenke, er knappene deaktivert og viser «Kommer snart». */
(function () {
  "use strict";
  var KJOPSTEKST = "Kjøp CV- og søknadspakken (149 kr)";
  var raw = typeof window.GUMROAD_URL_PLASSHOLDER === "string" ? window.GUMROAD_URL_PLASSHOLDER.trim() : "";
  var ready = /^https:\/\/([a-z0-9-]+\.)*gumroad\.com\/l\/[A-Za-z0-9_-]+\/?([?#].*)?$/i.test(raw)
    && raw.indexOf("PLASSHOLDER") === -1
    && raw.indexOf("PLACEHOLDER") === -1;

  var buttons = document.querySelectorAll("#cta-cv-topp, #cta-cv-bunn");
  for (var i = 0; i < buttons.length; i++) {
    var a = buttons[i];
    a.setAttribute("data-gumroad-kjop", "");
    if (ready) {
      a.setAttribute("data-href", raw);
      a.removeAttribute("href");
      a.setAttribute("tabindex", "0");
      a.textContent = KJOPSTEKST;
    } else {
      a.removeAttribute("href");
      a.removeAttribute("data-href");
      a.setAttribute("aria-disabled", "true");
      a.setAttribute("tabindex", "-1");
      a.textContent = "Kommer snart";
    }
  }

  var notice = document.getElementById("cv-ikke-tilgjengelig");
  if (notice) notice.hidden = ready;

  var ld = document.querySelector('script[type="application/ld+json"]');
  if (ld) {
    try {
      var data = JSON.parse(ld.textContent);
      if (data && data.offers) {
        data.offers.availability = ready ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
        if (ready) data.offers.url = raw;
        ld.textContent = JSON.stringify(data, null, 2);
      }
    } catch (e) {}
  }

  if (!ready) {
    ["click", "auxclick", "contextmenu", "dragstart", "keydown"].forEach(function (type) {
      window.addEventListener(type, function (e) {
        if (type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
        var t = e.target;
        var a = t && t.closest ? t.closest("#cta-cv-topp, #cta-cv-bunn") : null;
        if (!a) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    });
  }
})();
