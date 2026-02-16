(() => {
  // Panel: custom login overlay (bez przeglądarkowego prompta)
  const PASS = "TL-ADMIN-2026";

  const gate = document.getElementById("adminGate");
  const app = document.getElementById("adminApp");
  const form = document.getElementById("gateForm");
  const passEl = document.getElementById("gatePass");
  const errEl = document.getElementById("gateErr");

  const unlock = () => {
    gate?.remove();
    if (app) app.hidden = false;
    init();
  };

  const lock = (msg="Brak dostępu.") => {
    if (errEl) errEl.textContent = msg;
    if (app) app.hidden = true;
  };

  // allow bypass=1 (np. do testów)
  const q = new URLSearchParams(location.search);
  if (q.get("bypass") === "1") unlock();

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = (passEl?.value || "").trim();
    if (p !== PASS) return lock("Nieprawidłowe hasło.");
    unlock();
  });

  // --- PROMO editor (localStorage) ---
  const PROMO_KEY = "tropical_promo_local";

  const promoStatus = (msg) => {
    const el = document.getElementById("promoStatus");
    if (el) el.textContent = msg || "";
  };

  const promoEls = () => ({
    enabled: document.getElementById("promoEnabled"),
    k: document.getElementById("promoK"),
    t: document.getElementById("promoT"),
    p: document.getElementById("promoP"),
    bt: document.getElementById("promoBtnText"),
    bh: document.getElementById("promoBtnHref"),
    nt: document.getElementById("promoNewTab"),
    form: document.getElementById("promoForm"),
    reload: document.getElementById("promoReload"),
  });

  const loadPromoLocal = () => {
    try { return JSON.parse(localStorage.getItem(PROMO_KEY) || "null"); }
    catch { return null; }
  };

  const savePromoLocal = (payload) => {
    localStorage.setItem(PROMO_KEY, JSON.stringify(payload));
  };

  const fillPromoForm = (data) => {
    const e = promoEls();
    if (!e.form) return;
    e.enabled.checked = !!data.enabled;
    e.k.value = data.kicker || "Promocja";
    e.t.value = data.title || "";
    e.p.value = data.text || "";
    e.bt.value = data.buttonText || "Sprawdź";
    e.bh.value = data.buttonHref || "#kontakt";
    e.nt.checked = !!data.buttonNewTab;
  };

  const initPromo = () => {
    const e = promoEls();
    if (!e.form) return;

    const load = () => {
      promoStatus("Wczytywanie (localStorage)…");
      const d = loadPromoLocal() || {
        enabled: false,
        kicker: "Promocja",
        title: "",
        text: "",
        buttonText: "Sprawdź",
        buttonHref: "#kontakt",
        buttonNewTab: false
      };
      fillPromoForm(d);
      promoStatus("OK. (localStorage — działa tylko na tym urządzeniu)");
    };

    e.form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const payload = {
        enabled: e.enabled.checked,
        kicker: (e.k.value || "Promocja").trim(),
        title: (e.t.value || "").trim(),
        text: (e.p.value || "").trim(),
        buttonText: (e.bt.value || "Sprawdź").trim(),
        buttonHref: (e.bh.value || "#kontakt").trim(),
        buttonNewTab: e.nt.checked
      };
      savePromoLocal(payload);
      promoStatus("Zapisano ✅ (localStorage — tylko to urządzenie)");
    });

    e.reload.addEventListener("click", load);
    load();
  };

  const init = () => {
    // Statystyki globalne wymagają backendu – zostawiamy UI, ale bez fetch.
    document.getElementById("kpiViews").textContent = "—";
    document.getElementById("kpiCalls").textContent = "—";
    document.getElementById("kpiDir").textContent = "—";
    const tbody = document.getElementById("dailyRows");
    if (tbody) tbody.innerHTML = "";

    const note = document.querySelector(".adminWrap .card .note");
    initPromo();
  };
})();