/* ==========================================================================
   PORTFÓLIO BRUNA LABANCA — secoes.js
   Depende de: core.js
   ========================================================================== */

(() => {
  "use strict";

  const ctx = window.__PORTFOLIO_CTX__;
  const {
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
    resolvePdfList,
    bindActivate,
    pad2,
    openManagedModal,
    closeManagedModal,
    openLightbox,
    openPdfModal,
  } = ctx;

  /* ------------------------------------------------------------------------
     7. REVISTA NAVA (Tablet + Marquee Inline + Modal Tela Cheia)
     ------------------------------------------------------------------------ */
  function getNavaEditions() {
    const raw = window.NAVA_SHOWCASE;
    let source = [];

    if (Array.isArray(raw)) {
      source = raw;
    } else if (raw && Array.isArray(raw.edicoes)) {
      source = raw.edicoes;
    } else if (raw && Array.isArray(raw.editions)) {
      source = raw.editions;
    } else if (raw && typeof raw === "object") {
      source = Object.values(raw).filter(
        (v) => v && typeof v === "object" && (v.paginas || v.pages || v.capa || v.cover)
      );
    }

    return source.map((ed, idx) => {
      const pages = asArray(ed.paginas || ed.pages)
        .map((p, pIdx) => {
          const src = resolveSrc(p);
          return src ? { src, title: resolveTitle(p, `Página ${pIdx + 1}`) } : null;
        })
        .filter(Boolean);

      const cover = resolveSrc(ed.capa || ed.cover) || (pages[0]?.src ?? "");
      const label = String(
        ed.label || ed.titulo || ed.title || ed.nome || ed.numero || `Edição ${idx + 1}`
      ).trim();

      return {
        id: String(ed.id || ed.slug || idx),
        label,
        cover,
        pages: pages.length ? pages : cover ? [{ src: cover, title: label }] : [],
      };
    });
  }

  function renderNavaMarquee(container, edition) {
    if (!container || !edition || !edition.pages.length) return;

    const colCount = 3;
    const cols = Array.from({ length: colCount }, () => []);
    edition.pages.forEach((page, idx) => {
      cols[idx % colCount].push({ ...page, globalIdx: idx });
    });

    cols.forEach((col, cIdx) => {
      if (!col.length) {
        cols[cIdx] = edition.pages.slice(0, 3).map((page, idx) => ({ ...page, globalIdx: idx }));
      }
      while (cols[cIdx].length < 3) {
        cols[cIdx] = cols[cIdx].concat(cols[cIdx]);
      }
    });

    const seenAccessibleIdx = new Set();

    container.innerHTML = cols
      .map((colItems, cIdx) => {
        const doubled = colItems.concat(colItems);
        const duration = Math.max(26, colItems.length * 6.5);
        const isReverse = cIdx === 1 ? " is-reverse" : "";

        const itemsHtml = doubled
          .map((page, itemPos) => {
            const isClone = itemPos >= colItems.length || seenAccessibleIdx.has(page.globalIdx);
            if (!isClone) seenAccessibleIdx.add(page.globalIdx);

            const cloneAttrs = isClone ? ' tabindex="-1" aria-hidden="true"' : "";
            const ariaLabel = isClone
              ? ""
              : ` aria-label="Ampliar ${escapeHtml(edition.label)} — ${escapeHtml(page.title)}"`;
            const altText = isClone ? "" : `${edition.label} — ${page.title}`;

            return `
              <button
                type="button"
                class="nava-page-item"
                data-nava-page-idx="${page.globalIdx}"${cloneAttrs}${ariaLabel}
              >
                <img src="${escapeHtml(page.src)}" alt="${escapeHtml(altText)}" loading="lazy" />
              </button>`;
          })
          .join("");

        return `
          <div class="nava-marquee-col${isReverse}" style="--scroll-duration: ${duration}s;">
            <div class="nava-marquee-track">${itemsHtml}</div>
          </div>`;
      })
      .join("");

    container.querySelectorAll(".nava-page-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pageIdx = parseInt(btn.dataset.navaPageIdx || "0", 10) || 0;
        const focusTarget =
          btn.getAttribute("aria-hidden") === "true"
            ? container.querySelector(
                `.nava-page-item[data-nava-page-idx="${pageIdx}"]:not([aria-hidden="true"])`
              ) || btn
            : btn;
        openLightbox(
          edition.pages.map((p) => ({ src: p.src, title: `${edition.label} — ${p.title}` })),
          pageIdx,
          edition.label,
          focusTarget
        );
      });
    });
  }

  function initNavaShowcase() {
    const editions = getNavaEditions();
    if (!editions.length) return;

    const inlineTabs = document.getElementById("nava-inline-tabs");
    const modalTabs = document.getElementById("nava-editions-tabs");
    const inlineMarquee = document.getElementById("nava-inline-marquee");
    const modalMarquee = document.getElementById("nava-marquee-viewport");
    const slideshow = document.getElementById("nava-covers-slideshow");
    const coverLabel = document.getElementById("nava-current-cover-label");
    const dotsWrap = document.getElementById("nava-slideshow-dots");
    const tabletEl = document.getElementById("nava-exhibition-tablet");
    const openBtn = document.getElementById("btn-open-nava-showcase");
    const modal = document.getElementById("nava-showcase-modal");
    const closeBtn = document.getElementById("nava-modal-close");

    let activeIdx = 0;
    let slideTimer = null;
    let isHovered = false;
    const isCalibratingUrl = new URLSearchParams(window.location.search).get("calibrar") === "1";

    if (slideshow) {
      slideshow.innerHTML = editions
        .map(
          (ed, idx) =>
            `<img src="${escapeHtml(ed.cover)}" alt="Capa ${escapeHtml(ed.label)}" class="${idx === 0 ? "is-active" : ""}" />`
        )
        .join("");
    }

    if (dotsWrap) {
      dotsWrap.innerHTML = editions
        .map(
          (ed, idx) =>
            `<button type="button" class="exhibition-dot${idx === 0 ? " is-active" : ""}" aria-pressed="${String(idx === 0)}" data-nava-idx="${idx}" aria-label="Ver ${escapeHtml(ed.label)}"></button>`
        )
        .join("");
    }

    const buildTabs = (target) => {
      if (!target) return;
      target.innerHTML = editions
        .map(
          (ed, idx) =>
            `<button type="button" class="pdf-volume-btn${idx === 0 ? " is-active" : ""}" aria-pressed="${String(idx === 0)}" data-nava-idx="${idx}">${escapeHtml(ed.label)}</button>`
        )
        .join("");
    };

    buildTabs(inlineTabs);
    buildTabs(modalTabs);

    const setActiveEdition = (idx, updateModal = true) => {
      activeIdx = (idx + editions.length) % editions.length;
      const current = editions[activeIdx];

      if (slideshow) {
        slideshow.querySelectorAll("img").forEach((img, sIdx) => {
          img.classList.toggle("is-active", sIdx === activeIdx);
        });
      }
      if (coverLabel) coverLabel.textContent = current.label;
      if (dotsWrap) {
        dotsWrap.querySelectorAll(".exhibition-dot").forEach((dot, dIdx) => {
          const isActive = dIdx === activeIdx;
          dot.classList.toggle("is-active", isActive);
          dot.setAttribute("aria-pressed", String(isActive));
        });
      }

      [inlineTabs, modalTabs].forEach((tabGroup) => {
        if (!tabGroup) return;
        tabGroup.querySelectorAll(".pdf-volume-btn").forEach((btn, bIdx) => {
          const isActive = bIdx === activeIdx;
          btn.classList.toggle("is-active", isActive);
          btn.setAttribute("aria-pressed", String(isActive));
        });
      });

      renderNavaMarquee(inlineMarquee, current);
      if (updateModal && modal?.classList.contains("is-open")) {
        renderNavaMarquee(modalMarquee, current);
      }
    };

    const stopTimer = () => {
      if (slideTimer) {
        clearInterval(slideTimer);
        slideTimer = null;
      }
    };

    const restartTimer = () => {
      stopTimer();
      if (editions.length <= 1 || isCalibratingUrl || prefersReducedMotion() || document.hidden) {
        return;
      }
      slideTimer = window.setInterval(() => {
        if (
          document.hidden ||
          isHovered ||
          tabletEl?.classList.contains("is-calibrating") ||
          modal?.classList.contains("is-open")
        ) {
          return;
        }
        setActiveEdition(activeIdx + 1, false);
      }, 4200);
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopTimer();
      else restartTimer();
    });

    const handleTabClick = (event) => {
      const btn = event.target.closest("[data-nava-idx]");
      if (!btn) return;
      setActiveEdition(parseInt(btn.dataset.navaIdx || "0", 10) || 0, true);
      restartTimer();
    };

    inlineTabs?.addEventListener("click", handleTabClick);
    modalTabs?.addEventListener("click", handleTabClick);
    dotsWrap?.addEventListener("click", handleTabClick);

    const openNavaModal = (openerEl = null) => {
      if (!modal || tabletEl?.classList.contains("is-calibrating")) return;
      renderNavaMarquee(modalMarquee, editions[activeIdx]);
      openManagedModal("nava", openerEl);
    };

    ctx.closeNavaShowcaseModal = () => {
      closeManagedModal("nava");
      restartTimer();
    };

    window.openNavaShowcase = openNavaModal;

    openBtn?.addEventListener("click", () => openNavaModal(openBtn));
    bindActivate(tabletEl, () => {
      if (tabletEl?.classList.contains("is-calibrating") || isCalibratingUrl) return;
      openNavaModal(tabletEl);
    });
    closeBtn?.addEventListener("click", ctx.closeNavaShowcaseModal);

    modal?.addEventListener("click", (event) => {
      if (event.target === modal) ctx.closeNavaShowcaseModal();
    });

    tabletEl?.addEventListener("mouseenter", () => { isHovered = true; });
    tabletEl?.addEventListener("mouseleave", () => { isHovered = false; });

    setActiveEdition(0, false);
    restartTimer();
  }

  /* ------------------------------------------------------------------------
     8. DIAGRAMAÇÃO — remove galerias legadas antes do livro unificado
     ------------------------------------------------------------------------ */
  function removeObsoleteCartilhasGallery() {
    const gal = document.getElementById("diagramacao-cartilhas-gallery");
    if (!gal) return;

    const prev = gal.previousElementSibling;
    if (prev && /todas as cartilhas/i.test(prev.textContent || "")) {
      prev.remove();
    }

    const parent = gal.parentElement;
    gal.remove();

    if (
      parent &&
      parent.tagName !== "SECTION" &&
      parent.children.length === 0 &&
      !(parent.textContent || "").trim()
    ) {
      parent.remove();
    }
  }

  function initDiagramacao() {
    removeObsoleteCartilhasGallery();
    document.getElementById("diagramacao-gallery")?.remove();
  }

  /* ------------------------------------------------------------------------
     9. EVENTOS & AMBIENTAÇÃO — Interfreight 30 Anos ([1, 0, 2] com .is-tall)
     ------------------------------------------------------------------------ */
  function initEventos() {
    const gallery = document.getElementById("identidade-gallery");
    const openAllBtn = document.getElementById("btn-open-identidade");
    const eventos = window.TRABALHOS_PORTFOLIO?.eventos;
    if (!eventos) return;

    const destaques = asArray(eventos.destaques).filter((it) => Boolean(resolveSrc(it)));
    const todasPecas = asArray(eventos.todasPecas).filter((it) => Boolean(resolveSrc(it))).length
      ? asArray(eventos.todasPecas).filter((it) => Boolean(resolveSrc(it)))
      : destaques;
    const ordered =
      destaques.length >= 3 ? [destaques[1], destaques[0], destaques[2]] : destaques.slice();

    if (gallery && ordered.length) {
      gallery.innerHTML = ordered
        .map((item, idx) => {
          const src = resolveSrc(item);
          const title = resolveTitle(item, `Interfreight 30 Anos — Peça ${idx + 1}`);
          const tallClass = idx === 0 ? " is-tall" : "";
          return `
            <article
              class="event-bento-card${tallClass}"
              role="button"
              tabindex="0"
              data-event-src="${escapeHtml(src)}"
              aria-label="Ampliar ${escapeHtml(title)}"
            >
              <img src="${escapeHtml(src)}" alt="${escapeHtml(title)}" loading="lazy" />
            </article>`;
        })
        .join("");

      gallery.querySelectorAll(".event-bento-card").forEach((card) => {
        bindActivate(card, () => {
          const clickedSrc = card.dataset.eventSrc || "";
          const foundIdx = todasPecas.findIndex((p) => resolveSrc(p) === clickedSrc);
          openLightbox(todasPecas, foundIdx >= 0 ? foundIdx : 0, "Interfreight 30 Anos", card);
        });
      });
    }

    openAllBtn?.addEventListener("click", () => {
      openLightbox(todasPecas, 0, "Interfreight 30 Anos", openAllBtn);
    });
  }

  /* ------------------------------------------------------------------------
     10. GO&GROW — Bloco "Campanhas, Outdoors & Backdrops" desativado
         (mantém função exportada para livro-e-tcc.js e preserva goMidia
         como pool de fallback em buildGoGrowCollection e Destaques)
     ------------------------------------------------------------------------ */
  function initGoMidia() {
    document.getElementById("go-midia")?.remove();
  }

  /* ------------------------------------------------------------------------
     11. GO&GROW — Clientes & Peças Completas (uma aba por vez, máx. 6 iniciais)
     ------------------------------------------------------------------------ */
  function buildGoGrowCollection() {
    const portfolio = window.TRABALHOS_PORTFOLIO || {};
    const data = getGoGrowData();

    const buckets = {
      auren: asArray(data.auren).slice(),
      cba: asArray(data.cba).slice(),
      interfreight: asArray(data.interfreight).slice(),
      lactalis: asArray(data.lactalis).slice(),
      coca_cola: asArray(data.coca_cola).slice(),
    };

    const goMidiaPool = [
      ...asArray(portfolio.goMidia?.pecas),
      ...asArray(portfolio.goMidia?.bannersVerticais),
      ...asArray(portfolio.goMidia?.extrasLightbox),
    ];
    const diagramacaoPool = asArray(portfolio.diagramacao);
    const sharedPool = [...diagramacaoPool, ...goMidiaPool];

    Object.entries(GOGROW_FALLBACK_PATTERNS).forEach(([clientKey, pattern]) => {
      if (!buckets[clientKey].length) {
        buckets[clientKey] = sharedPool.filter((item) =>
          pattern.test(`${resolveSrc(item)} ${resolveTitle(item, "")}`)
        );
      }
    });

    if (!buckets.interfreight.length) {
      buckets.interfreight = asArray(portfolio.eventos?.todasPecas).length
        ? asArray(portfolio.eventos.todasPecas)
        : asArray(portfolio.eventos?.destaques);
    }

    const seen = new Set();
    const flattened = [];

    Object.entries(buckets).forEach(([clientKey, list]) => {
      list.forEach((raw, idx) => {
        const src = resolveSrc(raw);
        if (!src) return;
        const dedupeKey = `${clientKey}|${src}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);
        flattened.push({
          client: clientKey,
          clientLabel: GOGROW_CLIENT_LABELS[clientKey] || clientKey,
          src,
          title: resolveTitle(raw, `${GOGROW_CLIENT_LABELS[clientKey] || clientKey} — Peça ${idx + 1}`),
          pdfs: resolvePdfList(raw),
        });
      });
    });

    return flattened;
  }

  function initGoGrowTabs() {
    const tabsWrap = document.getElementById("gogrow-tabs");
    const gallery = document.getElementById("gogrow-gallery");
    if (!tabsWrap || !gallery) return;

    const INITIAL_LIMIT = 6;
    const allItems = buildGoGrowCollection();
    const expandedClients = new Set();

    // Garante que não exista aba "Todos" caso alguma cópia antiga ainda a tenha no HTML
    tabsWrap.querySelector('.client-tab[data-client="all"]')?.remove();

    const availableTabs = Array.from(tabsWrap.querySelectorAll(".client-tab"));
    if (!availableTabs.length) return;

    const renderClient = (clientKey, options = {}) => {
      const fullList = allItems.filter((item) => item.client === clientKey);
      const isExpanded = expandedClients.has(clientKey);
      const visible = isExpanded ? fullList : fullList.slice(0, INITIAL_LIMIT);
      const remaining = fullList.length - visible.length;

      availableTabs.forEach((btn) => {
        const isActive = btn.dataset.client === clientKey;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      });

      if (!fullList.length) {
        const clientName = GOGROW_CLIENT_LABELS[clientKey] || "este cliente";
        gallery.innerHTML = `
          <div class="gogrow-card-empty">
            Nenhuma peça cadastrada para <strong>${escapeHtml(clientName)}</strong> ainda.
            Adicione as imagens em <code>window.GOGROW_DATA.${escapeHtml(clientKey)}</code> (ou no
            <code>DEFAULT_GOGROW_DATA</code> de <code>core.js</code>).
          </div>`;
        return;
      }

      const cardsHtml = visible
        .map(
          (item, idx) => `
            <button
              type="button"
              class="gogrow-card"
              data-go-item-idx="${idx}"
              aria-label="Abrir ${escapeHtml(item.title)} (${escapeHtml(item.clientLabel)})"
            >
              <div class="gogrow-card-media">
                <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.title)}" loading="lazy" />
              </div>
              <div class="gogrow-card-meta">
                <span class="gogrow-card-client">${escapeHtml(item.clientLabel)}</span>
                <span class="gogrow-card-title">${escapeHtml(item.title)}</span>
              </div>
            </button>`
        )
        .join("");

      const toggleBtnHtml =
        fullList.length > INITIAL_LIMIT
          ? `
            <div class="gogrow-more-wrap">
              <button
                type="button"
                class="gogrow-more-btn"
                id="gogrow-toggle-more"
                aria-expanded="${String(isExpanded)}"
              >
                ${isExpanded ? "Mostrar menos" : `Ver mais peças (+${remaining})`}
              </button>
            </div>`
          : "";

      gallery.innerHTML = cardsHtml + toggleBtnHtml;

      const lightboxPool = fullList.map((it) => ({
        src: it.src,
        title: `${it.clientLabel} — ${it.title}`,
      }));

      gallery.querySelectorAll(".gogrow-card").forEach((card) => {
        card.addEventListener("click", () => {
          const idx = parseInt(card.dataset.goItemIdx || "0", 10) || 0;
          const chosen = fullList[idx];
          if (!chosen) return;
          if (chosen.pdfs.length) {
            openPdfModal(chosen.title, chosen.pdfs, 0, card);
          } else {
            openLightbox(lightboxPool, idx, chosen.clientLabel, card);
          }
        });
      });

      const toggleMoreBtn = gallery.querySelector("#gogrow-toggle-more");
      toggleMoreBtn?.addEventListener("click", () => {
        if (expandedClients.has(clientKey)) {
          expandedClients.delete(clientKey);
        } else {
          expandedClients.add(clientKey);
        }
        renderClient(clientKey, { focusToggle: true });
      });

      if (options.focusToggle && toggleMoreBtn) {
        toggleMoreBtn.focus({ preventScroll: true });
      }
    };

    tabsWrap.addEventListener("click", (event) => {
      const btn = event.target.closest(".client-tab");
      if (!btn) return;
      renderClient(btn.dataset.client || availableTabs[0].dataset.client);
    });

    const firstWithItems = availableTabs.find((btn) =>
      allItems.some((item) => item.client === btn.dataset.client)
    );
    renderClient((firstWithItems || availableTabs[0]).dataset.client);
  }

  /* ------------------------------------------------------------------------
     12. SOCIAL MEDIA — FEED ABERTO À ESQUERDA + 1 CELULAR COM SLIDES
     ------------------------------------------------------------------------ */
  function normalizeSocialClients() {
    const raw = window.TRABALHOS_PORTFOLIO?.socialMediaClientes;
    const list = Array.isArray(raw)
      ? raw
      : raw && typeof raw === "object"
        ? Object.values(raw)
        : [];

    const SKIP_DEEP_KEYS = new Set([
      "id",
      "slug",
      "nome",
      "name",
      "cliente",
      "label",
      "handle",
      "arroba",
      "usuario",
      "username",
      "avatar",
      "fotoPerfil",
      "logo",
      "icone",
      "icon",
      "local",
      "location",
      "subtitulo",
      "subtitle",
      "segmento",
      "bio",
      "descricao",
      "description",
      "stats",
      "reels",
      "marcados",
      "tagged",
      "cor",
      "color",
      "tema",
      "theme",
      "pasta",
      "basePath",
      "dir",
      "folder",
    ]);

    const KNOWN_LIST_KEYS = [
      "posts",
      "postList",
      "grid",
      "gridImages",
      "miniGrid",
      "minigrid",
      "feed",
      "feedGrid",
      "feedPosts",
      "feedImagens",
      "imagensFeed",
      "pecas",
      "imagens",
      "artes",
      "publicacoes",
      "postagens",
      "carrossel",
      "carrosseis",
      "slides",
      "fotos",
      "galeria",
      "gallery",
      "arquivos",
      "midias",
      "itens",
      "items",
      "conteudo",
      "destaques",
      "postsDestaque",
      "featured",
      "stories",
      "cards",
      "miniaturas",
      "thumbs",
      "trabalhos",
      "exemplos",
    ];

    const collectItems = (value, out, seen, fallbackPrefix, requireImageExt, basePath, depth = 0) => {
      if (value == null || depth > 4) return;

      if (typeof value === "string") {
        const clean = joinBasePath(basePath, value);
        if (!clean || seen.has(clean)) return;
        if (requireImageExt && !looksLikeImagePath(clean)) return;
        seen.add(clean);
        out.push({
          src: clean,
          title: `${fallbackPrefix} ${out.length + 1}`,
          caption: "",
        });
        return;
      }

      if (Array.isArray(value)) {
        value.forEach((entry) =>
          collectItems(entry, out, seen, fallbackPrefix, requireImageExt, basePath, depth + 1)
        );
        return;
      }

      if (typeof value === "object") {
        const nextBase =
          typeof (value.pasta || value.basePath || value.dir || value.folder) === "string"
            ? value.pasta || value.basePath || value.dir || value.folder
            : basePath;

        const directSrc = joinBasePath(nextBase, resolveSrc(value));
        if (directSrc && (!requireImageExt || looksLikeImagePath(directSrc))) {
          if (!seen.has(directSrc)) {
            seen.add(directSrc);
            out.push({
              src: directSrc,
              title: resolveTitle(value, `${fallbackPrefix} ${out.length + 1}`),
              caption: String(value.legenda || value.caption || value.texto || ""),
            });
          }
          return;
        }

        Object.entries(value).forEach(([k, v]) => {
          if (SKIP_DEEP_KEYS.has(k)) return;
          collectItems(v, out, seen, fallbackPrefix, true, nextBase, depth + 1);
        });
      }
    };

    const mapByKeys = (obj, keys, fallbackPrefix, basePath) => {
      const out = [];
      const seen = new Set();
      keys.forEach((key) => {
        if (key in obj && obj[key] != null) {
          collectItems(obj[key], out, seen, fallbackPrefix, false, basePath, 0);
        }
      });
      return out;
    };

    return list.map((c, idx) => {
      const label = String(c.nome || c.name || c.cliente || c.label || `Cliente ${idx + 1}`).trim();
      const handle = String(c.handle || c.arroba || c.usuario || c.username || label).trim();
      const subtitle = String(
        c.local || c.location || c.subtitulo || c.subtitle || c.segmento || ""
      ).trim();
      const basePath =
        typeof (c.pasta || c.basePath || c.dir || c.folder) === "string"
          ? c.pasta || c.basePath || c.dir || c.folder
          : "";

      const posts = mapByKeys(c, KNOWN_LIST_KEYS, "Post", basePath);

      // Varredura profunda de segurança: encontra imagens mesmo se a chave tiver outro nome
      const seenPosts = new Set(posts.map((p) => p.src));
      Object.entries(c).forEach(([key, val]) => {
        if (SKIP_DEEP_KEYS.has(key) || KNOWN_LIST_KEYS.includes(key)) return;
        collectItems(val, posts, seenPosts, "Post", true, basePath, 0);
      });

      const reels = mapByKeys(c, ["reels"], "Reel", basePath);
      const marcados = mapByKeys(c, ["marcados", "tagged"], "Marcado", basePath);

      if (!posts.length) {
        console.warn(
          "[Social Media] Nenhuma imagem encontrada para:",
          label,
          "Chaves disponíveis:",
          Object.keys(c)
        );
      }

      const rawAvatar = resolveSrc(c.avatar || c.fotoPerfil || c.logo);

      return {
        label,
        handle,
        subtitle: subtitle && subtitle !== handle ? subtitle : label !== handle ? label : "",
        avatar: joinBasePath(basePath, rawAvatar) || (posts[0]?.src ?? ""),
        stats: c.stats || null,
        posts,
        reels,
        marcados,
      };
    });
  }

  function initSocialMedia() {
    const INITIAL_FEED_LIMIT = 6;
    const tabsEl = document.getElementById("social-client-tabs");
    const stageEl = document.getElementById("social-media-stage");
    const clients = normalizeSocialClients();
    if (!stageEl || !clients.length) return;

    let slideTimer = null;
    let activeStartAutoPlay = null;

    const stopAutoPlay = () => {
      if (slideTimer) {
        clearInterval(slideTimer);
        slideTimer = null;
      }
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoPlay();
      else if (activeStartAutoPlay) activeStartAutoPlay();
    });

    const renderClient = (clientIdx) => {
      stopAutoPlay();
      const client = clients[clientIdx] || clients[0];

      if (tabsEl) {
        tabsEl.querySelectorAll(".pdf-volume-btn").forEach((btn, idx) => {
          const isActive = idx === clientIdx;
          btn.classList.toggle("is-active", isActive);
          btn.setAttribute("aria-pressed", String(isActive));
        });
      }

      let activeCollectionKey = "posts";
      let currentSlide = 0;
      let isPaused = false;
      let isFeedExpanded = false;

      const getActiveItems = () => {
        if (activeCollectionKey === "reels" && client.reels.length) return client.reels;
        if (activeCollectionKey === "marcados" && client.marcados.length) return client.marcados;
        return client.posts;
      };

      const stats = client.stats || {};
      const rawStatPosts = stats.posts ?? stats.publicacoes;
      const statPosts =
        rawStatPosts != null && String(rawStatPosts).trim() !== "" && Number(rawStatPosts) !== 0
          ? rawStatPosts
          : client.posts.length;
      const statFollowers = stats.seguidores ?? stats.followers ?? "";
      const statFollowing = stats.seguindo ?? stats.following ?? "";

      const statsHtml = [
        `<span><strong>${escapeHtml(statPosts)}</strong> ${Number(statPosts) === 1 ? "publicação" : "publicações"}</span>`,
        statFollowers !== ""
          ? `<span><strong>${escapeHtml(statFollowers)}</strong> seguidores</span>`
          : "",
        statFollowing !== ""
          ? `<span><strong>${escapeHtml(statFollowing)}</strong> seguindo</span>`
          : "",
      ]
        .filter(Boolean)
        .join("");

      const feedTabButton = (key, label, svgInner, count) => {
        const isActive = key === activeCollectionKey;
        const disabledAttr = count === 0 && key !== "posts" ? " disabled" : "";
        return `
          <button
            type="button"
            id="sm-tab-${key}"
            role="tab"
            aria-selected="${String(isActive)}"
            aria-controls="sm-feed-grid"
            class="sm-feed-tab${isActive ? " is-active" : ""}"
            data-feed-tab="${key}"${disabledAttr}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svgInner}</svg>
            <span>${label}</span>
          </button>`;
      };

      stageEl.innerHTML = `
        <div class="sm-split-layout">
          <div class="sm-feed-panel">
            <div class="sm-profile-header">
              <div class="sm-avatar-ring">
                ${client.avatar ? `<img src="${escapeHtml(client.avatar)}" alt="${escapeHtml(client.label)}" />` : ""}
              </div>
              <div class="sm-profile-info">
                <h3 class="sm-profile-handle">${escapeHtml(client.handle)}</h3>
                <div class="sm-profile-stats">${statsHtml}</div>
              </div>
            </div>

            <div class="sm-feed-tabs" role="tablist" aria-label="Categorias do perfil">
              ${feedTabButton("posts", "Publicações", `<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>`, client.posts.length)}
              ${feedTabButton("reels", "Reels", `<rect x="3" y="3" width="18" height="18" rx="4"/><polygon points="10 8.5 16 12 10 15.5 10 8.5"/>`, client.reels.length)}
              ${feedTabButton("marcados", "Marcados", `<rect x="3" y="5" width="18" height="16" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M7.5 18a5.2 5.2 0 0 1 9 0"/>`, client.marcados.length)}
            </div>

            <div class="sm-feed-grid" id="sm-feed-grid" role="tabpanel" aria-labelledby="sm-tab-posts"></div>
            <div class="sm-expand-wrap" id="sm-expand-wrap"></div>
          </div>

          <div class="sm-phone-panel">
            <div class="sm-phone-wrap">
              <div class="silver-phone-chassis">
                <div class="silver-phone-bezel">
                  <div class="silver-phone-island" aria-hidden="true"></div>
                  <div class="silver-phone-screen">
                    <div class="sm-phone-header">
                      <div class="sm-phone-author">
                        ${client.avatar ? `<img src="${escapeHtml(client.avatar)}" alt="" class="sm-phone-avatar" />` : ""}
                        <div class="sm-phone-meta">
                          <strong>${escapeHtml(client.handle)}</strong>
                          ${client.subtitle ? `<span>${escapeHtml(client.subtitle)}</span>` : ""}
                        </div>
                      </div>
                      <span class="sm-phone-more" aria-hidden="true">•••</span>
                    </div>

                    <div class="sm-phone-carousel" id="sm-phone-carousel" tabindex="0" aria-label="Carrossel de publicações de ${escapeHtml(client.label)}">
                      <div class="sm-phone-track" id="sm-phone-track"></div>
                      <span class="sm-slide-badge" id="sm-slide-badge"></span>
                      <button type="button" class="sm-phone-arrow prev" id="sm-arrow-prev" aria-label="Publicação anterior">‹</button>
                      <button type="button" class="sm-phone-arrow next" id="sm-arrow-next" aria-label="Próxima publicação">›</button>
                    </div>

                    <div class="sm-phone-bars" id="sm-phone-bars" aria-hidden="true"></div>

                    <div class="sm-phone-footer">
                      <div class="sm-phone-actions">
                        <div class="sm-phone-actions-left">
                          <button type="button" class="sm-icon-btn is-liked" id="sm-like-btn" aria-label="Curtir publicação" aria-pressed="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                            </svg>
                          </button>
                          <span class="sm-icon-btn" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                            </svg>
                          </span>
                          <span class="sm-icon-btn" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                              <line x1="22" y1="2" x2="11" y2="13"/>
                              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                            </svg>
                          </span>
                        </div>
                        <span class="sm-icon-btn" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                          </svg>
                        </span>
                      </div>
                      <p class="sm-phone-caption" id="sm-phone-caption"></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <span class="sm-phone-hint">Clique no feed para ver no celular ou na tela para ampliar</span>
          </div>
        </div>
      `;

      const gridEl = stageEl.querySelector("#sm-feed-grid");
      const expandWrapEl = stageEl.querySelector("#sm-expand-wrap");
      const carouselEl = stageEl.querySelector("#sm-phone-carousel");
      const trackEl = stageEl.querySelector("#sm-phone-track");
      const badgeEl = stageEl.querySelector("#sm-slide-badge");
      const barsEl = stageEl.querySelector("#sm-phone-bars");
      const captionEl = stageEl.querySelector("#sm-phone-caption");
      const prevBtn = stageEl.querySelector("#sm-arrow-prev");
      const nextBtn = stageEl.querySelector("#sm-arrow-next");
      const likeBtn = stageEl.querySelector("#sm-like-btn");

      const updateActiveSlide = (idx) => {
        const items = getActiveItems();
        if (!items.length) {
          if (trackEl) trackEl.style.transform = "translate3d(0, 0, 0)";
          if (badgeEl) {
            badgeEl.textContent = "";
            badgeEl.style.display = "none";
          }
          if (captionEl) captionEl.textContent = "";
          if (prevBtn) prevBtn.style.display = "none";
          if (nextBtn) nextBtn.style.display = "none";
          return;
        }

        currentSlide = (idx + items.length) % items.length;

        if (trackEl) {
          trackEl.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
        }
        if (badgeEl) {
          badgeEl.textContent = items.length > 1 ? `${pad2(currentSlide + 1)} / ${pad2(items.length)}` : "";
          badgeEl.style.display = items.length > 1 ? "" : "none";
        }
        if (barsEl) {
          barsEl.querySelectorAll(".sm-phone-bar").forEach((bar, bIdx) => {
            bar.classList.toggle("is-active", bIdx === currentSlide);
          });
        }
        if (gridEl) {
          gridEl.querySelectorAll(".sm-grid-item").forEach((tile, gIdx) => {
            const isActive = gIdx === currentSlide;
            tile.classList.toggle("is-active", isActive);
            tile.classList.toggle("is-dimmed", !isActive);
          });
        }
        if (captionEl) {
          const item = items[currentSlide];
          const text = item.caption || item.title;
          captionEl.innerHTML = `<strong>${escapeHtml(client.handle)}</strong> ${escapeHtml(text)}`;
        }
      };

      const startAutoPlay = () => {
        stopAutoPlay();
        const items = getActiveItems();
        if (items.length <= 1 || prefersReducedMotion() || document.hidden) return;
        slideTimer = window.setInterval(() => {
          if (isPaused || document.hidden) return;
          const visibleLimit = isFeedExpanded
            ? items.length
            : Math.min(items.length, INITIAL_FEED_LIMIT);
          if (!isFeedExpanded && items.length > INITIAL_FEED_LIMIT && currentSlide < INITIAL_FEED_LIMIT) {
            updateActiveSlide((currentSlide + 1) % visibleLimit);
          } else {
            updateActiveSlide(currentSlide + 1);
          }
        }, 3600);
      };

      activeStartAutoPlay = startAutoPlay;

      const renderExpandControl = (totalCount) => {
        if (!expandWrapEl) return;
        const hiddenCount = totalCount - INITIAL_FEED_LIMIT;
        if (hiddenCount <= 0) {
          expandWrapEl.innerHTML = "";
          return;
        }

        expandWrapEl.innerHTML = `
          <button
            type="button"
            class="sm-expand-btn"
            id="sm-expand-btn"
            aria-expanded="${String(isFeedExpanded)}"
            aria-controls="sm-feed-grid"
          >
            <span class="sm-expand-label">${isFeedExpanded ? "Recolher feed" : `Ver mais publicações (+${hiddenCount})`}</span>
            <svg class="sm-expand-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
        `;

        const btn = expandWrapEl.querySelector("#sm-expand-btn");
        const labelSpan = btn?.querySelector(".sm-expand-label");

        btn?.addEventListener("click", () => {
          isFeedExpanded = !isFeedExpanded;
          btn.setAttribute("aria-expanded", String(isFeedExpanded));
          if (labelSpan) {
            labelSpan.textContent = isFeedExpanded
              ? "Recolher feed"
              : `Ver mais publicações (+${hiddenCount})`;
          }

          if (gridEl) {
            gridEl.querySelectorAll(".sm-grid-item").forEach((tile, idx) => {
              if (idx < INITIAL_FEED_LIMIT) return;
              if (isFeedExpanded) {
                tile.classList.remove("is-extra-hidden");
                tile.classList.add("is-revealed-extra");
                tile.style.animationDelay = `${Math.min((idx - INITIAL_FEED_LIMIT) * 35, 240)}ms`;
              } else {
                tile.classList.add("is-extra-hidden");
                tile.classList.remove("is-revealed-extra");
                tile.style.animationDelay = "";
              }
            });
          }

          if (!isFeedExpanded && currentSlide >= INITIAL_FEED_LIMIT) {
            updateActiveSlide(0);
          }

          if (!isFeedExpanded && gridEl && gridEl.getBoundingClientRect().top < 0) {
            document.getElementById("social-media")?.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start",
            });
          }

          startAutoPlay();
        });
      };

      const rebuildCollection = () => {
        const items = getActiveItems();
        currentSlide = 0;
        isFeedExpanded = false;

        if (!items.length) {
          stopAutoPlay();
          if (gridEl) {
            gridEl.innerHTML = `
              <div class="sm-feed-empty">
                Nenhuma publicação carregada para <strong>${escapeHtml(client.label)}</strong>.
                Abra o Console do navegador (F12) para ver as chaves encontradas no <code>trabalhos.js</code>.
              </div>`;
          }
          if (expandWrapEl) expandWrapEl.innerHTML = "";
          if (trackEl) {
            trackEl.innerHTML = `<div class="sm-phone-empty">Sem publicações para exibir.</div>`;
          }
          if (barsEl) {
            barsEl.innerHTML = "";
            barsEl.style.display = "none";
          }
          updateActiveSlide(0);
          return;
        }

        const lightboxPool = items.map((p) => ({
          src: p.src,
          title: `${client.label} — ${p.title}`,
        }));

        if (gridEl) {
          gridEl.innerHTML = items
            .map((post, idx) => {
              const hiddenClass = idx >= INITIAL_FEED_LIMIT ? " is-extra-hidden" : "";
              const activeClass = idx === 0 ? " is-active" : " is-dimmed";
              return `
                <button
                  type="button"
                  class="sm-grid-item${activeClass}${hiddenClass}"
                  data-grid-idx="${idx}"
                  aria-label="Mostrar ${escapeHtml(post.title)} no telefone"
                >
                  <img src="${escapeHtml(post.src)}" alt="${escapeHtml(post.title)}" loading="lazy" />
                </button>`;
            })
            .join("");

          gridEl.querySelectorAll(".sm-grid-item").forEach((tile) => {
            tile.addEventListener("click", () => {
              const targetIdx = parseInt(tile.dataset.gridIdx || "0", 10) || 0;
              updateActiveSlide(targetIdx);
              startAutoPlay();
            });
          });
        }

        renderExpandControl(items.length);

        if (trackEl) {
          trackEl.innerHTML = items
            .map(
              (post, idx) => `
                <button
                  type="button"
                  class="sm-phone-slide"
                  data-slide-idx="${idx}"
                  aria-label="Ampliar ${escapeHtml(post.title)}"
                >
                  <img src="${escapeHtml(post.src)}" alt="${escapeHtml(post.title)}" loading="${idx === 0 ? "eager" : "lazy"}" />
                </button>`
            )
            .join("");

          trackEl.querySelectorAll(".sm-phone-slide").forEach((slide) => {
            slide.addEventListener("click", () => {
              const targetIdx = parseInt(slide.dataset.slideIdx || "0", 10) || 0;
              openLightbox(lightboxPool, targetIdx, client.label, slide);
            });
          });
        }

        if (barsEl) {
          if (items.length > 1 && items.length <= 12) {
            barsEl.innerHTML = items
              .map(
                (_, idx) =>
                  `<button type="button" class="sm-phone-bar${idx === 0 ? " is-active" : ""}" data-bar-idx="${idx}" aria-label="Ir para imagem ${idx + 1}"></button>`
              )
              .join("");
            barsEl.style.display = "";
            barsEl.querySelectorAll(".sm-phone-bar").forEach((bar) => {
              bar.addEventListener("click", () => {
                updateActiveSlide(parseInt(bar.dataset.barIdx || "0", 10) || 0);
                startAutoPlay();
              });
            });
          } else {
            barsEl.innerHTML = "";
            barsEl.style.display = "none";
          }
        }

        if (prevBtn) prevBtn.style.display = items.length > 1 ? "" : "none";
        if (nextBtn) nextBtn.style.display = items.length > 1 ? "" : "none";

        updateActiveSlide(0);
        startAutoPlay();
      };

      stageEl.querySelectorAll(".sm-feed-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          if (tab.disabled) return;
          activeCollectionKey = tab.dataset.feedTab || "posts";
          stageEl.querySelectorAll(".sm-feed-tab").forEach((t) => {
            const isActive = t === tab;
            t.classList.toggle("is-active", isActive);
            t.setAttribute("aria-selected", String(isActive));
          });
          gridEl?.setAttribute("aria-labelledby", tab.id);
          rebuildCollection();
        });
      });

      prevBtn?.addEventListener("click", (event) => {
        event.stopPropagation();
        updateActiveSlide(currentSlide - 1);
        startAutoPlay();
      });

      nextBtn?.addEventListener("click", (event) => {
        event.stopPropagation();
        updateActiveSlide(currentSlide + 1);
        startAutoPlay();
      });

      likeBtn?.addEventListener("click", () => {
        const liked = likeBtn.classList.toggle("is-liked");
        likeBtn.setAttribute("aria-pressed", String(liked));
      });

      if (carouselEl) {
        carouselEl.addEventListener("mouseenter", () => { isPaused = true; });
        carouselEl.addEventListener("mouseleave", () => { isPaused = false; });
        carouselEl.addEventListener("focusin", () => { isPaused = true; });
        carouselEl.addEventListener("focusout", () => { isPaused = false; });

        carouselEl.addEventListener("keydown", (event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            updateActiveSlide(currentSlide - 1);
            startAutoPlay();
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            updateActiveSlide(currentSlide + 1);
            startAutoPlay();
          }
        });

        let touchStartX = 0;
        let touchStartY = 0;
        carouselEl.addEventListener(
          "touchstart",
          (e) => {
            if (!e.touches.length) return;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            isPaused = true;
          },
          { passive: true }
        );

        carouselEl.addEventListener(
          "touchend",
          (e) => {
            if (e.changedTouches.length) {
              const dx = e.changedTouches[0].clientX - touchStartX;
              const dy = e.changedTouches[0].clientY - touchStartY;
              if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
                updateActiveSlide(currentSlide + (dx < 0 ? 1 : -1));
                startAutoPlay();
              }
            }
            isPaused = false;
          },
          { passive: true }
        );
      }

      rebuildCollection();
    };

    if (tabsEl) {
      if (clients.length > 1) {
        tabsEl.innerHTML = clients
          .map(
            (c, idx) =>
              `<button type="button" class="pdf-volume-btn${idx === 0 ? " is-active" : ""}" aria-pressed="${String(idx === 0)}" data-client-idx="${idx}">${escapeHtml(c.label)}</button>`
          )
          .join("");
        tabsEl.addEventListener("click", (event) => {
          const btn = event.target.closest("[data-client-idx]");
          if (!btn) return;
          renderClient(parseInt(btn.dataset.clientIdx || "0", 10) || 0);
        });
      } else {
        tabsEl.innerHTML = "";
      }
    }

    renderClient(0);
  }

  /* ------------------------------------------------------------------------
     13. DESTAQUES — Slideshow automático com dados reais das 4 seções
     ------------------------------------------------------------------------ */
  function dedupeImageUrls(items) {
    const seen = new Set();
    const out = [];
    asArray(items).forEach((entry) => {
      const src = typeof entry === "string" ? entry.trim() : resolveSrc(entry);
      if (!src || seen.has(src)) return;
      seen.add(src);
      out.push({
        src,
        title: typeof entry === "string" ? "Destaque do portfólio" : resolveTitle(entry, "Destaque"),
      });
    });
    return out;
  }

  function getHighlightPool(key) {
    const portfolio = window.TRABALHOS_PORTFOLIO || {};

    if (key === "diagramacao") {
      return dedupeImageUrls([
        ...asArray(portfolio.diagramacao),
        ...asArray(portfolio.cartilhasSaude),
        ...asArray(window.CARTILHAS_DATA),
      ]);
    }

    if (key === "goGrow") {
      const goMidia = portfolio.goMidia || {};
      return dedupeImageUrls([
        ...asArray(goMidia.pecas),
        ...asArray(goMidia.bannersVerticais),
        ...buildGoGrowCollection(),
        ...asArray(goMidia.extrasLightbox),
      ]);
    }

    if (key === "socialMedia") {
      const clients = normalizeSocialClients();
      const interleaved = [];
      const maxLen = clients.reduce((m, c) => Math.max(m, c.posts.length), 0);
      for (let i = 0; i < maxLen; i++) {
        clients.forEach((c) => {
          if (c.posts[i]) interleaved.push(c.posts[i]);
        });
      }
      return dedupeImageUrls(interleaved);
    }

    if (key === "nava") {
      const editions = getNavaEditions();
      const covers = editions.map((ed) => ({ src: ed.cover, title: ed.label })).filter((e) => e.src);
      if (covers.length >= 2) return dedupeImageUrls(covers);
      return dedupeImageUrls(editions.flatMap((ed) => ed.pages || []));
    }

    return [];
  }

  function populateHighlightScreen(screen, items) {
    if (!screen || !items.length || screen.querySelectorAll("img").length > 0) return false;

    screen.innerHTML = items
      .slice(0, 12)
      .map(
        (it, idx) =>
          `<img src="${escapeHtml(it.src)}" alt="${escapeHtml(it.title)}" class="${idx === 0 ? "is-active" : ""}" loading="lazy" />`
      )
      .join("");

    screen.querySelectorAll("img").forEach((img) => {
      img.addEventListener("load", () => {
        if (img.naturalHeight > 0 && img.naturalWidth / img.naturalHeight > 1.3) {
          img.classList.add("is-landscape");
        }
      });
      img.addEventListener("error", () => {
        const wasActive = img.classList.contains("is-active");
        img.remove();
        if (wasActive) {
          const first = screen.querySelector("img");
          if (first) first.classList.add("is-active");
        }
      });
    });

    return true;
  }

  function initDestaquesSlideshow() {
    const screens = Array.from(document.querySelectorAll(".js-highlight-slideshow"));
    if (!screens.length) return;

    const startRotation = (screen, cardIdx) => {
      if (screen.dataset.highlightInit === "1") return;
      screen.dataset.highlightInit = "1";

      const card = screen.closest(".destaque-object");
      let paused = false;
      let timer = null;

      const step = () => {
        if (document.hidden || paused || prefersReducedMotion()) return;
        const imgs = Array.from(screen.querySelectorAll("img"));
        if (imgs.length <= 1) return;
        let activeIdx = imgs.findIndex((img) => img.classList.contains("is-active"));
        if (activeIdx < 0) activeIdx = 0;
        const nextIdx = (activeIdx + 1) % imgs.length;
        imgs.forEach((img, idx) => img.classList.toggle("is-active", idx === nextIdx));
      };

      const start = () => {
        if (timer || prefersReducedMotion() || document.hidden) return;
        timer = window.setInterval(step, 3800);
      };
      const stop = () => {
        if (!timer) return;
        clearInterval(timer);
        timer = null;
      };

      card?.addEventListener("mouseenter", () => { paused = true; });
      card?.addEventListener("mouseleave", () => { paused = false; });
      card?.addEventListener("focusin", () => { paused = true; });
      card?.addEventListener("focusout", () => { paused = false; });
      document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

      window.setTimeout(start, cardIdx * 850);
    };

    screens.forEach((screen, idx) => {
      const key = screen.dataset.highlight || "";
      populateHighlightScreen(screen, getHighlightPool(key));
      startRotation(screen, idx);
    });

    // Rede de segurança após load caso algum dataset tenha estrutura diferente
    window.addEventListener("load", () => {
      const domFallbacks = {
        diagramacao: "#guias-book-spread img",
        goGrow: "#gogrow-gallery img",
        socialMedia: "#sm-feed-grid img, .sm-grid-item img",
        nava: "#nava-covers-slideshow img, #nava-inline-marquee img",
      };
      screens.forEach((screen) => {
        if (screen.querySelectorAll("img").length > 0) return;
        const sel = domFallbacks[screen.dataset.highlight || ""];
        if (!sel) return;
        const found = Array.from(document.querySelectorAll(sel))
          .map((img) => ({ src: img.currentSrc || img.getAttribute("src") || "", title: img.alt || "Destaque" }))
          .filter((it) => Boolean(it.src));
        populateHighlightScreen(screen, dedupeImageUrls(found));
      });
    });
  }

  /* Exportação para livro-e-tcc.js */
  Object.assign(ctx, {
    initNavaShowcase,
    removeObsoleteCartilhasGallery,
    initDiagramacao,
    initEventos,
    initGoMidia,
    initGoGrowTabs,
    initSocialMedia,
    initDestaquesSlideshow,
  });
})();