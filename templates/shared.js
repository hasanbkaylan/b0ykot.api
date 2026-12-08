window.B0YKOT = (() => {
  const REPO_OWNER = "hasanbkaylan";
  const REPO_NAME = "b0ykot.api";
  const SITE_URL = "https://hasanbkaylan.github.io/b0ykot.api";
  const TOKEN_KEY = "b0ykot_gh_token";
  const CART_KEY = "b0ykot_edit_cart";
  const CACHE_HASH_KEY = "b0ykot_cache_hash";
  const CACHE_LOOKUP_KEY = "b0ykot_cache_lookup";

  const CATEGORIES = [
    "Gıda & Atıştırmalık",
    "İçecek",
    "Süt & Kahvaltılık",
    "Et & Şarküteri & Deniz",
    "Temizlik & Deterjan",
    "Kişisel Bakım & Kozmetik",
    "Restoran & Kafe",
    "Market & Perakende",
    "Giyim & Ayakkabı & Spor",
    "Otomotiv & Lastik",
    "Teknoloji & Dijital & Medya",
    "Evcil Hayvan",
    "Sağlık & Takviye",
    "Diğer"
  ];

  const trMap = {
    "ç": "c", "Ç": "c", "ğ": "g", "Ğ": "g", "ı": "i", "İ": "i",
    "I": "i", "ö": "o", "Ö": "o", "ş": "s", "Ş": "s", "ü": "u", "Ü": "u", "é": "e", "É": "e"
  };

  const normalize = (text) =>
    String(text || "")
      .replace(/[çÇğĞıİIöÖşŞüÜéÉ]/g, (ch) => trMap[ch] || ch)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const deterministicCompare = (a, b) => {
    const aNorm = normalize(a);
    const bNorm = normalize(b);
    if (aNorm !== bNorm) return aNorm < bNorm ? -1 : 1;
    const aLow = a.toLowerCase();
    const bLow = b.toLowerCase();
    return aLow < bLow ? -1 : aLow > bLow ? 1 : 0;
  };

  let lookupMap = {};
  let lookupEntries = [];
  let metaInfo = null;
  let isLookupLoaded = false;
  const readyCallbacks = [];

  function findBrand(text) {
    const fullKey = normalize(text);
    if (fullKey && lookupMap[fullKey]) return lookupMap[fullKey];
    const words = String(text || "").trim().split(/[\s\-/,().]+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      for (let len = words.length - i; len >= 1; len--) {
        const phraseKey = normalize(words.slice(i, i + len).join(" "));
        if (phraseKey && lookupMap[phraseKey]) return lookupMap[phraseKey];
      }
    }
    return null;
  }

  function applyData(data, meta) {
    lookupMap = data || {};
    lookupEntries = Object.entries(lookupMap);
    metaInfo = meta;
    isLookupLoaded = true;
    readyCallbacks.forEach((cb) => cb({ lookupMap, lookupEntries, metaInfo }));
  }

  async function loadData() {
    try {
      const metaRes = await fetch(`./v1/meta.json?t=${Date.now()}`, { cache: "no-store" });
      if (!metaRes.ok) throw new Error("meta error");
      const meta = await metaRes.json();

      let cachedHash = null;
      let cachedRaw = null;
      try {
        cachedHash = localStorage.getItem(CACHE_HASH_KEY);
        cachedRaw = localStorage.getItem(CACHE_LOOKUP_KEY);
      } catch {}

      if (cachedHash && cachedHash === meta.hash && cachedRaw) {
        try {
          applyData(JSON.parse(cachedRaw), meta);
          return;
        } catch {}
      }

      const lookupRes = await fetch(`./v1/lookup.json?v=${encodeURIComponent(meta.hash)}`);
      const lookupData = await lookupRes.json();
      applyData(lookupData, meta);
      try {
        localStorage.setItem(CACHE_HASH_KEY, meta.hash);
        localStorage.setItem(CACHE_LOOKUP_KEY, JSON.stringify(lookupData));
      } catch {}
    } catch {
      try {
        const [allRes, lkRes] = await Promise.all([
          fetch(`./v1/all.json?t=${Date.now()}`, { cache: "no-store" }),
          fetch(`./v1/lookup.json?t=${Date.now()}`, { cache: "no-store" })
        ]);
        const all = allRes.ok ? await allRes.json() : null;
        const lk = await lkRes.json();
        applyData(lk, all);
      } catch {}
    }
  }

  function getCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      alert("Tarayıcı hafızası dolu, lütfen önce sepeti gönderin.");
    }
    syncCartBadges();
  }

  function syncCartBadges() {
    const count = getCart().length;
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = count;
      el.style.display = count > 0 ? "grid" : "none";
    });
    const floating = document.getElementById("floating-cart-btn");
    if (floating) {
      floating.style.display = count > 0 ? "inline-flex" : "none";
      const lbl = floating.querySelector("[data-floating-label]");
      if (lbl) lbl.textContent = `Sepet (${count} değişiklik)`;
    }
  }

  function upsertCartItem(item) {
    const cart = getCart();
    const key = normalize(item.originalKey || item.name);
    const idx = cart.findIndex((x) => normalize(x.originalKey || x.name) === key);
    if (idx >= 0) cart[idx] = item;
    else cart.push(item);
    saveCart(cart);
  }

  function removeCartItem(index) {
    const cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("open");
    if (!document.querySelector(".modal-backdrop.open")) {
      document.body.style.overflow = "";
    }
    if (id === "cart-modal") {
      const drawer = document.getElementById("token-drawer");
      if (drawer) drawer.classList.remove("open");
    }
  }

  function createLogoBox(item, className = "brand-logo-box") {
    const box = document.createElement("div");
    box.className = className;
    if (item.logo) {
      const img = document.createElement("img");
      img.src = item.logo;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => {
        box.replaceChildren(document.createTextNode((item.name || "?").slice(0, 2).toUpperCase()));
      };
      box.appendChild(img);
    } else {
      box.textContent = (item.name || "?").slice(0, 2).toUpperCase();
    }
    return box;
  }

  function getItemSources(item) {
    const list = [];
    if (Array.isArray(item.sources)) {
      item.sources.forEach((s) => {
        const v = String(s || "").trim();
        if (v && !list.includes(v)) list.push(v);
      });
    }
    if (item.source) {
      const v = String(item.source).trim();
      if (v && !list.includes(v)) list.unshift(v);
    }
    return list;
  }

  function shortUrlLabel(urlStr) {
    try {
      const u = new URL(urlStr);
      return u.hostname.replace(/^www\./, "");
    } catch {
      return urlStr;
    }
  }

  function injectSharedModals() {
    if (document.getElementById("editor-modal")) return;

    const modalsHTML = `
      <!-- Marka Detay Modalı -->
      <div id="detail-modal" class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-sheet compact">
          <div class="modal-header">
            <h2 class="modal-title">Marka Detayı</h2>
            <button class="close-btn" type="button" data-close="detail-modal">✕</button>
          </div>
          <div id="detail-body" class="modal-body"></div>
        </div>
      </div>

      <!-- Marka Ekle / Düzenle Modalı -->
      <div id="editor-modal" class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-sheet compact">
          <div class="modal-header">
            <h2 id="editor-title" class="modal-title">Marka Ekle</h2>
            <button class="close-btn" type="button" data-close="editor-modal">✕</button>
          </div>
          <div class="modal-body">
            <div>
              <label class="field-label" for="ed-name">Marka Adı *</label>
              <input id="ed-name" class="md-input" type="text" placeholder="Örn. Nestlé, Çaykur..." />
            </div>

            <div>
              <span class="field-label">Durum *</span>
              <div class="seg-group">
                <button id="ed-seg-boykot" class="seg-btn active-boykot" type="button">Boykot</button>
                <button id="ed-seg-degil" class="seg-btn" type="button">Boykot Değil</button>
              </div>
            </div>

            <div class="two-col">
              <div>
                <label class="field-label" for="ed-cat">Tür / Kategori</label>
                <select id="ed-cat" class="md-select"></select>
              </div>
              <div>
                <label class="field-label" for="ed-parent">Çatı / Üst Marka (varsa)</label>
                <div class="input-with-btn">
                  <input id="ed-parent" class="md-input" type="text" placeholder="Örn. Unilever, Ülker" list="parent-datalist" />
                  <button id="ed-pick-parent" class="pick-plus-btn" type="button" title="Mevcut markalardan seç">+</button>
                </div>
                <datalist id="parent-datalist"></datalist>
              </div>
            </div>

            <div>
              <label class="field-label" for="ed-subs">Alt Markalar (varsa, virgülle ayırın)</label>
              <div class="input-with-btn">
                <input id="ed-subs" class="md-input" type="text" placeholder="Örn. Algida, Magnum, Cornetto" />
                <button id="ed-pick-subs" class="pick-plus-btn" type="button" title="Mevcut markalardan çoklu seç">+</button>
              </div>
            </div>

            <div id="ed-parent-reason-note" class="parent-inherit-note"></div>

            <div id="ed-reason-wrap">
              <label class="field-label" for="ed-reason">Nedeni / Gerekçe</label>
              <textarea id="ed-reason" class="md-textarea" placeholder="Neden boykot veya boykot değil? Satır boşlukları korunur..."></textarea>
            </div>

            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                <label id="ed-source-label" class="field-label" style="margin-bottom:0;">Kaynak Linkleri (URL)</label>
                <button id="ed-add-source" class="small-tonal-btn" type="button" style="padding:4px 10px; font-size:0.74rem;">+ Kaynak Ekle</button>
              </div>
              <div id="ed-sources-list" class="sources-list"></div>
            </div>

            <div>
              <label class="field-label" for="ed-logo">Logo URL (İsteğe Bağlı)</label>
              <div class="logo-tools">
                <div id="ed-logo-preview" class="logo-preview">?</div>
                <div style="flex: 1; min-width: 180px;">
                  <input id="ed-logo" class="md-input" type="url" placeholder="https://... (logo görsel linki)" />
                </div>
              </div>
              <div class="logo-tools" style="margin-top: 8px;">
                <button id="ed-find-logo" class="small-tonal-btn" type="button">Web Sitesinden Logo Bul</button>
                <a class="small-tonal-btn" href="https://postimages.org/" target="_blank" rel="noopener">Resim Yükle ↗</a>
                <label id="ed-upload-label" class="small-tonal-btn" style="display: none; cursor: pointer;">
                  Cihazdan Yükle (GitHub)
                  <input id="ed-logo-file" type="file" accept="image/*" style="display: none;" />
                </label>
              </div>
            </div>

            <div id="ed-msg" class="pr-status-card"></div>

            <button id="ed-save-cart" class="primary-cta" type="button">Sepete Ekle / Kaydet</button>
          </div>
        </div>
      </div>

      <!-- Marka Seçici Modalı (Üst / Alt Marka İçin) -->
      <div id="brand-picker-modal" class="modal-backdrop" role="dialog" aria-modal="true" style="z-index: 110;">
        <div class="modal-sheet compact">
          <div class="modal-header">
            <h2 id="picker-title" class="modal-title">Marka Seç</h2>
            <button class="close-btn" type="button" data-close="brand-picker-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="search-shell">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
              </svg>
              <input id="picker-search" type="text" placeholder="Listeden marka ara..." autocomplete="off" />
            </div>
            <div id="picker-list" class="picker-list"></div>
            <button id="picker-done" class="primary-cta" type="button" style="display:none;">Seçilenleri Ekle</button>
          </div>
        </div>
      </div>

      <!-- Değişiklik Sepeti & PR Gönderim Modalı -->
      <div id="cart-modal" class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-sheet compact">
          <div class="modal-header">
            <h2 class="modal-title">Değişiklik Sepeti</h2>
            <div class="modal-header-actions">
              <button id="dev-hold-btn" class="hold-icon-btn" type="button" title="Geliştirici Modu (3 sn basılı tut)">
                <span class="hold-fill" aria-hidden="true"></span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/>
                  <path d="m21 2-9.6 9.6"/>
                  <circle cx="7.5" cy="15.5" r="5.5"/>
                </svg>
              </button>
              <button class="close-btn" type="button" data-close="cart-modal">✕</button>
            </div>
          </div>
          <div class="modal-body">
            <div id="token-drawer" class="token-drawer">
              <div class="token-drawer-head">
                <span>Geliştirici Modu (Direkt PR & Logo Yükleme)</span>
                <button id="token-hide-btn" class="token-hide-btn" type="button">Gizle</button>
              </div>
              <p style="font-size: 0.78rem; color: var(--md-on-surface-variant);">
                Bu repoya yetkili Fine-grained Token girin (yalnızca bu cihazda saklanır).
              </p>
              <div class="token-row">
                <input id="gh-token-input" class="md-input mono" type="password" placeholder="github_pat_..." autocomplete="off" />
                <button id="gh-token-save" class="token-save-btn" type="button">Kaydet</button>
              </div>
              <div id="token-status"></div>
            </div>

            <div id="cart-items-list" style="display: flex; flex-direction: column; gap: 8px;"></div>

            <div>
              <label class="field-label" for="cart-note">Genel PR Notu (İsteğe Bağlı)</label>
              <input id="cart-note" class="md-input" type="text" placeholder="Örn. 5 yeni marka ve kaynak bilgisi eklendi" />
            </div>

            <div id="cart-pr-status" class="pr-status-card"></div>

            <button id="cart-submit-btn" class="primary-cta" type="button" disabled>GitHub'dan Toplu Öneri (PR) Gönder</button>
            <button id="cart-fallback-btn" class="secondary-cta" type="button" style="display: none;">GitHub Formu ile Aç</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalsHTML);

    const catSelect = document.getElementById("ed-cat");
    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = "Tür Seçin (İsteğe bağlı)";
    catSelect.appendChild(emptyOpt);
    CATEGORIES.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      catSelect.appendChild(opt);
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop").forEach((b) => {
      b.addEventListener("click", (e) => {
        if (e.target === b) closeModal(b.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop.open").forEach((m) => closeModal(m.id));
      }
    });

    let edStatus = "boykot";
    let edOriginalKey = "";
    let edLogoUpload = null;

    const edName = document.getElementById("ed-name");
    const edSegBoykot = document.getElementById("ed-seg-boykot");
    const edSegDegil = document.getElementById("ed-seg-degil");
    const edCat = document.getElementById("ed-cat");
    const edParent = document.getElementById("ed-parent");
    const edSubs = document.getElementById("ed-subs");
    const edReasonWrap = document.getElementById("ed-reason-wrap");
    const edParentReasonNote = document.getElementById("ed-parent-reason-note");
    const edSourceLabel = document.getElementById("ed-source-label");
    const edReason = document.getElementById("ed-reason");
    const edSourcesList = document.getElementById("ed-sources-list");
    const edLogo = document.getElementById("ed-logo");
    const edLogoPreview = document.getElementById("ed-logo-preview");
    const edLogoFile = document.getElementById("ed-logo-file");
    const edMsg = document.getElementById("ed-msg");

    function toggleParentReasonUI() {
      const p = edParent.value.trim();
      if (p) {
        edReasonWrap.style.display = "none";
        edParentReasonNote.style.display = "block";
        edParentReasonNote.textContent = `Bu marka "${p}" alt markası olduğu için gerekçesi otomatik olarak üst markasına bağlanacaktır.`;
        edSourceLabel.textContent = "Kaynak Linkleri (İsteğe Bağlı)";
      } else {
        edReasonWrap.style.display = "block";
        edParentReasonNote.style.display = "none";
        edSourceLabel.textContent = "Kaynak Linkleri (URL)";
      }
    }

    edParent.addEventListener("input", toggleParentReasonUI);

    function addSourceRow(val = "") {
      const row = document.createElement("div");
      row.className = "source-input-row";
      const inp = document.createElement("input");
      inp.className = "md-input";
      inp.type = "url";
      inp.placeholder = "https://...";
      inp.value = val;
      const del = document.createElement("button");
      del.className = "source-del-btn";
      del.type = "button";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        if (edSourcesList.children.length > 1) row.remove();
        else inp.value = "";
      });
      row.append(inp, del);
      edSourcesList.appendChild(row);
    }

    document.getElementById("ed-add-source").addEventListener("click", () => addSourceRow(""));

    function setEdStatus(st) {
      edStatus = st;
      edSegBoykot.className = st === "boykot" ? "seg-btn active-boykot" : "seg-btn";
      edSegDegil.className = st === "boykot_degil" ? "seg-btn active-degil" : "seg-btn";
    }

    edSegBoykot.addEventListener("click", () => setEdStatus("boykot"));
    edSegDegil.addEventListener("click", () => setEdStatus("boykot_degil"));

    function refreshLogoPreview() {
      const url = edLogoUpload ? edLogoUpload.preview : edLogo.value.trim();
      edLogoPreview.replaceChildren();
      if (url) {
        const img = document.createElement("img");
        img.src = url;
        img.alt = "";
        img.onerror = () => {
          edLogoPreview.replaceChildren(document.createTextNode((edName.value.trim() || "?").slice(0, 2).toUpperCase()));
        };
        edLogoPreview.appendChild(img);
      } else {
        edLogoPreview.textContent = (edName.value.trim() || "?").slice(0, 2).toUpperCase();
      }
    }

    edLogo.addEventListener("input", () => {
      edLogoUpload = null;
      refreshLogoPreview();
    });
    edName.addEventListener("input", refreshLogoPreview);

    document.getElementById("ed-find-logo").addEventListener("click", () => {
      const domainRaw = window.prompt("Markanın web sitesini yazın (örn. ulker.com.tr veya nestle.com):");
      if (!domainRaw) return;
      const domain = domainRaw.trim().replace(/^https?:\/\//, "").split("/")[0];
      if (!domain) return;
      edLogoUpload = null;
      edLogo.value = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
      refreshLogoPreview();
    });

    edLogoFile.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 256;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/png");
          const key = normalize(edName.value.trim() || "marka") || `logo-${Date.now()}`;
          edLogoUpload = {
            path: `assets/logos/${key}.png`,
            base64: dataUrl.split(",")[1],
            preview: dataUrl
          };
          edLogo.value = `${SITE_URL}/assets/logos/${key}.png`;
          refreshLogoPreview();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    // Marka Seçici Modalı (+ butonu için)
    let pickerMode = "multi";
    let pickerSelected = new Set();
    const pickerSearch = document.getElementById("picker-search");
    const pickerList = document.getElementById("picker-list");
    const pickerDone = document.getElementById("picker-done");

    function renderPickerList() {
      const q = normalize(pickerSearch.value);
      const currentSelfKey = normalize(edName.value);
      const entries = lookupEntries
        .filter(([k, v]) => k !== currentSelfKey && (!q || k.includes(q)))
        .sort(([, a], [, b]) => a.name.localeCompare(b.name, "tr"))
        .slice(0, 80);

      pickerList.replaceChildren();
      if (entries.length === 0) {
        const em = document.createElement("div");
        em.className = "empty-card";
        em.textContent = "Eşleşen marka bulunamadı.";
        pickerList.appendChild(em);
        return;
      }

      entries.forEach(([, item]) => {
        const row = document.createElement("button");
        row.type = "button";
        const isSel = pickerSelected.has(item.name);
        row.className = `picker-row ${isSel ? "selected" : ""}`;

        const left = document.createElement("span");
        left.style.fontWeight = "650";
        left.textContent = item.name;

        const right = document.createElement("span");
        right.className = `status-pill ${item.status === "boykot" ? "chip-boykot" : "chip-degil"}`;
        right.textContent = isSel ? "Seçildi ✓" : (item.status === "boykot" ? "Boykot" : "Boykot Değil");

        row.append(left, right);
        row.addEventListener("click", () => {
          if (pickerMode === "single") {
            edParent.value = item.name;
            toggleParentReasonUI();
            closeModal("brand-picker-modal");
          } else {
            if (pickerSelected.has(item.name)) pickerSelected.delete(item.name);
            else pickerSelected.add(item.name);
            renderPickerList();
          }
        });
        pickerList.appendChild(row);
      });
    }

    pickerSearch.addEventListener("input", renderPickerList);
    pickerDone.addEventListener("click", () => {
      edSubs.value = Array.from(pickerSelected).join(", ");
      closeModal("brand-picker-modal");
    });

    document.getElementById("ed-pick-parent").addEventListener("click", () => {
      pickerMode = "single";
      pickerSelected = new Set(edParent.value.trim() ? [edParent.value.trim()] : []);
      document.getElementById("picker-title").textContent = "Çatı / Üst Marka Seç";
      pickerDone.style.display = "none";
      pickerSearch.value = "";
      renderPickerList();
      openModal("brand-picker-modal");
      pickerSearch.focus();
    });

    document.getElementById("ed-pick-subs").addEventListener("click", () => {
      pickerMode = "multi";
      pickerSelected = new Set(edSubs.value.split(",").map((s) => s.trim()).filter(Boolean));
      document.getElementById("picker-title").textContent = "Alt Markaları Seç";
      pickerDone.style.display = "inline-flex";
      pickerSearch.value = "";
      renderPickerList();
      openModal("brand-picker-modal");
      pickerSearch.focus();
    });

    document.getElementById("ed-save-cart").addEventListener("click", () => {
      const name = edName.value.trim();
      edMsg.style.display = "none";

      if (!name) {
        edMsg.className = "pr-status-card chip-boykot";
        edMsg.style.display = "block";
        edMsg.textContent = "Lütfen marka adını yazın.";
        return;
      }

      const sources = [];
      for (const inp of edSourcesList.querySelectorAll("input")) {
        const val = inp.value.trim();
        if (!val) continue;
        if (!/^https?:\/\//i.test(val)) {
          edMsg.className = "pr-status-card chip-boykot";
          edMsg.style.display = "block";
          edMsg.textContent = `Geçersiz kaynak linki (${val}). http:// veya https:// ile başlamalıdır.`;
          return;
        }
        if (!sources.includes(val)) sources.push(val);
      }

      const parent = edParent.value.trim();
      const subs = edSubs.value.split(",").map((s) => s.trim()).filter(Boolean);
      const finalKey = normalize(name);

      if (edLogoUpload) {
        edLogoUpload.path = `assets/logos/${finalKey}.png`;
        edLogo.value = `${SITE_URL}/assets/logos/${finalKey}.png`;
      }

      upsertCartItem({
        originalKey: edOriginalKey || finalKey,
        name,
        status: edStatus,
        category: edCat.value,
        parent,
        sub_brands: subs,
        reason: parent ? "" : edReason.value.trim(),
        source: sources[0] || "",
        sources,
        logo: edLogo.value.trim(),
        logoUpload: edLogoUpload
      });

      closeModal("editor-modal");
      document.dispatchEvent(new CustomEvent("b0ykot:cart-updated"));
    });

    window.B0YKOT_OPEN_EDITOR = (existingItem = null) => {
      edMsg.style.display = "none";
      edLogoFile.value = "";
      edLogoUpload = null;
      edSourcesList.replaceChildren();

      const dl = document.getElementById("parent-datalist");
      if (dl && dl.children.length === 0) {
        ["Unilever", "Nestlé S.A.", "PepsiCo", "The Coca-Cola Company", "Mondelēz International", "Yıldız Holding / pladis", "Mars", "Ferrero", "Procter & Gamble", "Eti Gıda", "Konya Şeker / Torku", "Sütaş", "BİM"].forEach((p) => {
          const o = document.createElement("option");
          o.value = p;
          dl.appendChild(o);
        });
      }

      if (existingItem) {
        document.getElementById("editor-title").textContent = `Düzenle: ${existingItem.name}`;
        edOriginalKey = normalize(existingItem.originalKey || existingItem.name);
        edName.value = existingItem.name || "";
        setEdStatus(existingItem.status || "boykot");
        edCat.value = existingItem.category || "";
        edParent.value = existingItem.parent || "";
        edSubs.value = Array.isArray(existingItem.sub_brands) ? existingItem.sub_brands.join(", ") : "";
        edReason.value = existingItem.reason || "";
        const srcs = getItemSources(existingItem);
        if (srcs.length > 0) srcs.forEach((s) => addSourceRow(s));
        else addSourceRow("");
        edLogo.value = existingItem.logo || "";
        edLogoUpload = existingItem.logoUpload || null;
      } else {
        document.getElementById("editor-title").textContent = "Yeni Marka Ekle";
        edOriginalKey = "";
        edName.value = "";
        setEdStatus("boykot");
        edCat.value = "";
        edParent.value = "";
        edSubs.value = "";
        edReason.value = "";
        addSourceRow("");
        edLogo.value = "";
      }
      toggleParentReasonUI();
      refreshLogoPreview();
      openModal("editor-modal");
    };

    window.B0YKOT_OPEN_DETAIL = (item) => {
      const body = document.getElementById("detail-body");
      body.replaceChildren();

      const hero = document.createElement("div");
      hero.className = "detail-hero";
      hero.appendChild(createLogoBox(item, "detail-logo"));

      const titleWrap = document.createElement("div");
      const h = document.createElement("div");
      h.style.fontSize = "1.25rem";
      h.style.fontWeight = "760";
      h.textContent = item.name;
      const pill = document.createElement("span");
      pill.className = `status-pill ${item.status === "boykot" ? "chip-boykot" : "chip-degil"}`;
      pill.style.display = "inline-block";
      pill.style.marginTop = "4px";
      pill.textContent = item.status === "boykot" ? "Boykot" : "Boykot Değil";
      titleWrap.append(h, pill);
      hero.appendChild(titleWrap);
      body.appendChild(hero);

      if (item.category) {
        const card = document.createElement("div");
        card.className = "detail-card";
        const lbl = document.createElement("div");
        lbl.className = "detail-label";
        lbl.textContent = "Tür / Kategori";
        const val = document.createElement("div");
        val.style.fontSize = "0.92rem";
        val.style.fontWeight = "650";
        val.textContent = item.category;
        card.append(lbl, val);
        body.appendChild(card);
      }

      if (item.parent) {
        const card = document.createElement("div");
        card.className = "detail-card";
        const lbl = document.createElement("div");
        lbl.className = "detail-label";
        lbl.textContent = "Çatı / Üst Marka";
        card.appendChild(lbl);

        const parentEntry = lookupMap[normalize(item.parent)];
        const row = document.createElement("div");
        row.className = "clickable-chip-list";
        if (parentEntry) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `brand-link-chip ${parentEntry.status === "boykot" ? "chip-boykot" : "chip-degil"}`;
          btn.textContent = `${parentEntry.name} ↗`;
          btn.addEventListener("click", () => window.B0YKOT_OPEN_DETAIL(parentEntry));
          row.appendChild(btn);
        } else {
          const span = document.createElement("span");
          span.className = "brand-link-chip static";
          span.textContent = item.parent;
          row.appendChild(span);
        }

        const note = document.createElement("div");
        note.style.fontSize = "0.86rem";
        note.style.color = "var(--md-on-surface-variant)";
        note.textContent = `Bu marka "${item.parent}" alt markası olduğu için üst markanın durumunu miras almaktadır.`;
        card.append(row, note);
        body.appendChild(card);
      } else {
        const card = document.createElement("div");
        card.className = "detail-card";
        const lbl = document.createElement("div");
        lbl.className = "detail-label";
        lbl.textContent = "Nedeni / Açıklama";
        card.appendChild(lbl);

        const reasonStr = (item.reason || "").trim();
        const reasonEl = document.createElement("div");
        reasonEl.className = "reason-text";
        reasonEl.textContent = reasonStr || "Henüz gerekçe eklenmemiş.";
        card.appendChild(reasonEl);

        const lineCount = (reasonStr.match(/\n/g) || []).length + 1;
        if (reasonStr.length > 180 || lineCount > 4) {
          reasonEl.classList.add("clamped");
          const toggleBtn = document.createElement("button");
          toggleBtn.className = "more-btn";
          toggleBtn.type = "button";
          toggleBtn.textContent = "Devamını göster";
          toggleBtn.addEventListener("click", () => {
            const isClamped = reasonEl.classList.toggle("clamped");
            toggleBtn.textContent = isClamped ? "Devamını göster" : "Daha az göster";
          });
          card.appendChild(toggleBtn);
        }
        body.appendChild(card);
      }

      if (item.sub_brands && item.sub_brands.length > 0) {
        const card = document.createElement("div");
        card.className = "detail-card";
        const lbl = document.createElement("div");
        lbl.className = "detail-label";
        lbl.textContent = "Alt Markalar";
        const list = document.createElement("div");
        list.className = "clickable-chip-list";
        item.sub_brands.forEach((subName) => {
          const found = lookupMap[normalize(subName)];
          if (found) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `brand-link-chip ${found.status === "boykot" ? "chip-boykot" : "chip-degil"}`;
            btn.textContent = `${found.name} ↗`;
            btn.addEventListener("click", () => window.B0YKOT_OPEN_DETAIL(found));
            list.appendChild(btn);
          } else {
            const span = document.createElement("span");
            span.className = "brand-link-chip static";
            span.textContent = subName;
            list.appendChild(span);
          }
        });
        card.append(lbl, list);
        body.appendChild(card);
      }

      // Alt markalarda kaynak yoksa bu bölüm gizlenir; yalnızca kaynak varsa veya üst marka değilse gösterilir
      const sources = getItemSources(item);
      if (!item.parent || sources.length > 0) {
        const srcCard = document.createElement("div");
        srcCard.className = "detail-card";
        const srcLbl = document.createElement("div");
        srcLbl.className = "detail-label";
        srcLbl.textContent = sources.length > 1 ? `Kaynaklar (${sources.length})` : "Kaynak";
        srcCard.appendChild(srcLbl);
        if (sources.length > 0) {
          const row = document.createElement("div");
          row.className = "source-pills-row";
          sources.forEach((url, idx) => {
            if (!/^https?:\/\//i.test(url)) return;
            const a = document.createElement("a");
            a.className = "source-pill-link";
            a.href = url;
            a.target = "_blank";
            a.rel = "noopener";
            a.textContent = `${sources.length > 1 ? `${idx + 1}. ` : ""}${shortUrlLabel(url)} ↗`;
            row.appendChild(a);
          });
          srcCard.appendChild(row);
        } else {
          const empty = document.createElement("div");
          empty.style.fontSize = "0.88rem";
          empty.style.color = "var(--md-on-surface-variant)";
          empty.textContent = "Henüz kaynak eklenmemiş.";
          srcCard.appendChild(empty);
        }
        body.appendChild(srcCard);
      }

      const editBtn = document.createElement("button");
      editBtn.className = "primary-cta";
      editBtn.type = "button";
      editBtn.textContent = "Bilgileri Düzenle (Sepete Ekle)";
      editBtn.addEventListener("click", () => {
        closeModal("detail-modal");
        window.B0YKOT_OPEN_EDITOR(item);
      });
      body.appendChild(editBtn);

      openModal("detail-modal");
    };

    const devHoldBtn = document.getElementById("dev-hold-btn");
    const tokenDrawer = document.getElementById("token-drawer");
    const tokenInput = document.getElementById("gh-token-input");
    const tokenSaveBtn = document.getElementById("gh-token-save");
    const tokenStatusEl = document.getElementById("token-status");
    const cartSubmitBtn = document.getElementById("cart-submit-btn");
    const cartFallbackBtn = document.getElementById("cart-fallback-btn");
    const cartPrStatus = document.getElementById("cart-pr-status");
    const uploadLabel = document.getElementById("ed-upload-label");

    let holdTimer = null;
    function startHold(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      clearTimeout(holdTimer);
      devHoldBtn.classList.add("holding");
      holdTimer = setTimeout(() => {
        devHoldBtn.classList.remove("holding");
        navigator.vibrate?.(40);
        tokenDrawer.classList.toggle("open");
        if (tokenDrawer.classList.contains("open")) tokenInput.focus();
      }, 3000);
    }
    function cancelHold() {
      clearTimeout(holdTimer);
      holdTimer = null;
      devHoldBtn.classList.remove("holding");
    }

    devHoldBtn.addEventListener("pointerdown", startHold);
    devHoldBtn.addEventListener("pointerup", cancelHold);
    devHoldBtn.addEventListener("pointercancel", cancelHold);
    devHoldBtn.addEventListener("pointerleave", cancelHold);
    devHoldBtn.addEventListener("contextmenu", (e) => e.preventDefault());
    document.getElementById("token-hide-btn").addEventListener("click", () => tokenDrawer.classList.remove("open"));

    function updateTokenUI() {
      const token = localStorage.getItem(TOKEN_KEY) || "";
      tokenStatusEl.replaceChildren();
      if (token) {
        tokenInput.value = token;
        const b = document.createElement("span");
        b.className = "token-badge";
        b.textContent = "Token aktif ✓ Direkt PR & Logo yükleme açık";
        tokenStatusEl.appendChild(b);
        tokenSaveBtn.textContent = "Sil";
        cartSubmitBtn.textContent = "Tek PR ile Gönder (Direkt)";
        cartFallbackBtn.style.display = "block";
        devHoldBtn.classList.add("has-token");
        uploadLabel.style.display = "inline-flex";
      } else {
        tokenInput.value = "";
        tokenSaveBtn.textContent = "Kaydet";
        cartSubmitBtn.textContent = "GitHub'dan Toplu Öneri (PR) Gönder";
        cartFallbackBtn.style.display = "none";
        devHoldBtn.classList.remove("has-token");
        uploadLabel.style.display = "none";
      }
    }

    tokenSaveBtn.addEventListener("click", () => {
      if (localStorage.getItem(TOKEN_KEY)) {
        localStorage.removeItem(TOKEN_KEY);
      } else {
        const v = tokenInput.value.trim();
        if (!v) return;
        localStorage.setItem(TOKEN_KEY, v);
        tokenDrawer.classList.remove("open");
      }
      updateTokenUI();
    });

    function renderCartModal() {
      const cart = getCart();
      const listEl = document.getElementById("cart-items-list");
      listEl.replaceChildren();
      cartSubmitBtn.disabled = cart.length === 0;
      cartFallbackBtn.disabled = cart.length === 0;

      if (cart.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-card";
        empty.textContent = "Sepetiniz boş. Marka ekleyip düzenledikçe burada birikir.";
        listEl.appendChild(empty);
        return;
      }

      cart.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = "cart-item";

        const top = document.createElement("div");
        top.className = "cart-item-top";

        const left = document.createElement("div");
        left.style.display = "flex";
        left.style.alignItems = "center";
        left.style.gap = "8px";
        const nm = document.createElement("strong");
        nm.textContent = item.name;
        const st = document.createElement("span");
        st.className = `status-pill ${item.status === "boykot" ? "chip-boykot" : "chip-degil"}`;
        st.textContent = item.status === "boykot" ? "Boykot" : "Boykot Değil";
        left.append(nm, st);

        const acts = document.createElement("div");
        acts.className = "cart-item-actions";
        const edBtn = document.createElement("button");
        edBtn.className = "cart-mini-btn chip-neutral";
        edBtn.type = "button";
        edBtn.textContent = "Düzenle";
        edBtn.addEventListener("click", () => {
          closeModal("cart-modal");
          window.B0YKOT_OPEN_EDITOR(item);
        });
        const delBtn = document.createElement("button");
        delBtn.className = "cart-mini-btn chip-boykot";
        delBtn.type = "button";
        delBtn.textContent = "Sil";
        delBtn.addEventListener("click", () => {
          removeCartItem(idx);
          renderCartModal();
          document.dispatchEvent(new CustomEvent("b0ykot:cart-updated"));
        });
        acts.append(edBtn, delBtn);
        top.append(left, acts);

        const srcs = getItemSources(item);
        const info = document.createElement("div");
        info.style.fontSize = "0.8rem";
        info.style.color = "var(--md-on-surface-variant)";
        info.textContent = [item.category, item.parent, srcs.length ? `${srcs.length} kaynak` : ""].filter(Boolean).join(" · ") || "Detay yok";

        card.append(top, info);
        listEl.appendChild(card);
      });
    }

    window.B0YKOT_OPEN_CART = () => {
      cartPrStatus.style.display = "none";
      updateTokenUI();
      renderCartModal();
      openModal("cart-modal");
    };

    function openCartViaIssue() {
      const cart = getCart();
      if (cart.length === 0) return;
      const cleanItems = cart.map(({ logoUpload, ...rest }) => rest);
      const payload = JSON.stringify(cleanItems, null, 2);
      const note = document.getElementById("cart-note").value.trim();
      const params = new URLSearchParams({
        template: "toplu-marka.yml",
        title: `[Toplu Öneri]: ${cleanItems.length} marka değişikliği`,
        target: "karma",
        brands: payload,
        source: note
      });
      const url = `https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new?${params.toString()}`;
      if (url.length > 7500) {
        navigator.clipboard?.writeText(payload).catch(() => {});
        alert("Değişiklik paketi uzun olduğu için JSON panoya kopyalandı. Açılan GitHub formuna yapıştırabilirsiniz.");
        const shortParams = new URLSearchParams({
          template: "toplu-marka.yml",
          title: `[Toplu Öneri]: ${cleanItems.length} marka değişikliği`,
          target: "karma",
          source: note
        });
        window.open(`https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new?${shortParams.toString()}`, "_blank", "noopener");
      } else {
        window.open(url, "_blank", "noopener");
      }
    }

    const base64ToUtf8 = (b64) => {
      const bin = atob(b64.replace(/\n/g, ""));
      return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    };

    function parseTxtToMap(content) {
      const map = new Map();
      content.split(/\r?\n/).forEach((line) => {
        const b = line.trim();
        if (!b || b.startsWith("#")) return;
        const k = normalize(b);
        if (k && !map.has(k)) map.set(k, b);
      });
      return map;
    }

    async function submitCartDirectPR() {
      const token = localStorage.getItem(TOKEN_KEY);
      const cart = getCart();
      if (!token || cart.length === 0) return;

      const headers = {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      };
      const api = (path, opts = {}) =>
        fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}${path}`, { headers, ...opts });

      cartSubmitBtn.disabled = true;
      cartSubmitBtn.textContent = "Değişiklikler Hazırlanıyor...";
      cartPrStatus.style.display = "none";

      try {
        const repoRes = await api("");
        if (!repoRes.ok) throw new Error("Repo bilgisi alınamadı (Token geçersiz olabilir).");
        const repoData = await repoRes.json();
        const defaultBranch = repoData.default_branch || "main";

        const refRes = await api(`/git/ref/heads/${defaultBranch}`);
        if (!refRes.ok) throw new Error("Ana dal bilgisi alınamadı.");
        const baseSha = (await refRes.json()).object.sha;

        const commitRes = await api(`/git/commits/${baseSha}`);
        const baseTreeSha = (await commitRes.json()).tree.sha;

        const [bRes, dRes, mRes] = await Promise.all([
          api(`/contents/boykot.txt?ref=${defaultBranch}`),
          api(`/contents/boykotdegil.txt?ref=${defaultBranch}`),
          api(`/contents/brands.json?ref=${defaultBranch}`)
        ]);
        if (!bRes.ok || !dRes.ok) throw new Error("Liste dosyaları okunamadı.");

        const boykotMap = parseTxtToMap(base64ToUtf8((await bRes.json()).content));
        const degilMap = parseTxtToMap(base64ToUtf8((await dRes.json()).content));
        let metaObj = {};
        if (mRes.ok) {
          try {
            metaObj = JSON.parse(base64ToUtf8((await mRes.json()).content));
          } catch {}
        }

        const treeEntries = [];

        for (const item of cart) {
          const newKey = normalize(item.name);
          const origKey = normalize(item.originalKey || "");
          if (!newKey) continue;

          if (origKey && origKey !== newKey) {
            boykotMap.delete(origKey);
            degilMap.delete(origKey);
            delete metaObj[origKey];
          }

          let targetMap, otherMap;
          if (item.status === "boykot") {
            degilMap.delete(newKey);
            boykotMap.set(newKey, item.name);
            targetMap = boykotMap;
            otherMap = degilMap;
          } else {
            boykotMap.delete(newKey);
            degilMap.set(newKey, item.name);
            targetMap = degilMap;
            otherMap = boykotMap;
          }

          let logoUrl = item.logo || "";
          if (item.logoUpload && item.logoUpload.base64) {
            const blobRes = await api("/git/blobs", {
              method: "POST",
              body: JSON.stringify({ content: item.logoUpload.base64, encoding: "base64" })
            });
            if (!blobRes.ok) throw new Error(`${item.name} logosu yüklenemedi.`);
            const blobData = await blobRes.json();
            treeEntries.push({
              path: item.logoUpload.path,
              mode: "100644",
              type: "blob",
              sha: blobData.sha
            });
            logoUrl = `${SITE_URL}/${item.logoUpload.path}`;
          }

          const cleanSubs = Array.isArray(item.sub_brands) ? item.sub_brands.map((s) => String(s).trim()).filter(Boolean) : [];
          const srcs = getItemSources(item);
          const metaEntry = {
            category: item.category || "",
            parent: item.parent || "",
            sub_brands: cleanSubs,
            reason: item.parent ? "" : (item.reason || ""),
            source: srcs[0] || "",
            sources: srcs,
            logo: logoUrl
          };
          if (Object.values(metaEntry).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)))) {
            metaObj[newKey] = metaEntry;
          }

          // Alt markaları otomatik listeye ve çatı marka bağına ekle
          for (const subName of cleanSubs) {
            const sk = normalize(subName);
            if (!sk || sk === newKey || otherMap.has(sk)) continue;
            if (!targetMap.has(sk)) targetMap.set(sk, subName);
            const subMeta = metaObj[sk] || {
              category: "", parent: "", sub_brands: [], reason: "", source: "", sources: [], logo: ""
            };
            if (!subMeta.parent) {
              metaObj[sk] = { ...subMeta, parent: item.name, reason: "" };
            }
          }
        }

        const newBoykotTxt = Array.from(boykotMap.values()).sort(deterministicCompare).join("\n") + "\n";
        const newDegilTxt = Array.from(degilMap.values()).sort(deterministicCompare).join("\n") + "\n";
        const cleanMeta = {};
        Object.keys(metaObj).sort().forEach((k) => {
          if (boykotMap.has(k) || degilMap.has(k)) cleanMeta[k] = metaObj[k];
        });
        const newBrandsJson = JSON.stringify(cleanMeta, null, 2) + "\n";

        treeEntries.push(
          { path: "boykot.txt", mode: "100644", type: "blob", content: newBoykotTxt },
          { path: "boykotdegil.txt", mode: "100644", type: "blob", content: newDegilTxt },
          { path: "brands.json", mode: "100644", type: "blob", content: newBrandsJson }
        );

        const treeRes = await api("/git/trees", {
          method: "POST",
          body: JSON.stringify({ base_tree: baseTreeSha, tree: treeEntries })
        });
        if (!treeRes.ok) throw new Error("Git ağacı oluşturulamadı.");
        const newTreeSha = (await treeRes.json()).sha;

        if (newTreeSha === baseTreeSha) {
          throw new Error("Ana listeden farklı bir değişiklik bulunamadı.");
        }

        const commitMsg = `Marka listeleri güncellendi (${cart.length} değişiklik)`;
        const newCommitRes = await api("/git/commits", {
          method: "POST",
          body: JSON.stringify({ message: commitMsg, tree: newTreeSha, parents: [baseSha] })
        });
        if (!newCommitRes.ok) throw new Error("Commit oluşturulamadı.");
        const newCommitSha = (await newCommitRes.json()).sha;

        const newBranch = `toplu-ekleme-${Date.now()}`;
        const refCreateRes = await api("/git/refs", {
          method: "POST",
          body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha: newCommitSha })
        });
        if (!refCreateRes.ok) throw new Error("Yeni dal oluşturulamadı.");

        const note = document.getElementById("cart-note").value.trim();
        const prBody = [
          `**Değişiklik Sayısı:** ${cart.length}`,
          "",
          "### Değişiklikler",
          ...cart.map((c) => {
            const srcs = getItemSources(c);
            return `- **${c.name}** (\`${c.status}\`)${srcs.length ? ` — ${srcs.map((u, i) => `[Kaynak ${i + 1}](${u})`).join(", ")}` : ""}`;
          }),
          ...(note ? ["", "### Açıklama", note] : [])
        ].join("\n");

        const prRes = await api("/pulls", {
          method: "POST",
          body: JSON.stringify({
            title: commitMsg,
            head: newBranch,
            base: defaultBranch,
            body: prBody
          })
        });
        if (!prRes.ok) throw new Error("PR oluşturulamadı.");
        const prData = await prRes.json();

        saveCart([]);
        renderCartModal();
        document.getElementById("cart-note").value = "";
        document.dispatchEvent(new CustomEvent("b0ykot:cart-updated"));

        cartPrStatus.className = "pr-status-card chip-degil";
        cartPrStatus.style.display = "block";
        cartPrStatus.replaceChildren(document.createTextNode(`✅ Tek PR başarıyla oluşturuldu (#${prData.number}): `));
        if (typeof prData.html_url === "string" && prData.html_url.startsWith("https://")) {
          const a = document.createElement("a");
          a.href = prData.html_url;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = "GitHub'da Görüntüle ↗";
          cartPrStatus.appendChild(a);
        }
      } catch (err) {
        cartPrStatus.className = "pr-status-card chip-boykot";
        cartPrStatus.style.display = "block";
        cartPrStatus.textContent = `Hata: ${err.message}`;
      } finally {
        updateTokenUI();
        cartSubmitBtn.disabled = getCart().length === 0;
      }
    }

    cartSubmitBtn.addEventListener("click", () => {
      if (localStorage.getItem(TOKEN_KEY)) submitCartDirectPR();
      else openCartViaIssue();
    });
    cartFallbackBtn.addEventListener("click", openCartViaIssue);

    updateTokenUI();
    syncCartBadges();
  }

  return {
    CATEGORIES,
    normalize,
    findBrand,
    getItemSources,
    createLogoBox,
    openModal,
    closeModal,
    getCart,
    syncCartBadges,
    onReady(cb) {
      if (isLookupLoaded) cb({ lookupMap, lookupEntries, metaInfo });
      else readyCallbacks.push(cb);
    },
    init() {
      injectSharedModals();
      loadData();
    },
    getData: () => ({ lookupMap, lookupEntries, metaInfo, isLookupLoaded })
  };
})();
