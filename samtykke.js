/* ROSÅSEN AS: samtykkeboks for Google Ads-måling (Consent Mode v2). Valget lagres i localStorage 'rosaasen_ads_consent'. */
(function () {
  "use strict";
  var KEY = "rosaasen_ads_consent";
  var ID = "rosaasen-samtykke";
  var EN = /^en/i.test(document.documentElement.lang || "");
  var T = function (no, en) { return EN ? en : no; };

  function read() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { window.localStorage.setItem(KEY, v); } catch (e) {} }

  function gtagSafe() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") { window.gtag = function () { window.dataLayer.push(arguments); }; }
    return window.gtag;
  }

  function apply(v) {
    var g = gtagSafe();
    var s = v === "granted" ? "granted" : "denied";
    g("consent", "update", { ad_storage: s, ad_user_data: s, ad_personalization: s, analytics_storage: s });
    g("set", "ads_data_redaction", v !== "granted");
  }

  function css() {
    if (document.getElementById(ID + "-css")) return;
    var st = document.createElement("style");
    st.id = ID + "-css";
    st.textContent =
      "#" + ID + "{position:fixed;left:8px;bottom:64px;z-index:2147482000;box-sizing:border-box;width:calc(100vw - 16px);max-width:26rem;" +
      "background:#1f1d1a;color:#fff;border:1px solid #fff;border-radius:10px;padding:10px 12px;box-shadow:0 6px 22px rgba(0,0,0,.35);" +
      "font:14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;text-align:left}" +
      "#" + ID + "[hidden]{display:none}" +
      "#" + ID + " p{margin:0 0 8px;color:#fff;font-size:14px;line-height:1.4}" +
      "#" + ID + " a{color:#fff;text-decoration:underline}" +
      "#" + ID + " .rs-rad{display:flex;gap:8px;flex-wrap:wrap}" +
      "#" + ID + " button{font:inherit;font-weight:700;font-size:14px;min-height:40px;min-width:96px;margin:0;padding:6px 14px;border-radius:8px;cursor:pointer;width:auto;box-shadow:none}" +
      "#" + ID + " .rs-avsla{background:#fff;color:#1f1d1a;border:2px solid #fff}" +
      "#" + ID + " .rs-godta{background:#fff;color:#1f1d1a;border:2px solid #fff}" +
      "#" + ID + " button:focus-visible,#" + ID + " a:focus-visible{outline:3px solid #f2b84b;outline-offset:2px}" +
      "@media (min-width:40.01rem){#" + ID + "{bottom:8px;left:8px}}" +
      ".rs-endre-samtykke{font:inherit;font-weight:600;min-height:40px;padding:6px 14px;border-radius:8px;border:2px solid #2f4a3a;background:#fff;color:#1f1d1a;cursor:pointer}";
    document.head.appendChild(st);
  }

  function box() { return document.getElementById(ID); }

  function build() {
    css();
    var b = box();
    if (b) return b;
    b = document.createElement("div");
    b.id = ID;
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-modal", "false");
    b.setAttribute("aria-labelledby", ID + "-tekst");
    b.hidden = true;
    var p = document.createElement("p");
    p.id = ID + "-tekst";
    p.appendChild(document.createTextNode(T("Vi bruker Google Ads for å måle om annonser gir salg. Ingen annonse-cookies settes før du godtar. ", "We use Google Ads to measure whether ads lead to sales. No advertising cookies are set before you accept. ")));
    var a = document.createElement("a");
    a.href = T("personvern.html", "personvern-en.html");
    a.textContent = T("Personvern", "Privacy Policy");
    p.appendChild(a);
    var rad = document.createElement("div");
    rad.className = "rs-rad";
    [["denied", T("Avslå", "Decline"), "rs-avsla"], ["granted", T("Godta", "Accept"), "rs-godta"]].forEach(function (d) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = d[2];
      btn.setAttribute("data-samtykke", d[0]);
      btn.textContent = d[1];
      btn.addEventListener("click", function () { choose(d[0]); });
      rad.appendChild(btn);
    });
    b.appendChild(p);
    b.appendChild(rad);
    document.body.appendChild(b);
    return b;
  }

  function show(focus) {
    var b = build();
    b.hidden = false;
    if (focus) { var f = b.querySelector("button"); if (f) f.focus(); }
  }
  function hide() { var b = box(); if (b) b.hidden = true; }

  function choose(v) {
    save(v);
    apply(v);
    hide();
  }

  window.rosaasenResetConsent = function () { show(true); };

  function init() {
    var s = read();
    if (s !== "granted" && s !== "denied") show(false);
    var btns = document.querySelectorAll("[data-endre-samtykke]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () { window.rosaasenResetConsent(); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
