/* ==========================================================================
   PORTFÓLIO BRUNA LABANCA — script.js
   Alinhado ao index.html e styles.css (2026)
   Revisado: Diagramação unificada (sem divisão Cartilhas/Guias), sem
   duplicação no livro aberto, remoção de "Todas as Cartilhas & Fichas",
   foco/ARIA, Escape centralizado, Go&Grow e Social Media.
   ========================================================================== */

(() => {
  "use strict";

  /* Contexto interno compartilhado entre core.js, secoes.js e livro-e-tcc.js */
  const ctx = (window.__PORTFOLIO_CTX__ = window.__PORTFOLIO_CTX__ || {});

  /* ------------------------------------------------------------------------
     DADOS GO&GROW POR CLIENTE
     Cole aqui os arrays reais de `auren`, `cba`, `interfreight`, `lactalis`
     e `coca_cola` (ou exponha-os em `window.GOGROW_DATA` antes ou depois de
     carregar este arquivo — a leitura acontece dinamicamente no boot).
     ------------------------------------------------------------------------ */
  const DEFAULT_GOGROW_DATA = {
    auren: [],
    cba: [],
    interfreight: [],
    lactalis: [],
    coca_cola: [],
  };

  function getGoGrowData() {
    const external =
      window.GOGROW_DATA && typeof window.GOGROW_DATA === "object"
        ? window.GOGROW_DATA
        : {};
    return {
      auren: asArray(external.auren).length ? external.auren : DEFAULT_GOGROW_DATA.auren,
      cba: asArray(external.cba).length ? external.cba : DEFAULT_GOGROW_DATA.cba,
      interfreight: asArray(external.interfreight).length
        ? external.interfreight
        : DEFAULT_GOGROW_DATA.interfreight,
      lactalis: asArray(external.lactalis).length
        ? external.lactalis
        : DEFAULT_GOGROW_DATA.lactalis,
      coca_cola: asArray(external.coca_cola).length
        ? external.coca_cola
        : DEFAULT_GOGROW_DATA.coca_cola,
    };
  }

  const GOGROW_CLIENT_LABELS = {
    auren: "Auren Energia",
    cba: "CBA Mineração",
    interfreight: "Interfreight",
    lactalis: "Lactalis",
    coca_cola: "Coca-Cola",
  };

  const GOGROW_FALLBACK_PATTERNS = {
    auren: /auren/i,
    cba: /cba/i,
    lactalis: /lactalis/i,
    coca_cola: /coca[-_\s]?cola/i,
  };

  /* ------------------------------------------------------------------------
     HELPERS GERAIS
     ------------------------------------------------------------------------ */
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function looksLikeImagePath(value) {
    if (typeof value !== "string") return false;
    const clean = value.trim();
    if (!clean || clean.length < 4) return false;
    return (
      /^(data:image\/|blob:)/i.test(clean) ||
      /\.(webp|png|jpe?g|jfif|gif|avif|svg|bmp)(\?|#|$)/i.test(clean) ||
      /[?&](?:format|fm)=(webp|png|jpe?g|avif|gif)\b/i.test(clean) ||
      (/\/image\/upload\//i.test(clean) && /^https?:\/\//i.test(clean))
    );
  }

  function joinBasePath(basePath, filePath) {
    const clean = String(filePath || "").trim();
    if (!clean) return "";
    if (!basePath || typeof basePath !== "string") return clean;
    if (/^(https?:|data:|blob:|\/|\.{1,2}\/)/i.test(clean)) return clean;

    const base = basePath.trim().replace(/\/+$/, "");
    if (!base) return clean;

    const normalizedBase = base.replace(/^\.\//, "");
    const normalizedClean = clean.replace(/^\.\//, "");
    if (
      normalizedClean === normalizedBase ||
      normalizedClean.startsWith(`${normalizedBase}/`)
    ) {
      return clean;
    }

    return `${base}/${normalizedClean}`;
  }

  function resolveSrc(item) {
    if (!item) return "";
    if (typeof item === "string") return item.trim();
    if (typeof item === "object") {
      const candidate =
        item.src ||
        item.url ||
        item.img ||
        item.imgSrc ||
        item.imagem ||
        item.imagemUrl ||
        item.image ||
        item.imageUrl ||
        item.capa ||
        item.cover ||
        item.arquivo ||
        item.path ||
        item.caminho ||
        item.file ||
        item.foto ||
        item.arte ||
        item.midia ||
        item.media ||
        item.thumb ||
        item.thumbnail ||
        "";
      return typeof candidate === "string" ? candidate.trim() : "";
    }
    return "";
  }

  function resolveTitle(item, fallback = "Peça do portfólio") {
    if (!item) return fallback;
    if (typeof item === "object") {
      return String(
        item.titulo ||
          item.title ||
          item.nome ||
          item.name ||
          item.legenda ||
          item.caption ||
          item.alt ||
          item.label ||
          fallback
      ).trim();
    }
    return fallback;
  }

  function resolvePdf(item) {
    if (!item || typeof item !== "object") return "";
    return String(item.pdf || item.pdfUrl || item.arquivoPdf || item.href || "").trim();
  }

  function parsePipeEntry(raw, fallbackLabel = "PDF") {
    const text = String(raw || "").trim();
    if (!text) return null;
    if (/^data:/i.test(text)) {
      return { label: fallbackLabel, url: text };
    }
    const sepIdx = text.indexOf("|");
    if (sepIdx !== -1) {
      const label = text.slice(0, sepIdx).trim();
      const url = text.slice(sepIdx + 1).trim();
      if (!url) return null;
      return { label: label || fallbackLabel, url };
    }
    return { label: fallbackLabel, url: text };
  }

  function parseListAttribute(raw) {
    const text = String(raw || "").trim();
    if (!text) return [];
    if (text.startsWith("[")) {
      try {
        const parsed = JSON.parse(text);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    if (/^data:[^,]+,[^\s,|]+$/i.test(text)) {
      return [text];
    }
    return text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function resolvePdfList(item) {
    if (!item || typeof item !== "object") return [];
    if (Array.isArray(item.pdfs) && item.pdfs.length) {
      return item.pdfs
        .map((p) => {
          if (typeof p === "string") {
            return parsePipeEntry(p, resolveTitle(item, "PDF"));
          }
          const url = resolvePdf(p) || resolveSrc(p);
          return url ? { label: resolveTitle(p, "PDF"), url } : null;
        })
        .filter(Boolean);
    }
    const single = resolvePdf(item);
    return single ? [{ label: resolveTitle(item, "Publicação"), url: single }] : [];
  }

  function bindActivate(el, handler) {
    if (!el) return;
    el.addEventListener("click", handler);
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handler(event);
      }
    });
  }

  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function normalizeTextKey(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function normalizeTitleCore(value) {
    return normalizeTextKey(value)
      .replace(/^(?:cartilha|guia de bolso|guia|manual|ficha|receitas de|organizacao de|como organizar seus|como manter a)\s+/i, "")
      .trim();
  }

  function normalizeUrlKey(value) {
    const clean = String(value || "").trim();
    if (!clean) return "";
    try {
      return decodeURIComponent(clean.split(/[?#]/)[0]).replace(/\\/g, "/").toLowerCase();
    } catch {
      return clean.split(/[?#]/)[0].replace(/\\/g, "/").toLowerCase();
    }
  }

  function getFileStemKey(value) {
    const urlKey = normalizeUrlKey(value);
    if (!urlKey) return "";
    const parts = urlKey.split("/");
    const file = parts[parts.length - 1] || "";
    const stem = file.replace(/\.[a-z0-9]+$/i, "");
    const normalized = normalizeTextKey(stem).replace(/\s+/g, "");
    if (normalized.length < 4) return "";
    if (/^(capa|cover|page|pagina|index|doc|pdf|arquivo|img|image|final|guia|item|card|file)$/.test(normalized)) {
      return "";
    }
    return normalized;
  }

  /* ------------------------------------------------------------------------
     GERENCIADOR DE MODAIS, FOCO E TECLADO (Escape / Tab / Setas Lightbox)
     Prioridade: Lightbox -> PDF -> Nava -> Menu mobile
     ------------------------------------------------------------------------ */
  const FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "iframe",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  const modalRegistry = {
    lightbox: {
      el: () => document.getElementById("lightbox-modal"),
      close: () => closeLightbox(),
      lastFocus: null,
    },
    pdf: {
      el: () => document.getElementById("pdf-modal"),
      close: () => closePdfModal(),
      lastFocus: null,
    },
    nava: {
      el: () => document.getElementById("nava-showcase-modal"),
      close: () => ctx.closeNavaShowcaseModal(),
      lastFocus: null,
    },
  };

  let closeMobileNavFn = null;
  ctx.closeNavaShowcaseModal = () => {};

  function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
      if (el.closest('[aria-hidden="true"]')) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      return el.offsetParent !== null || style.position === "fixed";
    });
  }

  function getTopModalKey() {
    for (const key of ["lightbox", "pdf", "nava"]) {
      const el = modalRegistry[key].el();
      if (el && el.classList.contains("is-open")) return key;
    }
    return null;
  }

  function syncBodyScrollLock() {
    document.body.style.overflow = getTopModalKey() ? "hidden" : "";
  }

  function openManagedModal(key, openerEl = null) {
    const entry = modalRegistry[key];
    const modal = entry?.el();
    if (!entry || !modal) return;

    const trigger =
      openerEl instanceof HTMLElement
        ? openerEl
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

    if (trigger && !modal.contains(trigger)) {
      entry.lastFocus = trigger;
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    syncBodyScrollLock();

    window.requestAnimationFrame(() => {
      const closeBtn = modal.querySelector('[id$="-close"]');
      const focusable = getFocusableElements(modal);
      const target = closeBtn && !closeBtn.disabled ? closeBtn : focusable[0];
      if (target) {
        target.focus({ preventScroll: true });
      } else {
        if (!modal.hasAttribute("tabindex")) modal.setAttribute("tabindex", "-1");
        modal.focus({ preventScroll: true });
      }
    });
  }

  function closeManagedModal(key) {
    const entry = modalRegistry[key];
    const modal = entry?.el();
    if (!entry || !modal) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    syncBodyScrollLock();

    const prevFocus = entry.lastFocus;
    entry.lastFocus = null;
    if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === "function") {
      window.requestAnimationFrame(() => {
        prevFocus.focus({ preventScroll: true });
      });
    }
  }

  function initGlobalKeyHandler() {
    document.addEventListener("keydown", (event) => {
      const topKey = getTopModalKey();

      if (event.key === "Escape") {
        if (topKey) {
          event.preventDefault();
          modalRegistry[topKey].close();
          return;
        }
        const nav = document.getElementById("primary-nav");
        if (nav && nav.classList.contains("is-open") && closeMobileNavFn) {
          event.preventDefault();
          closeMobileNavFn(true);
        }
        return;
      }

      if (!topKey) return;

      if (topKey === "lightbox") {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          stepLightbox(-1);
          return;
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          stepLightbox(1);
          return;
        }
      }

      if (event.key === "Tab") {
        const modal = modalRegistry[topKey].el();
        const focusable = getFocusableElements(modal);
        if (!focusable.length) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !modal.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !modal.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     1. MENU MOBILE
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const toggle = document.getElementById("mobile-nav-toggle");
    const nav = document.getElementById("primary-nav");
    if (!toggle || !nav) return;

    const closeNav = (restoreFocus = false) => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) toggle.focus();
    };

    closeMobileNavFn = closeNav;

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", willOpen);
      toggle.setAttribute("aria-expanded", String(willOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeNav(false));
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        closeNav(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. COPIAR E-MAIL (SOBRE MIM & RODAPÉ)
     ------------------------------------------------------------------------ */
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    const prevFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "-9999px";
    helper.style.opacity = "0";
    document.body.appendChild(helper);

    let copied = false;
    try {
      helper.focus({ preventScroll: true });
      helper.select();
      helper.setSelectionRange(0, helper.value.length);
      copied = document.execCommand("copy");
    } finally {
      document.body.removeChild(helper);
      prevFocus?.focus({ preventScroll: true });
    }

    if (!copied) {
      throw new Error("Não foi possível copiar o texto para a área de transferência.");
    }
    return true;
  }

  function setButtonLabel(btn, text) {
    const span = btn.querySelector("span");
    if (span) {
      span.textContent = text;
    } else {
      btn.textContent = text;
    }
  }

  function initCopyEmail() {
    const buttons = document.querySelectorAll("#btn-copy-email, #btn-copy-email-footer");
    buttons.forEach((btn) => {
      const originalHtml = btn.innerHTML;
      let timer = null;

      btn.addEventListener("click", async () => {
        const email = btn.dataset.email || "brunalabanca.design@gmail.com";
        try {
          await copyTextToClipboard(email);
          setButtonLabel(btn, "E-mail copiado! ✓");
        } catch {
          setButtonLabel(btn, email);
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          btn.innerHTML = originalHtml;
        }, 2200);
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. PARALLAX & TILT NA CAPA (translate3d com requestAnimationFrame)
     ------------------------------------------------------------------------ */
  function initParallaxAndTilt() {
    const stage = document.getElementById("hero-parallax-stage");
    if (!stage || prefersReducedMotion()) return;

    const parallaxLayers = Array.from(stage.querySelectorAll("[data-parallax]"));
    const tiltPieces = Array.from(stage.querySelectorAll("[data-tilt]"));

    if (!parallaxLayers.length && !tiltPieces.length) return;

    let rafId = null;
    let targetX = 0;
    let targetY = 0;

    const applyTransforms = () => {
      rafId = null;
      parallaxLayers.forEach((layer) => {
        const factor = parseFloat(layer.dataset.parallax || "0");
        const moveX = targetX * factor * 320;
        const moveY = targetY * factor * 240;
        layer.style.transform = `translate3d(${moveX.toFixed(2)}px, ${moveY.toFixed(2)}px, 0)`;
      });
    };

    stage.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyTransforms);
      }
    });

    stage.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyTransforms);
      }
    });

    tiltPieces.forEach((piece) => {
      const maxDeg = parseFloat(piece.dataset.tiltMax || "10");
      let pieceRaf = null;
      let rotX = 0;
      let rotY = 0;

      const applyTilt = () => {
        pieceRaf = null;
        piece.style.transform = `perspective(800px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      };

      piece.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = piece.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        rotY = px * maxDeg * 2;
        rotX = -py * maxDeg * 2;
        if (pieceRaf === null) {
          pieceRaf = window.requestAnimationFrame(applyTilt);
        }
      });

      piece.addEventListener("pointerleave", () => {
        if (pieceRaf !== null) {
          window.cancelAnimationFrame(pieceRaf);
          pieceRaf = null;
        }
        piece.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. PROPS DE BISCUIT (`window.PROPS_MANIFEST`)
     ------------------------------------------------------------------------ */
  function initPropsManifest() {
    const m = window.PROPS_MANIFEST;
    const sumarioList = asArray(m?.sumario);

    if (sumarioList.length) {
      document.querySelectorAll(".js-sumario-icon").forEach((img) => {
        const idx = parseInt(img.dataset.idx, 10);
        const src = resolveSrc(sumarioList[idx]);
        if (src) img.src = src;
      });
    }

    const scrollOrnamentSrc =
      [
        m?.scrollOrnament,
        m?.ornamentoScroll,
        m?.ornamento,
        sumarioList[7],
      ]
        .map(resolveSrc)
        .find(Boolean) || "";

    if (scrollOrnamentSrc) {
      document.querySelectorAll(".js-ornament-scroll").forEach((img) => {
        img.src = scrollOrnamentSrc;
      });
    }

    const toolsRow = document.getElementById("ceramic-tools-row");
    const toolsList = asArray(m?.ferramentas);
    if (toolsRow && toolsList.length) {
      const rendered = toolsList
        .map((tool, index) => {
          const src = resolveSrc(tool);
          if (!src) return "";
          const label = resolveTitle(tool, `Ferramenta ${index + 1}`);
          return `<img src="${escapeHtml(src)}" alt="${escapeHtml(label)}" title="${escapeHtml(label)}" loading="lazy" />`;
        })
        .filter(Boolean)
        .join("");
      if (rendered) toolsRow.innerHTML = rendered;
    }

    const starCreamCandidates = [
      ...(Array.isArray(m?.estrelas) ? [m.estrelas[0]] : []),
      m?.stars?.cream,
      m?.starCream,
      m?.estrelaCreme,
      "assets/props/charms-biscuit-estrelas-detalhes-01.png",
    ];
    const starPinkCandidates = [
      ...(Array.isArray(m?.estrelas) ? [m.estrelas[1]] : []),
      m?.stars?.pink,
      m?.starPink,
      m?.estrelaRosa,
      "assets/props/charms-biscuit-estrelas-detalhes-02.png",
    ];

    const starCreamSrc = starCreamCandidates.map(resolveSrc).find(Boolean) || "";
    const starPinkSrc = starPinkCandidates.map(resolveSrc).find(Boolean) || "";

    document.querySelectorAll(".js-star-cream").forEach((img) => {
      if (starCreamSrc && !img.getAttribute("src")) img.src = starCreamSrc;
      if (!img.getAttribute("src")) img.style.display = "none";
    });

    document.querySelectorAll(".js-star-pink").forEach((img) => {
      if (starPinkSrc && !img.getAttribute("src")) img.src = starPinkSrc;
      if (!img.getAttribute("src")) img.style.display = "none";
    });

    const magnetsSource =
      asArray(m?.imas).length
        ? asArray(m.imas)
        : asArray(m?.magnets).length
          ? asArray(m.magnets)
          : asArray(m?.lacos).length
            ? asArray(m.lacos)
            : asArray(m?.charms).length
              ? asArray(m.charms)
              : asArray(m?.detalhes);

    document.querySelectorAll(".js-magnet").forEach((img) => {
      const idx = parseInt(img.dataset.magnetIdx || "0", 10) || 0;
      const src = magnetsSource.length
        ? resolveSrc(magnetsSource[idx] || magnetsSource[idx % magnetsSource.length])
        : "";
      if (src) {
        img.src = src;
        img.style.display = "";
      } else if (!img.getAttribute("src")) {
        img.style.display = "none";
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. MODAL LIGHTBOX DE IMAGENS
     ------------------------------------------------------------------------ */
  const lightboxState = {
    items: [],
    index: 0,
    title: "Projeto",
  };

  function renderLightboxFrame() {
    const modal = document.getElementById("lightbox-modal");
    const imgEl = document.getElementById("lightbox-img");
    const titleEl = document.getElementById("lightbox-title");
    const counterEl = document.getElementById("lightbox-counter");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    if (!modal || !imgEl || !lightboxState.items.length) return;

    const total = lightboxState.items.length;
    const current = lightboxState.items[lightboxState.index];
    const src = resolveSrc(current);
    const caption = resolveTitle(current, lightboxState.title);

    imgEl.src = src;
    imgEl.alt = caption;
    if (titleEl) titleEl.textContent = caption;
    if (counterEl) counterEl.textContent = `${pad2(lightboxState.index + 1)} / ${pad2(total)}`;

    const showNav = total > 1;
    if (prevBtn) prevBtn.style.display = showNav ? "" : "none";
    if (nextBtn) nextBtn.style.display = showNav ? "" : "none";
  }

  function openLightbox(items, startIndex = 0, fallbackTitle = "Projeto", openerEl = null) {
    const modal = document.getElementById("lightbox-modal");
    const normalized = asArray(items)
      .map((item) => {
        const src = resolveSrc(item);
        if (!src) return null;
        return {
          src,
          title: resolveTitle(item, fallbackTitle),
        };
      })
      .filter(Boolean);

    if (!modal || !normalized.length) return;

    lightboxState.items = normalized;
    lightboxState.index = Math.max(0, Math.min(startIndex, normalized.length - 1));
    lightboxState.title = fallbackTitle;

    renderLightboxFrame();
    openManagedModal("lightbox", openerEl);
  }

  function closeLightbox() {
    const imgEl = document.getElementById("lightbox-img");
    if (imgEl) {
      imgEl.removeAttribute("src");
      imgEl.alt = "";
    }
    closeManagedModal("lightbox");
  }

  function stepLightbox(delta) {
    if (lightboxState.items.length <= 1) return;
    const total = lightboxState.items.length;
    lightboxState.index = (lightboxState.index + delta + total) % total;
    renderLightboxFrame();
  }

  function initLightbox() {
    const modal = document.getElementById("lightbox-modal");
    if (!modal) return;

    document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev")?.addEventListener("click", () => stepLightbox(-1));
    document.getElementById("lightbox-next")?.addEventListener("click", () => stepLightbox(1));

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeLightbox();
    });

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest(".js-open-stack");
      if (!trigger) return;
      event.preventDefault();

      const parsed = parseListAttribute(trigger.dataset.images || "");
      const startIndex = parseInt(trigger.dataset.index || "0", 10) || 0;
      const title = trigger.dataset.title || trigger.getAttribute("aria-label") || "Galeria";
      openLightbox(parsed, startIndex, title, trigger);
    });
  }

  /* ------------------------------------------------------------------------
     6. MODAL LEITOR DE PDF
     ------------------------------------------------------------------------ */
  function openPdfModal(title, pdfEntries, activeIndex = 0, openerEl = null) {
    const modal = document.getElementById("pdf-modal");
    const titleEl = document.getElementById("pdf-modal-title");
    const tabsEl = document.getElementById("pdf-volume-tabs");
    const iframe = document.getElementById("pdf-iframe");
    const externalLink = document.getElementById("pdf-external-link");
    if (!modal || !iframe) return;

    const list = asArray(pdfEntries)
      .map((entry) => {
        if (typeof entry === "string") {
          return parsePipeEntry(entry, title || "PDF");
        }
        if (entry && typeof entry === "object") {
          const url = resolvePdf(entry) || resolveSrc(entry);
          if (url) return { label: resolveTitle(entry, title || "PDF"), url };
        }
        return null;
      })
      .filter(Boolean);

    if (!list.length) return;

    const scrollActiveTabIntoView = (btn, smooth) => {
      if (!tabsEl || !btn || tabsEl.scrollWidth <= tabsEl.clientWidth) return;
      const tabsRect = tabsEl.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const delta =
        btnRect.left - tabsRect.left - (tabsRect.width - btnRect.width) / 2;
      tabsEl.scrollTo({
        left: Math.max(0, tabsEl.scrollLeft + delta),
        behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto",
      });
    };

    const setActivePdf = (idx, smoothScroll = true) => {
      const chosen = list[idx] || list[0];
      if (titleEl) {
        titleEl.textContent =
          list.length > 1 ? chosen.label || title : title || chosen.label;
      }
      iframe.src = chosen.url;
      if (externalLink) externalLink.href = chosen.url;

      if (tabsEl) {
        let activeBtn = null;
        tabsEl.querySelectorAll(".pdf-volume-btn").forEach((btn, bIdx) => {
          const active = bIdx === idx;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
          if (active) activeBtn = btn;
        });
        if (activeBtn) {
          window.requestAnimationFrame(() =>
            scrollActiveTabIntoView(activeBtn, smoothScroll)
          );
        }
      }
    };

    const initialIdx = Math.max(0, Math.min(activeIndex, list.length - 1));

    if (tabsEl) {
      if (list.length > 1) {
        tabsEl.innerHTML = list
          .map(
            (entry, idx) =>
              `<button type="button" class="pdf-volume-btn${idx === initialIdx ? " is-active" : ""}" aria-pressed="${String(idx === initialIdx)}" data-pdf-idx="${idx}">${escapeHtml(entry.label)}</button>`
          )
          .join("");
        tabsEl.style.display = "";
        tabsEl.querySelectorAll(".pdf-volume-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            setActivePdf(parseInt(btn.dataset.pdfIdx || "0", 10) || 0, true);
          });
        });
      } else {
        tabsEl.innerHTML = "";
        tabsEl.style.display = "none";
      }
    }

    setActivePdf(initialIdx, false);
    openManagedModal("pdf", openerEl);
  }

  function closePdfModal() {
    const iframe = document.getElementById("pdf-iframe");
    if (iframe) iframe.src = "about:blank";
    closeManagedModal("pdf");
  }

  function initPdfModal() {
    const modal = document.getElementById("pdf-modal");
    if (!modal) return;

    document.getElementById("pdf-modal-close")?.addEventListener("click", closePdfModal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closePdfModal();
    });

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest(".js-open-pdf");
      if (!trigger) return;
      event.preventDefault();

      const entries = parseListAttribute(trigger.dataset.pdfs || trigger.dataset.pdf || "");
      if (!entries.length) return;
      openPdfModal(trigger.dataset.title || "Publicação", entries, 0, trigger);
    });
  }


  /* Exportação para secoes.js e livro-e-tcc.js */
  Object.assign(ctx, {
    DEFAULT_GOGROW_DATA,
    getGoGrowData,
    GOGROW_CLIENT_LABELS,
    GOGROW_FALLBACK_PATTERNS,
    prefersReducedMotion,
    escapeHtml,
    asArray,
    looksLikeImagePath,
    joinBasePath,
    resolveSrc,
    resolveTitle,
    resolvePdf,
    parsePipeEntry,
    parseListAttribute,
    resolvePdfList,
    bindActivate,
    pad2,
    normalizeTextKey,
    normalizeTitleCore,
    normalizeUrlKey,
    getFileStemKey,
    openManagedModal,
    closeManagedModal,
    initGlobalKeyHandler,
    initMobileNav,
    initCopyEmail,
    initParallaxAndTilt,
    initPropsManifest,
    openLightbox,
    initLightbox,
    openPdfModal,
    initPdfModal,
  });
})();