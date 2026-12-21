(() => {
  /* ========================================================================
     1. TABLET DA REVISTA NAVA — HOMOGRAFIA PROJETIVA (MATRIX3D) + ?calibrar=1
     ======================================================================== */
  const NAVA_TABLET_CORNERS = [
    [0.205, 0.296],
    [0.611, 0.229],
    [0.824, 0.663],
    [0.405, 0.763],
  ];

  const SCREEN_BASE_W = 300;
  const SCREEN_BASE_H = 420;

  function computeMatrix3d(cornersPx, w, h) {
    const [p0, p1, p2, p3] = cornersPx;
    const x0 = p0[0], y0 = p0[1];
    const x1 = p1[0], y1 = p1[1];
    const x2 = p2[0], y2 = p2[1];
    const x3 = p3[0], y3 = p3[1];

    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const dy3 = y0 - y1 + y2 - y3;

    const det = dx1 * dy2 - dx2 * dy1;
    let g = 0;
    let hh = 0;
    if (Math.abs(det) > 1e-6 && (Math.abs(dx3) > 1e-6 || Math.abs(dy3) > 1e-6)) {
      g = (dx3 * dy2 - dx2 * dy3) / det;
      hh = (dx1 * dy3 - dx3 * dy1) / det;
    }

    const a = (x1 - x0 + g * x1) / w;
    const d = (y1 - y0 + g * y1) / w;
    const gp = g / w;

    const b = (x3 - x0 + hh * x3) / h;
    const e = (y3 - y0 + hh * y3) / h;
    const hp = hh / h;

    const c = x0;
    const f = y0;

    const nums = [a, d, 0, gp, b, e, 0, hp, 0, 0, 1, 0, c, f, 0, 1];
    if (!nums.every(Number.isFinite)) return null;

    return (
      "matrix3d(" +
      [
        a.toFixed(8), d.toFixed(8), "0", gp.toFixed(8),
        b.toFixed(8), e.toFixed(8), "0", hp.toFixed(8),
        "0", "0", "1", "0",
        c.toFixed(4), f.toFixed(4), "0", "1",
      ].join(", ") +
      ")"
    );
  }

  function initNavaTabletFit() {
    const container = document.getElementById("nava-exhibition-tablet");
    const screen = document.getElementById("nava-covers-slideshow");
    const baseImg = container ? container.querySelector(".biscuit-tablet-base") : null;
    if (!container || !screen || !baseImg) {
      console.warn("[portfolio-fixes] Elementos do tablet NAVA não encontrados.");
      return;
    }

    const corners = NAVA_TABLET_CORNERS.map((p) => [p[0], p[1]]);
    const isCalibrating = new URLSearchParams(window.location.search).has("calibrar");

    function applyTransform() {
      const w = baseImg.offsetWidth;
      const h = baseImg.offsetHeight;
      if (!w || !h) return;

      const ox = baseImg.offsetLeft || 0;
      const oy = baseImg.offsetTop || 0;
      const ptsPx = corners.map(([u, v]) => [ox + u * w, oy + v * h]);
      const matrix = computeMatrix3d(ptsPx, SCREEN_BASE_W, SCREEN_BASE_H);
      if (!matrix) return;

      screen.style.setProperty("width", `${SCREEN_BASE_W}px`, "important");
      screen.style.setProperty("height", `${SCREEN_BASE_H}px`, "important");
      screen.style.setProperty("max-width", "none", "important");
      screen.style.setProperty("max-height", "none", "important");
      screen.style.setProperty("transform-origin", "0 0", "important");
      screen.style.setProperty("transform", matrix, "important");
    }

    if (baseImg.complete && baseImg.naturalWidth > 0) {
      applyTransform();
    } else {
      baseImg.addEventListener("load", applyTransform, { once: true });
    }

    window.addEventListener("load", applyTransform);
    setTimeout(applyTransform, 250);
    setTimeout(applyTransform, 800);

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(applyTransform);
      ro.observe(container);
      ro.observe(baseImg);
    } else {
      window.addEventListener("resize", applyTransform);
    }

    if (!isCalibrating) return;

    container.classList.add("is-calibrating");
    container.addEventListener("click", (e) => e.stopPropagation(), true);

    const labels = ["TL", "TR", "BR", "BL"];
    const handles = corners.map(([u, v], idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "nava-calib-handle";
      dot.dataset.label = labels[idx];
      dot.style.left = `${u * 100}%`;
      dot.style.top = `${v * 100}%`;
      container.appendChild(dot);
      return dot;
    });

    const panel = document.createElement("div");
    panel.className = "nava-calib-panel";
    panel.innerHTML = `
      <strong>Calibrar tela do tablet NAVA</strong>
      <div>Arraste os 4 pontos (TL, TR, BR, BL) até os cantos internos da moldura cinza.</div>
      <pre id="nava-calib-output"></pre>
      <button type="button" id="nava-calib-copy">Copiar coordenadas</button>
      <button type="button" id="nava-calib-reset">Resetar</button>
    `;
    document.body.appendChild(panel);

    const output = panel.querySelector("#nava-calib-output");
    const renderOutput = () => {
      const formatted = corners
        .map(([u, v]) => `  [${u.toFixed(3)}, ${v.toFixed(3)}],`)
        .join("\n");
      output.textContent = `const NAVA_TABLET_CORNERS = [\n${formatted}\n];`;
    };
    renderOutput();

    let activeIdx = -1;
    handles.forEach((dot, idx) => {
      dot.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        activeIdx = idx;
        dot.setPointerCapture(e.pointerId);
      });

      dot.addEventListener("pointermove", (e) => {
        if (activeIdx !== idx) return;
        const rect = baseImg.getBoundingClientRect();
        const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        corners[idx] = [u, v];
        dot.style.left = `${u * 100}%`;
        dot.style.top = `${v * 100}%`;
        applyTransform();
        renderOutput();
      });

      dot.addEventListener("pointerup", () => {
        activeIdx = -1;
      });
    });

    panel.querySelector("#nava-calib-copy").addEventListener("click", () => {
      const copyBtn = panel.querySelector("#nava-calib-copy");
      navigator.clipboard?.writeText(output.textContent);
      copyBtn.textContent = "Copiado!";
      setTimeout(() => {
        copyBtn.textContent = "Copiar coordenadas";
      }, 1600);
    });

    panel.querySelector("#nava-calib-reset").addEventListener("click", () => {
      NAVA_TABLET_CORNERS.forEach(([u, v], i) => {
        corners[i] = [u, v];
        handles[i].style.left = `${u * 100}%`;
        handles[i].style.top = `${v * 100}%`;
      });
      applyTransform();
      renderOutput();
    });
  }

  /* ========================================================================
     2. CARTILHAS — LIVRO ABERTO COM ANIMAÇÃO 3D DE VIRAR PÁGINA
     ======================================================================== */
  const CARTILHAS_BOOKS = [
    {
      label: "Sono do Idoso",
      title: "Manual de Higiene do Sono do Idoso",
      pdf: "assets/pdfs/cartilha-sono-do-idoso.pdf",
      cover: "assets/trabalhos/cartilhas/cartilha-sono-do-idoso-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/cartilha-sono-do-idoso-p2.webp",
      summary:
        "Cartilha educativa ilustrada com capítulos curtos, tipografia de alto conforto visual e orientações práticas para rotina de sono na terceira idade.",
      topics: [
        ["Formato", "Guia educativo PDF"],
        ["Foco", "Legibilidade & acessibilidade"],
        ["Estrutura", "Capítulos temáticos"],
      ],
    },
    {
      label: "Águas Saborizadas",
      title: "Cartilha Águas Saborizadas",
      pdf: "assets/pdfs/cartilha-aguas-saborizadas.pdf",
      cover: "assets/trabalhos/cartilhas/cartilha-aguas-saborizadas-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/cartilha-aguas-saborizadas-p2.webp",
      summary:
        "Receitas ilustradas de hidratação natural com hierarquia clara entre ingredientes, preparo e dicas de conservação.",
      topics: [
        ["Formato", "Cartilha ilustrada"],
        ["Foco", "Comunicação nutricional"],
        ["Uso", "Impressão & leitura digital"],
      ],
    },
    {
      label: "Incontinência",
      title: "Cartilha Incontinência Urinária",
      pdf: "assets/pdfs/cartilha-incontinencia-urinaria.pdf",
      cover: "assets/trabalhos/cartilhas/cartilha-incontinencia-urinaria-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/cartilha-incontinencia-urinaria-p2.webp",
      summary:
        "Material informativo pensado para explicar prevenção e cuidados de forma acolhedora, direta e livre de jargão técnico excessivo.",
      topics: [
        ["Formato", "Guia de orientação"],
        ["Foco", "Tom acolhedor & clareza"],
        ["Direção", "Saúde pública"],
      ],
    },
    {
      label: "Medicamentos",
      title: "Organização de Medicamentos",
      pdf: "assets/pdfs/cartilha-organizacao-medicamentos.pdf",
      cover: "assets/trabalhos/cartilhas/cartilha-organizacao-medicamentos-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/cartilha-organizacao-medicamentos-p2.webp",
      summary:
        "Organização visual por horários e cores para facilitar a rotina diária de pacientes e cuidadores.",
      topics: [
        ["Formato", "Manual prático"],
        ["Foco", "Hierarquia de informação"],
        ["Aplicação", "Uso doméstico"],
      ],
    },
    {
      label: "Glicemia",
      title: "Controle de Glicemia",
      pdf: "assets/pdfs/controle-de-glicemia.pdf",
      cover: "assets/trabalhos/cartilhas/controle-de-glicemia-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/controle-de-glicemia-p2.webp",
      summary:
        "Ficha e cartilha de acompanhamento glicêmico com grade limpa para preenchimento e consulta rápida.",
      topics: [
        ["Formato", "Diário de acompanhamento"],
        ["Foco", "Preenchimento legível"],
        ["Saída", "PDF pronto para impressão"],
      ],
    },
    {
      label: "Diário da Bexiga",
      title: "Diário da Bexiga",
      pdf: "assets/pdfs/diario-da-bexiga.pdf",
      cover: "assets/trabalhos/cartilhas/diario-da-bexiga-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/diario-da-bexiga-p2.webp",
      summary:
        "Material de registro clínico simplificado com tabelas arejadas para facilitar anotações contínuas.",
      topics: [
        ["Formato", "Tabela educativa"],
        ["Foco", "Espaço de escrita"],
        ["Público", "Pacientes & clínicas"],
      ],
    },
    {
      label: "MRPA",
      title: "Monitorização Residencial (MRPA)",
      pdf: "assets/pdfs/mrpa.pdf",
      cover: "assets/trabalhos/cartilhas/mrpa-p1.webp",
      rightImg: "assets/trabalhos/cartilhas/mrpa-p2.webp",
      summary:
        "Protocolo visual de aferição residencial da pressão arterial com passo a passo e área estruturada de anotação.",
      topics: [
        ["Formato", "Guia + planilha PDF"],
        ["Foco", "Instrução passo a passo"],
        ["Clínica", "Monitoramento diário"],
      ],
    },
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildEditorialPageHTML(book, side, idx) {
    if (side === "left") {
      return `
        <div class="book-page-editorial">
          <div>
            <span class="book-ed-kicker">Caderno 0${idx + 1} • Design Informativo</span>
            <h3 class="book-ed-title">${escapeHtml(book.title)}</h3>
            <p class="book-ed-body">Projeto editorial criado com foco em leitura confortável, respiro visual e organização intuitiva para pacientes e cuidadores.</p>
          </div>
          <div class="book-ed-folio">
            <span>Bruna Labanca</span>
            <span>Capa • PDF</span>
          </div>
        </div>`;
    }

    const listItems = book.topics
      .map(([k, v]) => `<li><span>${escapeHtml(k)}</span><span>${escapeHtml(v)}</span></li>`)
      .join("");

    return `
      <div class="book-page-editorial">
        <div>
          <span class="book-ed-kicker">Sumário &amp; Conceito</span>
          <h3 class="book-ed-title">Sobre a publicação</h3>
          <p class="book-ed-body">${escapeHtml(book.summary)}</p>
          <ul class="book-ed-list">${listItems}</ul>
        </div>
        <div class="book-ed-folio">
          <span>${escapeHtml(book.label)}</span>
          <span>Pág. 02</span>
        </div>
      </div>`;
  }

  function resolvePageHTML(src, alt, fallbackHTML) {
    return new Promise((resolve) => {
      const img = new Image();
      let settled = false;
      const imgTag = `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" class="book-page-img">`;

      const finish = (html) => {
        if (settled) return;
        settled = true;
        resolve(html);
      };

      img.onload = () => finish(imgTag);
      img.onerror = () => finish(fallbackHTML);
      img.src = src;

      if (img.complete) {
        finish(img.naturalWidth > 0 ? imgTag : fallbackHTML);
      }

      setTimeout(() => finish(imgTag), 700);
    });
  }

  function attachPageFallback(container, fallbackHTML) {
    const img = container.querySelector("img.book-page-img");
    if (!img) return;
    img.addEventListener(
      "error",
      () => {
        container.innerHTML = fallbackHTML;
      },
      { once: true }
    );
  }

  function initCartilhasBook() {
    const tabsEl = document.getElementById("cartilhas-book-tabs");
    const leftPage = document.getElementById("cartilha-page-left");
    const rightPage = document.getElementById("cartilha-page-right");
    const prevBtn = document.getElementById("cartilha-prev");
    const nextBtn = document.getElementById("cartilha-next");
    const counter = document.getElementById("cartilha-book-counter");
    const openPdfBtn = document.getElementById("cartilha-open-current-pdf");
    const stack = leftPage ? leftPage.closest(".book-pages-stack") : null;

    if (!tabsEl || !leftPage || !rightPage || !stack) {
      console.warn("[portfolio-fixes] Elementos do livro de cartilhas não encontrados.");
      return;
    }

    let currentIdx = 0;
    let requestToken = 0;
    let flipTimer = null;
    let activeCleanup = null;

    function finishActiveFlip(forceBoth = false) {
      if (flipTimer) {
        clearTimeout(flipTimer);
        flipTimer = null;
      }
      if (activeCleanup) {
        const cleanup = activeCleanup;
        activeCleanup = null;
        cleanup(forceBoth);
      }
    }

   function openBookPdf(book, idx = currentIdx, openerEl = openPdfBtn) {
      if (typeof window.openPdfModal === "function") {
        const entries = CARTILHAS_BOOKS.map((item) => `${item.label}|${item.pdf}`);
        window.openPdfModal(book.title, entries, idx, openerEl || null);
        return;
      }

      const pdfModal = document.getElementById("pdf-modal");
      const iframe = document.getElementById("pdf-iframe");
      const titleEl = document.getElementById("pdf-modal-title");
      const extLink = document.getElementById("pdf-external-link");
      const volTabs = document.getElementById("pdf-volume-tabs");

      if (!pdfModal || !iframe) {
        window.open(book.pdf, "_blank", "noopener,noreferrer");
        return;
      }

      if (titleEl) titleEl.textContent = book.title;
      if (volTabs) volTabs.innerHTML = "";
      iframe.src = book.pdf;
      if (extLink) extLink.href = book.pdf;
      pdfModal.classList.add("is-open");
      pdfModal.setAttribute("aria-hidden", "false");
    }

    function updateChrome(idx) {
      const book = CARTILHAS_BOOKS[idx];
      tabsEl.querySelectorAll("button").forEach((btn, i) => {
        btn.classList.toggle("is-active", i === idx);
        btn.setAttribute("aria-selected", i === idx ? "true" : "false");
      });
      if (counter) {
        counter.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(
          CARTILHAS_BOOKS.length
        ).padStart(2, "0")} — ${book.label}`;
      }
    }

    async function render(idx, options = {}) {
      const animate = options.animate !== false;
      const direction = options.direction || null;
      const targetIdx = (idx + CARTILHAS_BOOKS.length) % CARTILHAS_BOOKS.length;
      if (animate && targetIdx === currentIdx) return;

      finishActiveFlip(true);

      const dir = direction || (targetIdx >= currentIdx ? "next" : "prev");
      const oldLeftHTML = leftPage.innerHTML;
      const oldRightHTML = rightPage.innerHTML;

      currentIdx = targetIdx;
      updateChrome(currentIdx);

      const myToken = ++requestToken;
      const book = CARTILHAS_BOOKS[currentIdx];
      const leftFallback = buildEditorialPageHTML(book, "left", currentIdx);
      const rightFallback = buildEditorialPageHTML(book, "right", currentIdx);

      const [newLeftHTML, newRightHTML] = await Promise.all([
        resolvePageHTML(book.cover, book.title, leftFallback),
        resolvePageHTML(book.rightImg, `Páginas internas — ${book.title}`, rightFallback),
      ]);

      if (myToken !== requestToken) return;

      const isStacked = window.matchMedia("(max-width: 980px)").matches;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!animate || !oldLeftHTML || isStacked || reduceMotion) {
        leftPage.innerHTML = newLeftHTML;
        rightPage.innerHTML = newRightHTML;
        attachPageFallback(leftPage, leftFallback);
        attachPageFallback(rightPage, rightFallback);

        if (animate && isStacked && !reduceMotion) {
          stack.classList.remove("is-fade-swap");
          void stack.offsetWidth;
          stack.classList.add("is-fade-swap");
        }
        return;
      }

      const leaf = document.createElement("div");
      leaf.className = `book-turn-leaf ${dir === "next" ? "is-next" : "is-prev"}`;
      leaf.setAttribute("aria-hidden", "true");

      const front = document.createElement("div");
      front.className = "book-turn-face book-turn-face-front";
      const back = document.createElement("div");
      back.className = "book-turn-face book-turn-face-back";

      const rightShadow = document.createElement("div");
      const leftShadow = document.createElement("div");

      if (dir === "next") {
        front.innerHTML = oldRightHTML;
        back.innerHTML = newLeftHTML;
        rightPage.innerHTML = newRightHTML;
        attachPageFallback(rightPage, rightFallback);
        rightShadow.className = "book-turn-shadow is-right anim-out";
        leftShadow.className = "book-turn-shadow is-left anim-in";
      } else {
        front.innerHTML = oldLeftHTML;
        back.innerHTML = newRightHTML;
        leftPage.innerHTML = newLeftHTML;
        attachPageFallback(leftPage, leftFallback);
        leftShadow.className = "book-turn-shadow is-left anim-out";
        rightShadow.className = "book-turn-shadow is-right anim-in";
      }

      attachPageFallback(front, "");
      attachPageFallback(back, dir === "next" ? leftFallback : rightFallback);

      leaf.append(front, back);
      stack.append(leftShadow, rightShadow, leaf);

      activeCleanup = (forceBoth) => {
        if (forceBoth || dir === "next") {
          leftPage.innerHTML = newLeftHTML;
          attachPageFallback(leftPage, leftFallback);
        }
        if (forceBoth || dir === "prev") {
          rightPage.innerHTML = newRightHTML;
          attachPageFallback(rightPage, rightFallback);
        }
        leaf.remove();
        leftShadow.remove();
        rightShadow.remove();
      };

      const done = () => finishActiveFlip(false);
      leaf.addEventListener("animationend", done, { once: true });
      flipTimer = setTimeout(done, 760);
    }

    tabsEl.innerHTML = "";
    CARTILHAS_BOOKS.forEach((book, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pdf-volume-btn";
      btn.setAttribute("role", "tab");
      btn.textContent = book.label;
      btn.addEventListener("click", () => render(i, { animate: true }));
      tabsEl.appendChild(btn);
    });

    prevBtn?.addEventListener("click", () =>
      render(currentIdx - 1, { animate: true, direction: "prev" })
    );
    nextBtn?.addEventListener("click", () =>
      render(currentIdx + 1, { animate: true, direction: "next" })
    );
    leftPage.addEventListener("click", () =>
      render(currentIdx - 1, { animate: true, direction: "prev" })
    );
    rightPage.addEventListener("click", () =>
      render(currentIdx + 1, { animate: true, direction: "next" })
    );
    openPdfBtn?.addEventListener("click", () =>
      openBookPdf(CARTILHAS_BOOKS[currentIdx], currentIdx, openPdfBtn)
    );

    render(0, { animate: false });
  }

  function bootPortfolioFixes() {
    try {
      initNavaTabletFit();
    } catch (err) {
      console.error("[portfolio-fixes] Erro no tablet NAVA:", err);
    }
    try {
      initCartilhasBook();
    } catch (err) {
      console.error("[portfolio-fixes] Erro no livro de cartilhas:", err);
    }
    console.log("[portfolio-fixes] carregado e executado.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootPortfolioFixes);
  } else {
    bootPortfolioFixes();
  }
})();