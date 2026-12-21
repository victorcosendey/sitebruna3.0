/* ==========================================================================
   PORTFÓLIO BRUNA LABANCA — livro-e-tcc.js
   Depende de: core.js, secoes.js
   ========================================================================== */

(() => {
  "use strict";

  const {
    prefersReducedMotion,
    escapeHtml,
    asArray,
    looksLikeImagePath,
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
    initGlobalKeyHandler,
    initMobileNav,
    initCopyEmail,
    initParallaxAndTilt,
    initPropsManifest,
    openLightbox,
    initLightbox,
    openPdfModal,
    initPdfModal,
    initNavaShowcase,
    removeObsoleteCartilhasGallery,
    initDiagramacao,
    initEventos,
    initGoMidia,
    initGoGrowTabs,
    initSocialMedia,
    initDestaquesSlideshow,
  } = window.__PORTFOLIO_CTX__;

  function toSafeCssUrl(src) {
    if (!src) return "none";
    const escaped = String(src)
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, "");
    return `url("${escaped}")`;
  }

  /* ------------------------------------------------------------------------
     13A. FUNDO AMBIENTE DESFOCADO — DESTAQUES (zero recorte nas artes)
     ------------------------------------------------------------------------ */
  function initDestaquesAmbientBackdrop() {
    const screens = document.querySelectorAll(".destaque-screen");
    if (!screens.length) return;

    const syncScreen = (screen) => {
      let ambient = screen.querySelector(".destaque-ambient-bg");
      if (!ambient) {
        ambient = document.createElement("div");
        ambient.className = "destaque-ambient-bg";
        ambient.setAttribute("aria-hidden", "true");
        screen.prepend(ambient);
      }

      const activeImg =
        screen.querySelector("img.is-active") || screen.querySelector("img");
      const src = activeImg?.currentSrc || activeImg?.getAttribute("src") || "";
      const nextBg = toSafeCssUrl(src);
      if (ambient.style.backgroundImage !== nextBg) {
        ambient.style.backgroundImage = nextBg;
      }
      ambient.style.opacity = src ? "" : "0";
    };

    screens.forEach((screen) => {
      syncScreen(screen);
      screen.querySelectorAll("img").forEach((img) => {
        if (!img.complete) {
          img.addEventListener("load", () => syncScreen(screen), { once: true });
        }
      });

      const observer = new MutationObserver(() => syncScreen(screen));
      observer.observe(screen, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "src"],
      });
    });

    window.addEventListener("load", () => {
      screens.forEach(syncScreen);
    });
  }

  /* ------------------------------------------------------------------------
     13B. FUNDO AMBIENTE DESFOCADO — SOCIAL MEDIA (mockup de celular)
     ------------------------------------------------------------------------ */
  function initSocialMediaAmbient() {
    const stage = document.getElementById("social-media-stage");
    if (!stage) return;

    const syncSlides = () => {
      stage.querySelectorAll(".sm-phone-slide").forEach((slide) => {
        const img = slide.querySelector("img");
        const src = img?.currentSrc || img?.getAttribute("src") || "";
        const nextBg = toSafeCssUrl(src);
        if (slide.style.getPropertyValue("--sm-bg-img") !== nextBg) {
          slide.style.setProperty("--sm-bg-img", nextBg);
        }
        if (img && !img.complete) {
          img.addEventListener(
            "load",
            () => {
              const loadedSrc = img.currentSrc || img.getAttribute("src") || "";
              slide.style.setProperty("--sm-bg-img", toSafeCssUrl(loadedSrc));
            },
            { once: true }
          );
        }
      });
    };

    syncSlides();
    const observer = new MutationObserver(syncSlides);
    observer.observe(stage, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
    window.addEventListener("load", syncSlides);
  }

  /* ------------------------------------------------------------------------
     14. LIVRO ABERTO UNIFICADO — Todas as publicações no mesmo livro,
         sem divisão Cartilhas / Guias, com mesclagem inteligente de capas
         e sem páginas editoriais duplicadas.
     ------------------------------------------------------------------------ */
  function readButtonPdfList(sectionSelector) {
    const buttons = document.querySelectorAll(`${sectionSelector} .js-open-pdf[data-pdfs]`);
    if (!buttons.length) return [];
    const seen = new Set();
    const entries = [];

    buttons.forEach((btn) => {
      parseListAttribute(btn.getAttribute("data-pdfs"))
        .map((raw) => (typeof raw === "string" ? parsePipeEntry(raw, "Publicação") : null))
        .filter(Boolean)
        .forEach((entry) => {
          const key = `${normalizeUrlKey(entry.url)}|${normalizeTextKey(entry.label)}`;
          if (seen.has(key)) return;
          seen.add(key);
          entries.push(entry);
        });
    });

    return entries;
  }

  function inferPublicationKicker(raw, title, sourceGroup) {
    const explicit = String(raw?.categoria || raw?.tipo || raw?.cliente || "").trim();
    if (explicit) return explicit;
    if (sourceGroup === "cartilha") return "Cartilha Educativa";
    if (/^(?:di[áa]rio|controle|organiza[çc][ãa]o|monitoriza[çc][ãa]o)/i.test(title)) {
      return "Ficha & Acompanhamento";
    }
    if (/^cartilha\b/i.test(title)) return "Cartilha Educativa";
    if (/guia de bolso/i.test(title)) return "Guia de Bolso";
    if (/^guia\b/i.test(title)) return "Guia Corporativo";
    return "Publicação Editorial";
  }

  function buildDefaultDescription(kicker) {
    if (/ficha|acompanhamento/i.test(kicker)) {
      return "Material prático de preenchimento e acompanhamento diário diagramado para leitura rápida e impressão.";
    }
    if (/cartilha/i.test(kicker)) {
      return "Publicação educativa com hierarquia tipográfica clara e infografia didática.";
    }
    if (/bolso/i.test(kicker)) {
      return "Manual compacto pensado para consulta rápida no dia a dia.";
    }
    return "Diagramação editorial e organização visual para consulta completa em PDF.";
  }

  function buildUnifiedBookItems() {
    const portfolio = window.TRABALHOS_PORTFOLIO || {};
    const items = [];

    const findMatchingItem = (candidate) => {
      const pdfKey = normalizeUrlKey(candidate.pdfUrl);
      const titleKey = normalizeTextKey(candidate.title);
      const coreKey = normalizeTitleCore(candidate.title);
      const pdfStem = getFileStemKey(candidate.pdfUrl);
      const coverStem = getFileStemKey(candidate.cover);

      return items.find((existing) => {
        const exPdfKey = normalizeUrlKey(existing.pdfUrl);
        if (pdfKey && exPdfKey && pdfKey === exPdfKey) return true;

        const exTitleKey = normalizeTextKey(existing.title);
        if (titleKey && exTitleKey && titleKey === exTitleKey) return true;

        const exCoreKey = normalizeTitleCore(existing.title);
        if (coreKey && exCoreKey && coreKey.length >= 6 && coreKey === exCoreKey) return true;

        const exPdfStem = getFileStemKey(existing.pdfUrl);
        const exCoverStem = getFileStemKey(existing.cover);
        if (
          (pdfStem && exCoverStem && pdfStem === exCoverStem) ||
          (coverStem && exPdfStem && coverStem === exPdfStem)
        ) {
          return true;
        }
        return false;
      });
    };

    const mergeOrAdd = (raw, fallbackPdf, sourceGroup) => {
      if (!raw && !fallbackPdf) return;
      const pdfList = resolvePdfList(raw);
      const primaryPdf = pdfList[0]?.url || fallbackPdf?.url || resolvePdf(raw) || "";
      const coverCandidate =
        raw && typeof raw === "object"
          ? resolveSrc(raw.capa || raw.cover) ||
            (looksLikeImagePath(resolveSrc(raw)) ? resolveSrc(raw) : "")
          : looksLikeImagePath(raw)
            ? String(raw).trim()
            : "";

      const rawPages = asArray(raw?.paginas || raw?.pages)
        .map((p) => resolveSrc(p))
        .filter(Boolean);

      const title = resolveTitle(
        raw,
        fallbackPdf?.label || `Publicação ${items.length + 1}`
      );
      if (!title && !primaryPdf && !coverCandidate) return;

      const explicitKicker = String(raw?.categoria || raw?.tipo || raw?.cliente || "").trim();
      const kicker = inferPublicationKicker(raw, title, sourceGroup);
      const rawDesc = String(raw?.descricao || raw?.description || "").trim();
      const client = String(raw?.cliente || "").trim();

      const candidate = {
        title,
        cover: coverCandidate,
        pdfUrl: primaryPdf,
        pages: rawPages,
        kicker,
        kickerExplicit: Boolean(explicitKicker),
        client,
        description: rawDesc || buildDefaultDescription(kicker),
        hasCustomDesc: Boolean(rawDesc),
      };

      const existing = findMatchingItem(candidate);
      if (existing) {
        if (!existing.cover && candidate.cover) existing.cover = candidate.cover;
        if (!existing.pdfUrl && candidate.pdfUrl) existing.pdfUrl = candidate.pdfUrl;
        if (candidate.pages.length > existing.pages.length) existing.pages = candidate.pages;
        if (!existing.hasCustomDesc && candidate.hasCustomDesc) {
          existing.description = candidate.description;
          existing.hasCustomDesc = true;
        }
        if (!existing.kickerExplicit && candidate.kickerExplicit) {
          existing.kicker = candidate.kicker;
          existing.kickerExplicit = true;
        }
        if (!existing.client && candidate.client) existing.client = candidate.client;
        if (/^Publicação \d+$/.test(existing.title) && !/^Publicação \d+$/.test(candidate.title)) {
          existing.title = candidate.title;
        }
        return;
      }

      if (!primaryPdf && !coverCandidate && !rawPages.length) return;
      items.push(candidate);
    };

    const guiasRaw = asArray(portfolio.diagramacao);
    const guiasBtnPdfs = readButtonPdfList("#diagramacao");
    const cartilhasRaw = asArray(portfolio.cartilhasSaude).length
      ? asArray(portfolio.cartilhasSaude)
      : asArray(window.CARTILHAS_DATA);
    const cartilhasBtnPdfs = readButtonPdfList("#cartilhas");

    // 1. Entradas ricas de diagramação + cartilhas (sem pareamento posicional cego)
    guiasRaw.forEach((item) => mergeOrAdd(item, null, "guia"));
    cartilhasRaw.forEach((item) => mergeOrAdd(item, null, "cartilha"));
    // Se CARTILHAS_DATA também tiver algo extra além de cartilhasSaude
    if (asArray(portfolio.cartilhasSaude).length && asArray(window.CARTILHAS_DATA).length) {
      asArray(window.CARTILHAS_DATA).forEach((item) => mergeOrAdd(item, null, "cartilha"));
    }

    // 2. Complementa e vincula por URL/título/stem os PDFs listados em data-pdfs
    guiasBtnPdfs.forEach((pdf) => mergeOrAdd({ titulo: pdf.label, pdf: pdf.url }, pdf, "guia"));
    cartilhasBtnPdfs.forEach((pdf) =>
      mergeOrAdd({ titulo: pdf.label, pdf: pdf.url }, pdf, "cartilha")
    );

    return items;
  }

  function buildSpreadsForBook(items) {
    const spreads = [];
    items.forEach((item, itemIdx) => {
      if (item.pages && item.pages.length >= 2) {
        for (let p = 0; p < item.pages.length; p += 2) {
          spreads.push({
            itemIdx,
            item,
            left: { type: "page", src: item.pages[p], alt: `${item.title} — Página ${p + 1}` },
            right: item.pages[p + 1]
              ? { type: "page", src: item.pages[p + 1], alt: `${item.title} — Página ${p + 2}` }
              : { type: "editorial", item, itemIdx },
          });
        }
      } else {
        // Nunca duplica a mesma ficha nos dois lados:
        // esquerda = capa real (ou capa tipográfica minimalista se não houver imagem)
        // direita  = ficha editorial enxuta
        spreads.push({
          itemIdx,
          item,
          left: item.cover
            ? { type: "cover", src: item.cover, alt: `Capa — ${item.title}`, item, itemIdx }
            : { type: "typo-cover", item, itemIdx },
          right: { type: "editorial", item, itemIdx },
        });
      }
    });
    return spreads;
  }

  function mountUnifiedEditorialBook(config) {
    const {
      tabsEl,
      spreadWrap,
      leftEl,
      rightEl,
      prevBtn,
      nextBtn,
      counterEl,
      pdfBtn,
      collectionTitle,
    } = config;
    if (!spreadWrap || !leftEl || !rightEl) return null;

    const stackEl = spreadWrap.querySelector(".book-pages-stack");
    let items = [];
    let spreads = [];
    let allPdfEntries = [];
    let activeSpreadIdx = 0;
    let animating = false;
    let currentSignature = "";
    let turnTimer = null;
    let activeLeaf = null;
    let activeShadow = null;

    const cancelTurn = () => {
      if (turnTimer) {
        window.clearTimeout(turnTimer);
        turnTimer = null;
      }
      if (activeLeaf) {
        activeLeaf.remove();
        activeLeaf = null;
      }
      if (activeShadow) {
        activeShadow.remove();
        activeShadow = null;
      }
      animating = false;
    };

    const renderFaceHtml = (face, isLeft) => {
      if (!face) return "";

      if (face.type === "page" || face.type === "cover") {
        const cls = face.type === "cover" ? "book-page-img is-cover-contain" : "book-page-img";
        return `<img src="${escapeHtml(face.src)}" alt="${escapeHtml(face.alt || "")}" class="${cls}" />`;
      }

      const it = face.item;
      const numLabel = pad2((face.itemIdx || 0) + 1);

      if (face.type === "typo-cover") {
        return `
          <div class="book-page-editorial is-typo-cover">
            <div class="book-typo-top">
              <span class="book-ed-kicker">${escapeHtml(it.kicker)}</span>
            </div>
            <div class="book-typo-center">
              <span class="book-typo-num" aria-hidden="true">${numLabel}</span>
              <h4 class="book-ed-title">${escapeHtml(it.title)}</h4>
            </div>
            <div class="book-ed-folio">
              <span>${isLeft ? "Capa" : "Publicação"}</span>
              <span>Bruna Labanca</span>
            </div>
          </div>`;
      }

      const metaRows = [];
      if (it.client && normalizeTextKey(it.client) !== normalizeTextKey(it.kicker)) {
        metaRows.push(`<li><span>Cliente</span><span>${escapeHtml(it.client)}</span></li>`);
      }
      metaRows.push(`<li><span>Formato</span><span>PDF Editorial</span></li>`);

      return `
        <div class="book-page-editorial">
          <div>
            <span class="book-ed-kicker">${escapeHtml(it.kicker)}</span>
            <h4 class="book-ed-title">${escapeHtml(it.title)}</h4>
            <p class="book-ed-body">${escapeHtml(it.description)}</p>
            <ul class="book-ed-list">
              ${metaRows.join("")}
            </ul>
          </div>
          <div class="book-ed-folio">
            <span>${it.pdfUrl ? "Clique para abrir o PDF" : "Visualização"}</span>
            <span>Bruna Labanca</span>
          </div>
        </div>`;
    };

    const bindCoverFallbacks = (rootEl, spread, isLeftFace = true) => {
      if (!rootEl || !spread) return;
      rootEl.querySelectorAll("img.is-cover-contain").forEach((img) => {
        const swapToTypo = () => {
          if (!img.parentElement) return;
          img.parentElement.innerHTML = renderFaceHtml(
            { type: "typo-cover", item: spread.item, itemIdx: spread.itemIdx },
            isLeftFace
          );
        };
        if (img.complete && img.naturalWidth === 0) {
          swapToTypo();
          return;
        }
        img.addEventListener("error", swapToTypo, { once: true });
      });
    };

    const syncMeta = () => {
      const sp = spreads[activeSpreadIdx];
      if (!sp) return;
      if (counterEl) counterEl.textContent = `${pad2(activeSpreadIdx + 1)} / ${pad2(spreads.length)}`;
      const navDisabled = spreads.length <= 1;
      if (prevBtn) {
        prevBtn.disabled = navDisabled;
        prevBtn.setAttribute("aria-disabled", String(navDisabled));
      }
      if (nextBtn) {
        nextBtn.disabled = navDisabled;
        nextBtn.setAttribute("aria-disabled", String(navDisabled));
      }
      const hasPdf = Boolean(sp.item.pdfUrl);
      if (pdfBtn) {
        pdfBtn.disabled = !hasPdf;
        pdfBtn.setAttribute("aria-disabled", String(!hasPdf));
        pdfBtn.textContent = "Ler PDF completo ↗";
      }
      [leftEl, rightEl].forEach((pageEl) => {
        if (!pageEl) return;
        pageEl.style.cursor = hasPdf ? "pointer" : "default";
        if (hasPdf) {
          pageEl.setAttribute("role", "button");
          pageEl.setAttribute("tabindex", "0");
          pageEl.setAttribute("aria-label", `Abrir PDF completo de ${sp.item.title}`);
        } else {
          pageEl.removeAttribute("role");
          pageEl.removeAttribute("tabindex");
          pageEl.removeAttribute("aria-label");
        }
      });
      if (tabsEl) {
        tabsEl.querySelectorAll(".pdf-volume-btn").forEach((btn) => {
          const active = parseInt(btn.dataset.bookItemIdx || "-1", 10) === sp.itemIdx;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });
      }
    };

    const applySpread = (idx) => {
      if (!spreads.length) return;
      activeSpreadIdx = (idx + spreads.length) % spreads.length;
      const sp = spreads[activeSpreadIdx];
      leftEl.innerHTML = renderFaceHtml(sp.left, true);
      rightEl.innerHTML = renderFaceHtml(sp.right, false);
      bindCoverFallbacks(leftEl, sp, true);
      bindCoverFallbacks(rightEl, sp, false);
      syncMeta();
    };

    const goToSpread = (nextIdx, direction) => {
      if (!spreads.length) return;
      const targetIdx = (nextIdx + spreads.length) % spreads.length;
      if (targetIdx === activeSpreadIdx || animating) return;

      if (!stackEl || prefersReducedMotion() || window.innerWidth <= 980) {
        applySpread(targetIdx);
        return;
      }

      cancelTurn();
      animating = true;
      const prevSp = spreads[activeSpreadIdx];
      const nextSp = spreads[targetIdx];
      const isNext = direction === "next";

      const leaf = document.createElement("div");
      leaf.className = `book-turn-leaf ${isNext ? "is-next" : "is-prev"}`;
      leaf.innerHTML = `
        <div class="book-turn-face book-turn-face-front">${renderFaceHtml(isNext ? prevSp.right : prevSp.left, !isNext)}</div>
        <div class="book-turn-face book-turn-face-back">${renderFaceHtml(isNext ? nextSp.left : nextSp.right, isNext)}</div>`;

      const shadow = document.createElement("div");
      shadow.className = `book-turn-shadow ${isNext ? "is-right anim-out" : "is-left anim-in"}`;

      if (isNext) {
        rightEl.innerHTML = renderFaceHtml(nextSp.right, false);
        bindCoverFallbacks(rightEl, nextSp, false);
      } else {
        leftEl.innerHTML = renderFaceHtml(nextSp.left, true);
        bindCoverFallbacks(leftEl, nextSp, true);
      }

      bindCoverFallbacks(leaf.querySelector(".book-turn-face-front"), prevSp, !isNext);
      bindCoverFallbacks(leaf.querySelector(".book-turn-face-back"), nextSp, isNext);

      activeLeaf = leaf;
      activeShadow = shadow;
      stackEl.appendChild(shadow);
      stackEl.appendChild(leaf);

      turnTimer = window.setTimeout(() => {
        turnTimer = null;
        applySpread(targetIdx);
        if (activeLeaf) {
          activeLeaf.remove();
          activeLeaf = null;
        }
        if (activeShadow) {
          activeShadow.remove();
          activeShadow = null;
        }
        animating = false;
      }, 690);
    };

    const openCurrentPdf = (opener) => {
      const sp = spreads[activeSpreadIdx];
      if (!sp?.item?.pdfUrl) return;
      const pdfIdx = allPdfEntries.findIndex((e) => e.pdf === sp.item.pdfUrl);
      openPdfModal(collectionTitle, allPdfEntries, pdfIdx >= 0 ? pdfIdx : 0, opener);
    };

    const setItems = (nextItems) => {
      const sig = nextItems
        .map((it) => `${it.title}|${it.cover}|${it.pdfUrl}|${it.pages.length}`)
        .join(";;");
      if (sig === currentSignature) return false;
      currentSignature = sig;

      cancelTurn();

      const prevTitle = spreads[activeSpreadIdx]?.item?.title || "";
      items = nextItems;
      spreads = buildSpreadsForBook(items);
      allPdfEntries = items
        .filter((it) => Boolean(it.pdfUrl))
        .map((it) => ({ title: it.title, pdf: it.pdfUrl }));

      if (tabsEl) {
        tabsEl.innerHTML = items
          .map(
            (it, idx) =>
              `<button type="button" class="pdf-volume-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${String(idx === 0)}" data-book-item-idx="${idx}">${escapeHtml(it.title)}</button>`
          )
          .join("");
      }

      if (!spreads.length) {
        leftEl.innerHTML = "";
        rightEl.innerHTML = "";
        if (counterEl) counterEl.textContent = "00 / 00";
        [prevBtn, nextBtn, pdfBtn].forEach((btn) => {
          if (!btn) return;
          btn.disabled = true;
          btn.setAttribute("aria-disabled", "true");
        });
        return true;
      }

      const preservedIdx = prevTitle
        ? spreads.findIndex((sp) => sp.item.title === prevTitle)
        : -1;
      applySpread(preservedIdx >= 0 ? preservedIdx : 0);
      return true;
    };

    tabsEl?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-book-item-idx]");
      if (!btn) return;
      const itemIdx = parseInt(btn.dataset.bookItemIdx || "0", 10) || 0;
      const foundSpread = spreads.findIndex((s) => s.itemIdx === itemIdx);
      if (foundSpread >= 0) {
        goToSpread(foundSpread, foundSpread >= activeSpreadIdx ? "next" : "prev");
      }
    });

    prevBtn?.addEventListener("click", () => goToSpread(activeSpreadIdx - 1, "prev"));
    nextBtn?.addEventListener("click", () => goToSpread(activeSpreadIdx + 1, "next"));
    pdfBtn?.addEventListener("click", () => openCurrentPdf(pdfBtn));
    bindActivate(leftEl, () => openCurrentPdf(leftEl));
    bindActivate(rightEl, () => openCurrentPdf(rightEl));

    setItems(config.initialItems || []);
    return { setItems };
  }

  function initGuiasBook() {
    const switchWrap = document.getElementById("book-collection-switch");
    const cartilhasPanel = document.getElementById("cartilhas-book-panel");
    const guiasPanel = document.getElementById("guias-book-panel");
    const guiasCountEl = document.getElementById("guias-collection-count");

    // Remove divisão de coleções (Cartilhas vs Guias Corporativos) — tudo unificado
    if (switchWrap) switchWrap.remove();
    if (cartilhasPanel) cartilhasPanel.remove();
    if (guiasPanel) guiasPanel.hidden = false;
    if (typeof removeObsoleteCartilhasGallery === "function") {
      removeObsoleteCartilhasGallery();
    }

    const initialItems = buildUnifiedBookItems();
    if (guiasCountEl) {
      guiasCountEl.textContent = initialItems.length ? `(${initialItems.length})` : "";
    }

    const bookController = mountUnifiedEditorialBook({
      initialItems,
      tabsEl: document.getElementById("guias-book-tabs"),
      spreadWrap: document.getElementById("guias-book-spread"),
      leftEl: document.getElementById("guia-page-left"),
      rightEl: document.getElementById("guia-page-right"),
      prevBtn: document.getElementById("guia-prev"),
      nextBtn: document.getElementById("guia-next"),
      counterEl: document.getElementById("guia-book-counter"),
      pdfBtn: document.getElementById("guia-open-current-pdf"),
      collectionTitle: "Diagramação — Publicações",
    });

    // Se algum script externo (ex.: CARTILHAS_DATA) carregar após DOMContentLoaded,
    // mescla automaticamente no mesmo livro sem duplicar listeners nem itens.
    window.addEventListener("load", () => {
      document.getElementById("book-collection-switch")?.remove();
      document.getElementById("cartilhas-book-panel")?.remove();
      if (typeof removeObsoleteCartilhasGallery === "function") {
        removeObsoleteCartilhasGallery();
      }

      if (!bookController) return;
      const mergedItems = buildUnifiedBookItems();
      if (bookController.setItems(mergedItems) && guiasCountEl) {
        guiasCountEl.textContent = mergedItems.length ? `(${mergedItems.length})` : "";
      }
    });
  }

  /* ------------------------------------------------------------------------
     15. TCC — Suporte opcional a window.TRABALHOS_PORTFOLIO.tcc + lightbox
     ------------------------------------------------------------------------ */
  function initTccSection() {
    const tccSection = document.getElementById("tcc");
    const tccData = window.TRABALHOS_PORTFOLIO?.tcc;
    const idGrid = document.getElementById("tcc-id-grid");
    const mockupsGrid = document.getElementById("tcc-mockups-grid");

    const bindManualCards = (rootEl, fallbackTag) => {
      if (!rootEl) return false;
      const manualCards = Array.from(rootEl.querySelectorAll(".js-tcc-item"));
      if (!manualCards.length) return false;
      const manualItems = [];
      const bindings = [];
      manualCards.forEach((card) => {
        const img = card.querySelector("img");
        const src = img?.getAttribute("src") || "";
        if (!src) return;
        const itemIdx = manualItems.length;
        manualItems.push({ src, title: card.dataset.tccTitle || img.alt || fallbackTag });
        bindings.push({ card, itemIdx });
      });
      bindings.forEach(({ card, itemIdx }) => {
        bindActivate(card, () => openLightbox(manualItems, itemIdx, fallbackTag, card));
      });
      return bindings.length > 0;
    };

    const renderMediaCards = (container, items, tag) => {
      const valid = asArray(items).filter((it) => Boolean(resolveSrc(it)));
      if (!container || !valid.length) return false;
      container.innerHTML = valid
        .map((it, idx) => {
          const src = resolveSrc(it);
          const title = resolveTitle(it, `${tag} ${idx + 1}`);
          return `
            <article class="tcc-media-card js-tcc-item" role="button" tabindex="0" data-tcc-idx="${idx}" aria-label="Ampliar ${escapeHtml(title)}">
              <div class="tcc-media-frame">
                <img src="${escapeHtml(src)}" alt="${escapeHtml(title)}" loading="lazy" />
              </div>
              <div class="tcc-media-meta">
                <span class="tcc-media-tag">${escapeHtml(it.tag || tag)}</span>
                <span class="tcc-media-title">${escapeHtml(title)}</span>
              </div>
            </article>`;
        })
        .join("");
      container.querySelectorAll(".js-tcc-item").forEach((card) => {
        bindActivate(card, () => {
          const idx = parseInt(card.dataset.tccIdx || "0", 10) || 0;
          openLightbox(valid, idx, tag, card);
        });
      });
      return true;
    };

    if (tccData && (idGrid || mockupsGrid)) {
      const renderedId = renderMediaCards(idGrid, tccData.identidadeVisual, "Identidade Visual");
      const renderedMockups = renderMediaCards(mockupsGrid, tccData.mockups, "Mockup TCC");
      if (!renderedId && idGrid) bindManualCards(idGrid, "Identidade Visual");
      if (!renderedMockups && mockupsGrid) bindManualCards(mockupsGrid, "Mockup TCC");
      return;
    }

    if (tccSection && !tccSection.hidden) {
      bindManualCards(tccSection, "TCC");
    }
  }

  /* ------------------------------------------------------------------------
     16. EXPOSIÇÃO GLOBAL DE HELPERS (para uso por portfolio-fixes.js)
     ------------------------------------------------------------------------ */
  window.openLightbox = openLightbox;
  window.openPdfModal = openPdfModal;

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initGlobalKeyHandler();
    initMobileNav();
    initCopyEmail();
    initParallaxAndTilt();
    initPropsManifest();
    initLightbox();
    initPdfModal();
    initDestaquesSlideshow();
    initDestaquesAmbientBackdrop();
    initNavaShowcase();
    initDiagramacao();
    initGuiasBook();
    initEventos();
    initGoMidia();
    initGoGrowTabs();
    initSocialMedia();
    initSocialMediaAmbient();
    initTccSection();
  });
})();