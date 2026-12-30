/* ROSÅSEN AS: samtykkeboks for Google Ads-måling. Valget lagres i localStorage 'rosaasen_ads_consent'.
   FM-272 P1-2: grunnleggende samtykke. gtag.js lastes bare når valget er «granted». Før valg og etter «Avslå» sendes ingenting til Google.
   FM-272 P2-1: boksen ligger i vanlig flyt øverst på siden og dekker ikke innhold.
   FM-272 P2-6: ved «Avslå» slettes Googles annonse-informasjonskapsler _gcl_aw, _gcl_au og _gcl_ls. */
(function () {
  "use strict";
  var KEY = "rosaasen_ads_consent";
  var ID = "rosaasen-samtykke";
  var TAG_ID = "AW-18631159804";
  var EN = /^en/i.test(document.documentElement.lang || "");
  var T = function (no, en) { return EN ? en : no; };

  function read() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { window.localStorage.setItem(KEY, v); } catch (e) {} }

  function gtagSafe() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") { window.gtag = function () { window.dataLayer.push(arguments); }; }
    return window.gtag;
  }

  function loadTag() {
    if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + TAG_ID;
    document.head.appendChild(s);
  }

  function apply(v) {
    var g = gtagSafe();
    var s = v === "granted" ? "granted" : "denied";
    g("consent", "update", { ad_storage: s, ad_user_data: s, ad_personalization: s, analytics_storage: s });
    g("set", "ads_data_redaction", v !== "granted");
    if (v === "granted") loadTag();
  }

  function deleteAdsCookies() {
    var names = ["_gcl_aw", "_gcl_au", "_gcl_ls"];
    var host = window.location.hostname || "";
    var domains = ["", host, "." + host];
    var parts = host.split(".");
    if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    var paths = ["/", window.location.pathname.replace(/[^/]*$/, "") || "/"];
    for (var i = 0; i < names.length; i++) {
      for (var d = 0; d < domains.length; d++) {
        for (var p = 0; p < paths.length; p++) {
          document.cookie = names[i] + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=" + paths[p] + (domains[d] ? "; domain=" + domains[d] : "");
        }
      }
      try { window.localStorage.removeItem(names[i]); } catch (e) {}
    }
  }

  function css() {
    if (document.getElementById(ID + "-css")) return;
    var st = document.createElement("style");
    st.id = ID + "-css";
    st.textContent =
      "#" + ID + "{position:static!important;display:block;box-sizing:border-box;width:100%;max-width:none;margin:0;" +
      "background:#1f1d1a;color:#fff;border:0;border-bottom:1px solid #fff;border-radius:0;padding:5px 10px;box-shadow:none;" +
      "font:14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;text-align:left}" +
      "#" + ID + "[hidden]{display:none!important}" +
      "#" + ID + " .rs-inner{max-width:72rem;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}" +
      "#" + ID + " p{margin:0!important;color:#fff;font-size:14px!important;line-height:1.35!important;flex:1 1 9rem}" +
      "#" + ID + " a{color:#fff;text-decoration:underline}" +
      "#" + ID + " .rs-rad{display:flex;gap:8px;flex-wrap:wrap;flex:0 0 auto}" +
      "#" + ID + " button{font:inherit;font-weight:700;font-size:14px;min-height:36px!important;min-width:76px;margin:0;padding:4px 12px;border-radius:8px;cursor:pointer;width:auto;box-shadow:none}" +
      "#" + ID + " .rs-avsla{background:#fff;color:#1f1d1a;border:2px solid #fff}" +
      "#" + ID + " .rs-godta{background:#fff;color:#1f1d1a;border:2px solid #fff}" +
      "#" + ID + " button:focus-visible,#" + ID + " a:focus-visible{outline:3px solid #f2b84b;outline-offset:2px}" +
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
    b.setAttribute("role", "region");
    b.setAttribute("aria-labelledby", ID + "-tekst");
    b.hidden = true;
    var inner = document.createElement("div");
    inner.className = "rs-inner";
    var p = document.createElement("p");
    p.id = ID + "-tekst";
    p.appendChild(document.createTextNode(T("Google Ads-måling bare hvis du godtar. ", "We use Google Ads to measure whether ads lead to sales. Nothing is sent to Google before you accept. ")));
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
    inner.appendChild(p);
    inner.appendChild(rad);
    b.appendChild(inner);
    document.body.insertBefore(b, document.body.firstChild);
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
    if (v !== "granted") deleteAdsCookies();
    apply(v);
    hide();
    if (v === "granted") document.dispatchEvent(new Event("rosaasen-ads-consent"));
  }

  window.rosaasenResetConsent = function () { show(true); };

  function init() {
    var s = read();
    if (s === "granted") apply("granted");
    else if (s === "denied") { deleteAdsCookies(); }
    if (s !== "granted" && s !== "denied") show(false);
    var btns = document.querySelectorAll("[data-endre-samtykke]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () { window.rosaasenResetConsent(); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
