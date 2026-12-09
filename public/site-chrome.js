(function () {
  "use strict";

  // --- Statystyki (Umami): kolejka, gdy skrypt Umami jeszcze sie nie zaladowal ---
  var trackQueue = [];
  function track(name, data) {
    if (window.umami && typeof window.umami.track === "function") {
      window.umami.track(name, data || {});
    } else {
      trackQueue.push([name, data || {}]);
    }
  }
  (function flushQueue(attempts) {
    if (window.umami && typeof window.umami.track === "function") {
      while (trackQueue.length) {
        var item = trackQueue.shift();
        window.umami.track(item[0], item[1]);
      }
      return;
    }
    if (attempts > 0) setTimeout(function () { flushQueue(attempts - 1); }, 500);
  })(40);

  var pagePath = window.location.pathname || "/";

  // Glebokosc przewiniecia: 50% i 90% strony, raz na wizyte strony
  var scrollMarks = { 50: false, 90: false };
  function onScrollDepth() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    var pct = (window.scrollY / max) * 100;
    [50, 90].forEach(function (mark) {
      if (!scrollMarks[mark] && pct >= mark) {
        scrollMarks[mark] = true;
        track("przewiniecie", { procent: mark, strona: pagePath });
      }
    });
  }
  window.addEventListener("scroll", onScrollDepth, { passive: true });

  // Klikniecia: przejscie do formularza i linki zewnetrzne (bez elementow z data-umami-event)
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || a.hasAttribute("data-umami-event")) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("#kontakt") !== -1) {
      var tm = href.match(/temat=([a-z]+)/);
      track("cta-kontakt", {
        strona: pagePath,
        tekst: (a.textContent || "").trim().slice(0, 40),
        temat: tm ? tm[1] : ""
      });
      return;
    }
    if (/^https?:\/\//i.test(href)) {
      try {
        var host = new URL(href).hostname.replace(/^www\./, "");
        if (host && host !== window.location.hostname.replace(/^www\./, "")) {
          track("link-zewnetrzny", { host: host, strona: pagePath });
        }
      } catch (err) {}
    }
  }, true);

  var header = document.getElementById("site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var form = document.querySelector('form.contact-form.wizard[name="kontakt"]');
  if (!form) return;

  var panels = Array.prototype.slice.call(form.querySelectorAll("[data-wizard-panel]"));
  var dots = Array.prototype.slice.call(form.querySelectorAll(".wizard-dot"));
  var stepLabel = form.querySelector(".wizard-step-label");
  var err = document.getElementById("cf-error");
  var step = 1;
  var labels = {
    1: "Krok 1 z 3 - temat",
    2: "Krok 2 z 3 - szczegoly",
    3: "Krok 3 z 3 - kontakt"
  };

  var tematInput = form.querySelector('[name="temat"]');
  var obiektInput = form.querySelector('[name="obiekt"]');
  var kiedyInput = form.querySelector('[name="kiedy"]');
  var miejscowosc = form.querySelector('[name="miejscowosc"]');
  var message = form.querySelector('[name="message"]');

  var formStarted = false;
  var stepsSeen = {};
  function setStep(n) {
    if (n !== step && n > 1 && !stepsSeen[n]) {
      stepsSeen[n] = true;
      track("formularz-krok", { krok: n, temat: (tematInput && tematInput.value) || "" });
    }
    step = n;
    panels.forEach(function (p) {
      p.classList.toggle("is-active", Number(p.getAttribute("data-wizard-panel")) === n);
    });
    dots.forEach(function (d, i) {
      var idx = i + 1;
      d.classList.toggle("is-active", idx === n);
      d.classList.toggle("is-done", idx < n);
    });
    if (stepLabel) stepLabel.textContent = labels[n] || "";
    if (err) err.textContent = "";
  }

  function selectTile(group, value, btn) {
    form.querySelectorAll('[data-tile-group="' + group + '"]').forEach(function (el) {
      el.classList.remove("is-selected");
      el.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("is-selected");
    btn.setAttribute("aria-pressed", "true");
    if (group === "temat" && tematInput) tematInput.value = value;
    if (group === "obiekt" && obiektInput) obiektInput.value = value;
    if (group === "kiedy" && kiedyInput) kiedyInput.value = value;
  }

  form.querySelectorAll("[data-tile-group]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var group = btn.getAttribute("data-tile-group");
      var value = btn.getAttribute("data-value") || "";
      selectTile(group, value, btn);
      if (!formStarted) {
        formStarted = true;
        track("formularz-start", { temat: group === "temat" ? value : (tematInput && tematInput.value) || "", strona: pagePath });
      }
      if (group === "temat") setStep(2);
    });
  });

  var next2 = form.querySelector("[data-wizard-next='2']");
  if (next2) {
    next2.addEventListener("click", function () {
      if (!obiektInput || !obiektInput.value) {
        if (err) {
          err.style.color = "#ffb4b4";
          err.textContent = "Wybierz rodzaj obiektu.";
        }
        return;
      }
      if (!kiedyInput || !kiedyInput.value) {
        if (err) {
          err.style.color = "#ffb4b4";
          err.textContent = "Wybierz termin.";
        }
        return;
      }
      setStep(3);
    });
  }

  form.querySelectorAll("[data-wizard-back]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setStep(Number(btn.getAttribute("data-wizard-back")));
    });
  });

  function preselectFromPage() {
    var params = new URLSearchParams(window.location.search);
    var aliases = {
      nadzor: "Nadzór inwestorski",
      roboty: "Roboty budowlane",
      dachy: "Dachy płaskie",
      kosztorys: "Kosztorys",
      przeglad: "Przegląd okresowy",
      odbior: "Odbiór mieszkania lub domu",
      inne: "Inne"
    };
    var raw =
      params.get("temat") ||
      (form.getAttribute("data-default-temat") || "").trim();
    if (!raw) return;
    var temat = aliases[raw] || raw;
    var btn = form.querySelector('[data-tile-group="temat"][data-value="' + temat + '"]');
    if (!btn) return;
    selectTile("temat", temat, btn);
  }

  function composeMessage() {
    var parts = [];
    if (tematInput && tematInput.value) parts.push("Temat: " + tematInput.value);
    if (miejscowosc && miejscowosc.value.trim()) parts.push("Miejscowosc: " + miejscowosc.value.trim());
    if (obiektInput && obiektInput.value) parts.push("Obiekt: " + obiektInput.value);
    if (kiedyInput && kiedyInput.value) parts.push("Kiedy: " + kiedyInput.value);
    var userMsg = (message.value || "").trim();
    var prefix = parts.join(" | ");
    if (prefix && userMsg.indexOf("Temat:") !== 0) {
      message.value = prefix + (userMsg ? "\n\n" + userMsg : "");
    }
  }

  // Success redirect handling
  var params = new URLSearchParams(window.location.search);
  if (params.get("form") === "sent" && err) {
    err.textContent = "Dziękujemy. Wiadomość została wysłana - odezwiemy się wkrótce.";
    err.style.color = "#8ee4ad";
    function clearFormSentParam() {
      history.replaceState(null, "", "/#kontakt");
    }
    function trackFormSuccess() {
      if (window.umami) {
        var details = {};
        try { details = JSON.parse(sessionStorage.getItem("atb-form") || "{}"); } catch (e2) {}
        umami.track("formularz", {
          podstrona: "/",
          temat: details.temat || "",
          obiekt: details.obiekt || "",
          kiedy: details.kiedy || "",
          wejscie: details.wejscie || ""
        });
        try { sessionStorage.removeItem("atb-form"); } catch (e3) {}
        clearFormSentParam();
        return true;
      }
      return false;
    }
    function waitForUmami(attemptsLeft) {
      if (trackFormSuccess()) return;
      if (attemptsLeft <= 0) {
        clearFormSentParam();
        return;
      }
      setTimeout(function () {
        waitForUmami(attemptsLeft - 1);
      }, 300);
    }
    function startFormTrack() {
      waitForUmami(10);
    }
    if (document.readyState === "complete") startFormTrack();
    else window.addEventListener("load", startFormTrack);
  }

  form.addEventListener("submit", function (e) {
    var name = (document.getElementById("cf-name").value || "").trim();
    var phone = (document.getElementById("cf-phone").value || "").trim();
    var email = (document.getElementById("cf-email").value || "").trim();
    var bot = (form.querySelector('[name="bot-field"]').value || "").trim();
    if (err) err.style.color = "#ffb4b4";
    if (bot) {
      e.preventDefault();
      return;
    }
    if (!tematInput || !tematInput.value) {
      e.preventDefault();
      setStep(1);
      if (err) err.textContent = "Wybierz temat zapytania.";
      track("formularz-blad", { pole: "temat" });
      return;
    }
    if (!obiektInput || !obiektInput.value || !kiedyInput || !kiedyInput.value) {
      e.preventDefault();
      setStep(2);
      if (err) err.textContent = "Uzupełnij szczegóły zapytania.";
      track("formularz-blad", { pole: "szczegoly" });
      return;
    }
    if (!name) {
      e.preventDefault();
      if (err) err.textContent = "Podaj imię.";
      return;
    }
    if (!(message.value || "").trim()) {
      e.preventDefault();
      if (err) err.textContent = "Dopisz treść wiadomości.";
      return;
    }
    if (!phone && !email) {
      e.preventDefault();
      if (err) err.textContent = "Podaj telefon lub e-mail.";
      track("formularz-blad", { pole: "kontakt" });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.preventDefault();
      if (err) err.textContent = "Podaj poprawny adres e-mail.";
      return;
    }
    composeMessage();
    try {
      sessionStorage.setItem("atb-form", JSON.stringify({
        temat: (tematInput && tematInput.value) || "",
        obiekt: (obiektInput && obiektInput.value) || "",
        kiedy: (kiedyInput && kiedyInput.value) || "",
        wejscie: document.referrer ? new URL(document.referrer).pathname : ""
      }));
    } catch (e4) {}
    track("formularz-wyslij", { temat: (tematInput && tematInput.value) || "" });
    if (err) err.textContent = "";
    var submitBtn = document.getElementById("cf-submit");
    if (submitBtn) submitBtn.disabled = true;
  });

  preselectFromPage();
  setStep(1);
})();
