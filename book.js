/* Where to buy: Amazon store and language edition. Used by the book pages.
   Without a script the button leads to the English edition on amazon.com.
   Edit here, in templates/site/book.js of the design repository, then build again. */
(function () {
  "use strict";
  var EDITIONS = {
    "fontanarrosa-genius": {
      en: { asin: "B0HLZC65TG", searchQuery: "Fontanarrosa Genius Federico Winer" },
      // TODO: paste KDP ASIN here for direct /dp/ link (the old Linktree used B0HLW59F34, please confirm)
      es: { asin: "", searchQuery: "Fontanarrosa genio Federico Winer" }
    },
    "banfield-130-years": {
      en: { asin: "B0GYQ6VVTN", searchQuery: "Banfield Not a Single Boring Day in 130 Years Federico Winer" },
      // TODO: paste KDP ASIN here for direct /dp/ link (the old Linktree used B0GYNW6QB1, please confirm)
      es: { asin: "", searchQuery: "Banfield Ni un Dia Aburrido en 130 Anos Federico Winer" },
      // TODO: paste KDP ASIN here for direct /dp/ link (the old Linktree used B0GYPQ5FHV, please confirm)
      fr: { asin: "", searchQuery: "Banfield Pas un Jour d'Ennui en 130 Ans Federico Winer" }
    }
  };
  // Time zone first, then the region of the browser language. Everyone else starts on .com
  var ZONES = [
    [/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man|Dublin)$/, "co.uk"], [/^Europe\/(Berlin|Busingen|Vienna|Zurich)$/, "de"],
    [/^Europe\/(Paris|Monaco)$/, "fr"], [/^(Europe\/(Madrid|Andorra)|Africa\/Ceuta|Atlantic\/Canary)$/, "es"],
    [/^Europe\/(Rome|San_Marino|Vatican)$/, "it"], [/^Australia\//, "com.au"],
    [/^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton)$/, "ca"],
    [/^America\/(Mexico_City|Monterrey|Merida|Cancun|Chihuahua|Hermosillo|Mazatlan|Tijuana)$/, "com.mx"]
  ];
  var REGIONS = { GB: "co.uk", DE: "de", AT: "de", FR: "fr", ES: "es", IT: "it", CA: "ca", MX: "com.mx", AU: "com.au" };

  function address(edition, tld) {
    if (edition.asin) return "https://www.amazon." + tld + "/dp/" + edition.asin;
    return "https://www.amazon." + tld + "/s?i=stripbooks&k=" + encodeURIComponent(edition.searchQuery).replace(/'/g, "%27");
  }
  function guess() {
    var zone = "", region = (/-([A-Z]{2})\b/.exec(navigator.language || "") || [])[1];
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* not available */ }
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i][0].test(zone)) return ZONES[i][1];
    if (/^America\/|^US\//.test(zone)) return "com";
    return REGIONS[region] || "com";
  }

  var form = document.getElementById("amazon"), button = document.getElementById("amazon-link");
  var editions = EDITIONS[form.dataset.book], saved = null;
  function update() {
    var data = new FormData(form), tld = data.get("store"), edition = editions[data.get("edition")];
    button.href = address(edition, tld);
    button.textContent = (edition.asin ? "Buy on amazon." : "Find it on amazon.") + tld + " ›";
  }
  try { saved = localStorage.getItem("store"); } catch (e) { /* storage is off */ }
  var start = form.querySelector('[name="store"][value="' + (saved || guess()) + '"]');
  if (start) start.checked = true;
  form.addEventListener("change", function (e) {
    if (e.target.name === "store") try { localStorage.setItem("store", e.target.value); } catch (x) { /* nothing to do */ }
    update();
  });
  form.hidden = false;
  update();
})();
