(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const items = (value) => Array.isArray(value) ? value : [];

  // 标题文字保留原样，字尾只用于微调朱圈的落点。
  function markEnding(heading) {
    heading.dataset.ending = heading.textContent.trim().slice(-1);
  }

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function assetUrl(value) {
    if (typeof value !== "string") return "";
    const source = value.trim();
    if (!source || /[\x00-\x1f\x7f\\]/.test(source)) return "";
    try {
      if (/^https:\/\//i.test(source)) {
        const url = new URL(source);
        return url.host && !url.username && !url.password ? url.href : "";
      }

      const rawPath = source.split(/[?#]/, 1)[0];
      const decoded = decodeURIComponent(rawPath);
      if (!decoded || /^\/|^[a-z][a-z\d+.-]*:/i.test(decoded)
        || /[\x00-\x1f\x7f\\]/.test(decoded) || decoded.split("/").includes("..")) return "";
      const folder = new URL("./", document.baseURI);
      const url = new URL(source, folder);
      return url.protocol === folder.protocol && url.origin === folder.origin &&
        url.pathname.startsWith(folder.pathname) && url.pathname !== folder.pathname
        ? url.href
        : "";
    } catch {
      return "";
    }
  }

  function appendRows(list, rows) {
    for (const row of items(rows)) {
      if (!row?.label) continue;
      const field = element("div", "h5-row");
      field.append(element("dt", "", row.label), element("dd", row.value ? "" : "pending", row.value || "待补充"));
      list.append(field);
    }
  }

  function watermarkPanel(rows, title = "水印字段") {
    const list = element("dl", "h5-rows");
    appendRows(list, rows);
    if (!list.childElementCount) return null;
    const detail = element("details", "h5-watermark");
    detail.append(element("summary", "", title), list);
    return detail;
  }

  function videoPlayer(src, name, className) {
    const player = element("video", className);
    player.controls = true;
    player.playsInline = true;
    player.preload = "none";
    player.src = src;
    player.setAttribute("aria-label", name);
    return player;
  }

  function clearPreview(body) {
    for (const video of body.querySelectorAll("video")) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    body.replaceChildren();
  }

  function showPreview(src, kind, caption) {
    const dialog = byId("media-dialog");
    const body = byId("media-dialog-content");
    const title = byId("media-dialog-title");
    if (!dialog || !body || !title || typeof dialog.showModal !== "function") {
      const openFile = element("a");
      openFile.href = src;
      openFile.target = "_blank";
      openFile.rel = "noopener noreferrer";
      openFile.click();
      return;
    }

    clearPreview(body);
    title.textContent = caption;
    markEnding(title);
    if (kind === "video") {
      body.append(videoPlayer(src, caption, "h5-preview-video"));
    } else {
      const image = element("img", "h5-preview-image");
      image.alt = caption;
      image.src = src;
      body.append(image);
    }
    if (!dialog.open) dialog.showModal();
  }

  function evidenceSlot(slot, stageWatermark) {
    const card = element("div", "evidence-slot");
    const label = slot.label || "素材";
    const src = assetUrl(slot.src);
    const isVideo = slot.kind === "video" || (src && /\.(?:mp4|mov|m4v|webm|ogv)$/i.test(new URL(src).pathname));

    if (!src) {
      card.classList.add("evidence-missing");
      card.append(element("span", "evidence-caption", label), element("span", "evidence-empty", "待补充"));
      return card;
    }

    if (isVideo) {
      const figure = element("figure", "evidence-video");
      const player = videoPlayer(src, label, "evidence-media");
      const caption = element("figcaption", "evidence-caption evidence-video-caption");
      const preview = element("button", "h5-media-action", "放大播放");
      preview.type = "button";
      preview.setAttribute("aria-label", "放大播放 " + label);
      preview.addEventListener("click", () => {
        player.pause();
        showPreview(src, "video", label);
      });
      caption.append(element("span", "", label), preview);
      figure.append(player, caption);
      card.append(figure);
    } else {
      const preview = element("button", "evidence-photo");
      preview.type = "button";
      preview.setAttribute("aria-label", "查看大图 " + label);
      const photo = element("img");
      photo.alt = "";
      photo.loading = "lazy";
      photo.decoding = "async";
      photo.draggable = false;
      photo.addEventListener("error", () => {
        const failed = element("div", "evidence-load-error");
        failed.append(element("span", "evidence-caption", label), element("span", "evidence-empty", "图片暂无法打开"));
        preview.replaceWith(failed);
      });
      photo.src = src;
      const caption = element("span", "evidence-caption evidence-photo-caption");
      const icon = element("span", "evidence-zoom-icon");
      icon.setAttribute("aria-hidden", "true");
      caption.append(element("span", "", label), icon);
      preview.append(photo, caption);
      preview.addEventListener("click", () => showPreview(src, "photo", label));
      card.append(preview);
    }

    const ownWatermark = items(slot.watermark);
    const metadata = watermarkPanel(ownWatermark.length ? ownWatermark : stageWatermark,
      ownWatermark.length ? "本素材水印字段" : "水印字段模板");
    if (metadata) card.append(metadata);
    return card;
  }

  function documentCard(entry, fallbackTitle) {
    const card = element("div", "h5-document");
    const src = assetUrl(entry?.src);
    const title = entry?.title || fallbackTitle;
    card.append(element("span", "h5-file-title", title),
      element("span", "h5-status", entry?.status || (src ? "可查看" : "待补充")));
    if (src) {
      const link = element("a", "h5-file-link", "查看附件");
      link.href = src;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", "查看附件 " + title);
      card.append(link);
    }
    return card;
  }

  function renderReport(entry) {
    const pages = items(entry?.pages)
      .map((page, index) => ({
        label: page?.label || ("页" + (index + 1)),
        title: page?.title || page?.label || "",
        src: assetUrl(page?.src),
      }))
      .filter((page) => page.src);
    const highlights = items(entry?.highlights).filter((item) => item?.label && item?.value);
    const details = items(entry?.details).filter((item) => item?.label && item?.value);
    if (!pages.length && !highlights.length && !details.length) {
      return documentCard(entry, "官方专业检测报告");
    }

    const wrap = element("div", "report-card");
    const src = assetUrl(entry?.src);
    const title = entry?.title || "官方专业检测报告";

    // 组件一：典藏鉴证卡（宣纸底纹 + 朱砂印记 + 无套娃细线三栏）
    const hero = element("div", "report-hero");
    const heroTop = element("div", "report-hero-top");
    const heroCopy = element("div", "report-hero-copy");
    heroCopy.append(
      element("strong", "report-verdict", entry?.verdict || title),
      element("span", "report-sub", entry?.subtitle || entry?.status || "")
    );
    const seal = element("span", "report-seal", "合格");
    seal.setAttribute("aria-label", "检测合格");
    heroTop.append(heroCopy, seal);
    hero.append(heroTop);

    if (highlights.length) {
      const grid = element("div", "report-highlights");
      for (const item of highlights) {
        const tile = element("div", "report-metric");
        tile.append(
          element("strong", "report-metric-value", item.value),
          element("span", "report-metric-label", item.label)
        );
        grid.append(tile);
      }
      hero.append(grid);
    }
    wrap.append(hero);

    // 组件二：原件手势翻看画廊（图在上 + 纯中文切换条在下，符合手机拇指区直觉）
    if (pages.length) {
      const gallery = element("div", "report-gallery");
      const tabs = element("div", "report-tabs");
      tabs.setAttribute("role", "tablist");
      tabs.setAttribute("aria-label", "切换检测报告页面");

      const stage = element("div", "report-stage");
      const rail = element("div", "report-rail");
      rail.setAttribute("aria-label", "左右滑动翻看报告原件，轻点放大");

      const viewerSeries = pages.map((page) => ({
        src: page.src,
        badge: page.label,
        caption: page.title || page.label,
        stage: entry?.subtitle || title,
        time: "",
      }));

      let active = 0;
      let scrollTimer = null;

      const tabButtons = pages.map((page, index) => {
        const btn = element("button", "report-tab", page.label);
        btn.type = "button";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(index === 0));
        btn.addEventListener("click", () => goTo(index, true));
        tabs.append(btn);
        return btn;
      });

      const slides = pages.map((page, index) => {
        const slide = element("div", "report-slide");
        const sheet = element("button", "report-sheet");
        sheet.type = "button";
        sheet.setAttribute("aria-label", "放大查看" + (page.title || page.label));
        const img = element("img");
        img.src = page.src;
        img.alt = title + "，" + (page.title || page.label);
        img.loading = index === 0 ? "eager" : "lazy";
        img.decoding = "async";
        img.draggable = false;
        const zoomHint = element("span", "report-sheet-zoom");
        zoomHint.setAttribute("aria-hidden", "true");
        zoomHint.innerHTML = '<svg class="icon" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.3 15.3 4.7 4.7M8 10.5h5M10.5 8v5"/></svg>';
        sheet.append(img, zoomHint);
        sheet.addEventListener("click", () => openZoom(index));
        slide.append(sheet);
        rail.append(slide);
        return slide;
      });

      function setActive(index) {
        active = (index + pages.length) % pages.length;
        tabButtons.forEach((btn, i) => btn.setAttribute("aria-selected", String(i === active)));
      }

      function goTo(index, smooth = true) {
        setActive(index);
        const target = slides[active];
        if (!target) return;
        const left = target.offsetLeft - (rail.clientWidth - target.clientWidth) / 2;
        rail.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
      }

      function syncFromScroll() {
        if (!rail.clientWidth) return;
        const center = rail.scrollLeft + rail.clientWidth / 2;
        let closest = active;
        let minDist = Infinity;
        slides.forEach((slide, i) => {
          const slideCenter = slide.offsetLeft + slide.clientWidth / 2;
          const dist = Math.abs(slideCenter - center);
          if (dist < minDist) {
            minDist = dist;
            closest = i;
          }
        });
        if (closest !== active) setActive(closest);
      }

      rail.addEventListener("scroll", () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(syncFromScroll, 60);
      }, { passive: true });

      // 桌面端鼠标拖动支持
      let dragStart = null;
      rail.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        dragStart = event.clientX;
      });
      rail.addEventListener("pointerup", (event) => {
        if (dragStart == null) return;
        const dx = event.clientX - dragStart;
        dragStart = null;
        if (Math.abs(dx) < 32) return;
        const skip = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
        rail.addEventListener("click", skip, { capture: true, once: true });
        setTimeout(() => rail.removeEventListener("click", skip, true), 0);
        goTo(active + (dx < 0 ? 1 : -1), true);
      });
      rail.addEventListener("pointercancel", () => { dragStart = null; });

      function openZoom(index) {
        if (window.agongViewer && typeof window.agongViewer.open === "function") {
          window.agongViewer.open(viewerSeries, index, (i) => goTo(i, false));
        } else {
          showPreview(pages[index].src, "photo", pages[index].title || pages[index].label);
        }
      }

      const navButtons = [-1, 1].map((step) => {
        const btn = element("button", "report-arrow " + (step < 0 ? "back" : "forward"));
        btn.type = "button";
        btn.setAttribute("aria-label", step < 0 ? "上一页" : "下一页");
        btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
        btn.addEventListener("click", () => goTo(active + step, true));
        return btn;
      });

      stage.append(rail, ...navButtons);
      gallery.append(stage, tabs);
      wrap.append(gallery);
    }

    // 组件三：折叠核验抽屉（默认收起专业编号与 PDF 原件，按需查阅）
    if (details.length || src) {
      const more = element("details", "h5-watermark report-more");
      more.append(element("summary", "", "核验编号与原件 PDF"));
      const body = element("div", "report-more-body");
      if (details.length) {
        const list = element("dl", "h5-rows");
        appendRows(list, details);
        body.append(list);
      }
      if (src) {
        const pdfLink = element("a", "report-pdf-btn", "打开完整原件 PDF");
        pdfLink.href = src;
        pdfLink.target = "_blank";
        pdfLink.rel = "noopener noreferrer";
        body.append(pdfLink);
      }
      more.append(body);
      wrap.append(more);
    }

    return wrap;
  }

  function renderStage(stage, headingId) {
    const block = element("details", "h5-stage");
    if (stage.id) {
      block.dataset.stage = stage.id;
      block.id = stage.id;
    }
    const alternative = stage.alternativeVideo;
    const useVideo = Boolean(assetUrl(alternative?.src));
    const slots = useVideo ? [{ ...alternative, kind: "video" }] : items(stage.slots);
    const availableSlots = slots.filter((slot) => assetUrl(slot.src));
    const samples = availableSlots.length ? [] : items(stage.fieldPhotos).filter((id) => fieldCatalog.has(id));
    if (!availableSlots.length && !samples.length) return null;

    block.open = true;
    const heading = element("h5", "h5-stage-heading", stage.title);
    heading.id = headingId;
    const summary = element("summary");
    const count = availableSlots.length || samples.length;
    summary.append(heading, element("span", "stage-count", count + " 张"));
    block.append(summary);

    if (samples.length) {
      const frame = element("div", "field-view");
      frame.dataset.ids = samples.join(",");
      block.append(frame);
    } else if (availableSlots.length) {
      const stack = element("div", "evidence-stack");
      for (const slot of availableSlots) stack.append(evidenceSlot(slot, stage.watermark));
      block.append(stack);
    }
    return block;
  }

  function renderProcessingStages(groups) {
    const fragment = document.createDocumentFragment();
    let index = 0;
    for (const group of items(groups)) {
      for (const stage of items(group?.stages)) {
        if (!stage) continue;
        const node = renderStage(stage, "h5-stage-" + index + "-heading");
        if (node) fragment.append(node);
        if (stage.sheet && assetUrl(stage.sheet.src)) {
          fragment.append(documentCard(stage.sheet, "加工记录表"));
        }
        index += 1;
      }
    }
    return fragment;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const activeAnimations = new WeakMap();

  function finishDetailsAnimation(details) {
    const running = activeAnimations.get(details);
    if (running) {
      running.heightAnim?.cancel();
      running.bodyAnims?.forEach((anim) => anim.cancel());
      activeAnimations.delete(details);
    }
    details.style.height = "";
    details.style.overflow = "";
    details.classList.remove("is-closing", "is-animating");
  }

  function detailsChildren(details) {
    const summary = details.firstElementChild;
    return Array.from(details.children).filter((child) => child !== summary);
  }

  function animateDetails(details, expand, onComplete) {
    const summary = details.firstElementChild;
    if (!summary || reducedMotion.matches || typeof details.animate !== "function") {
      finishDetailsAnimation(details);
      details.open = expand;
      if (onComplete) onComplete();
      return;
    }

    // 在取消旧动画前抓取当前视觉高度，连续点击打断时无任何跳变。
    const startHeight = details.getBoundingClientRect().height;
    const prev = activeAnimations.get(details);
    if (prev) {
      prev.heightAnim?.cancel();
      prev.bodyAnims?.forEach((anim) => anim.cancel());
      activeAnimations.delete(details);
    }

    const cs = getComputedStyle(details);
    const borderY = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);

    if (expand) {
      details.classList.remove("is-closing");
      details.open = true;
      details.style.height = "auto";
      details.style.overflow = "hidden";
      const endHeight = details.getBoundingClientRect().height;
      details.style.height = startHeight + "px";
      void details.offsetHeight;
      details.classList.add("is-animating");

      const bodyNodes = detailsChildren(details);
      const duration = Math.min(400, Math.max(260, Math.round(230 + Math.abs(endHeight - startHeight) * 0.14)));
      const heightAnim = details.animate(
        { height: [startHeight + "px", endHeight + "px"] },
        { duration, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
      const bodyAnims = bodyNodes.map((node) => node.animate(
        { opacity: [0, 1], transform: ["translateY(-6px)", "translateY(0)"] },
        { duration: Math.min(320, duration), easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      ));
      activeAnimations.set(details, { heightAnim, bodyAnims });
      heightAnim.onfinish = () => {
        activeAnimations.delete(details);
        details.style.height = "";
        details.style.overflow = "";
        details.classList.remove("is-animating");
        if (onComplete) onComplete();
      };
    } else {
      details.classList.add("is-closing", "is-animating");
      details.style.overflow = "hidden";
      details.style.height = startHeight + "px";
      void details.offsetHeight;

      const endHeight = summary.getBoundingClientRect().height + borderY;
      const bodyNodes = detailsChildren(details);
      const duration = Math.min(340, Math.max(230, Math.round(200 + Math.abs(startHeight - endHeight) * 0.11)));
      const heightAnim = details.animate(
        { height: [startHeight + "px", endHeight + "px"] },
        { duration, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
      );
      const bodyAnims = bodyNodes.map((node) => node.animate(
        { opacity: [1, 0], transform: ["translateY(0)", "translateY(-4px)"] },
        { duration: Math.min(200, duration), easing: "ease-out", fill: "forwards" }
      ));
      activeAnimations.set(details, { heightAnim, bodyAnims });
      heightAnim.onfinish = () => {
        bodyAnims.forEach((anim) => anim.cancel());
        activeAnimations.delete(details);
        details.open = false;
        details.style.height = "";
        details.style.overflow = "";
        details.classList.remove("is-closing", "is-animating");
        if (onComplete) onComplete();
      };
    }
  }

  function bindSmoothDetails(details) {
    const summary = details.firstElementChild;
    if (!summary || summary.tagName !== "SUMMARY") return;
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      const willOpen = !details.open || details.classList.contains("is-closing");
      animateDetails(details, willOpen);
    });
  }

  function bindArchive() {
    const panels = [...document.querySelectorAll(".archive-panel")];
    const stages = [...document.querySelectorAll(".h5-stage")];
    const disclosures = panels.concat(stages);
    const allDetails = [...document.querySelectorAll("details")];
    const toggle = byId("expand-all");

    for (const item of allDetails) bindSmoothDetails(item);

    function updateToggle() {
      const open = panels.every((item) => item.open && !item.classList.contains("is-closing"));
      toggle.querySelector("span").textContent = open ? "全部收起" : "全部展开";
      toggle.querySelector("path").setAttribute("d", open
        ? "m6 4 6 6 6-6M6 20l6-6 6 6"
        : "m6 9 6-6 6 6M6 15l6 6 6-6");
    }
    toggle.addEventListener("click", () => {
      const expand = !panels.every((item) => item.open && !item.classList.contains("is-closing"));
      if (expand) {
        for (const stage of stages) {
          finishDetailsAnimation(stage);
          stage.open = true;
        }
        for (const panel of panels) {
          if (!panel.open || panel.classList.contains("is-closing")) {
            animateDetails(panel, true, updateToggle);
          }
        }
      } else {
        for (const panel of panels) {
          if (panel.open && !panel.classList.contains("is-closing")) {
            animateDetails(panel, false, updateToggle);
          }
        }
      }
      updateToggle();
    });
    for (const item of disclosures) {
      item.addEventListener("toggle", () => {
        updateToggle();
        if (!item.open) item.querySelectorAll("video").forEach(player => player.pause());
      });
    }
    updateToggle();

    function revealHash() {
      const target = byId(location.hash.slice(1));
      if (!target || !disclosures.includes(target)) return;
      target.closest(".archive-panel").open = true;
      target.open = true;
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
    window.addEventListener("hashchange", revealHash);
    if (location.hash) revealHash();
    for (const dialog of document.querySelectorAll("dialog:not(.screen)")) {
      dialog.addEventListener("click", event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      });
    }


    let clear;
    const feedback = byId("feedback");
    const copyButton = byId("copy-number");
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        const batch = byId("hero-batch");
        if (!batch) return;
        try {
          await navigator.clipboard.writeText(batch.textContent);
          feedback.textContent = "批次编号已复制";
        } catch {
          const selection = window.getSelection();
          selection.selectAllChildren(batch);
          feedback.textContent = "已选中批次编号，请手动复制";
        }
        clearTimeout(clear);
        clear = setTimeout(() => { feedback.textContent = ""; }, 2100);
      });
    }
  }

  // 上方实拍优先。即使以后误把同一原片编入两套图集，底部也不重复显示。
  const storyIds = new Set(items(window.agongFilm?.chapters).flatMap(ch => ch.photos.map(p => p.id)));
  const fieldCatalog = new Set(items(window.agongFilm?.fieldPhotos).map(p => p.id).filter(id => !storyIds.has(id)));

  function init() {
    const content = window.agongH5Content;
    if (!content) return;

    const fields = items(content.planting);
    const plantingValue = (label) => fields.find((row) => row?.label === label)?.value ?? "";
    const product = content.product ?? {};
    const customer = content.customer ?? {};
    if (byId("hero-applicant")) byId("hero-applicant").textContent = customer.applicantUnit || plantingValue("果园名称");
    if (byId("customer-name")) byId("customer-name").textContent = customer.name ?? "";
    if (byId("hero-certifier")) byId("hero-certifier").textContent = customer.certificationUnit ?? "";
    if (byId("hero-agency")) byId("hero-agency").textContent = customer.inspectionAgency || product.inspectionAgency || "";
    const code = plantingValue("批次编号");
    if (byId("hero-batch")) byId("hero-batch").textContent = code;
    if (byId("hero-orchard")) byId("hero-orchard").textContent = plantingValue("果园名称");
    if (byId("copy-number")) byId("copy-number").hidden = !code;
    appendRows(byId("planting-rows"), fields);
    byId("report-content").append(renderReport(content.report));
    byId("process-content").append(renderProcessingStages(content.processing));
    appendRows(byId("product-rows"), [
      { label: "批次编号", value: plantingValue("批次编号") },
      { label: "入仓日期", value: product.storedAt },
      { label: "品种", value: product.variety || product.category },
      { label: "质量等级", value: plantingValue("质量等级") },
      { label: "检测机构", value: product.inspectionAgency },
      { label: "含水量", value: product.moisture },
      { label: "检测结果", value: product.inspectionResult },
    ]);

    const dialog = byId("media-dialog");
    const body = byId("media-dialog-content");
    bindArchive();
    if (dialog && body) dialog.addEventListener("close", () => clearPreview(body));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();

  // 图集、影片和工序的标题在各自的脚本中生成。
  const markHeadings = () => document.querySelectorAll(".cover-name, h2, h3").forEach(markEnding);
  if (document.readyState === "complete") markHeadings();
  else document.addEventListener("DOMContentLoaded", markHeadings, { once: true });
})();
