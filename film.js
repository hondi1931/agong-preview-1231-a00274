(() => {
  "use strict";
  const film = window.agongFilm;
  const $ = id => document.getElementById(id);
  const chapters = film.chapters;
  const photos = chapters.flatMap(ch => ch.photos.map(p => ({...p, chapter: ch})));
  const album = $("album"), viewer = $("viewer"), cinema = $("cinema");
  const movie = $("movie"), room = $("photo-room"), image = $("full-photo");
  const url = (p, size = "thumb") => "./media/film/" + size + "/" + p.id + "." + (p.ext || "webp");
  const pad = n => String(n).padStart(2, "0");
  const clock = seconds => pad(Math.floor(Math.round(seconds) / 60)) + ":" + pad(Math.round(seconds) % 60);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const photoById = new Map(photos.map(photo => [photo.id, photo]));
  const byKey = new Map(chapters.map(ch => [ch.key, ch]));
  let selected = 0, current = -1;
  function el(tag, css, text) {
    const node = document.createElement(tag);
    if (css) node.className = css;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function action(css, label, type, value) {
    const button = el("button", css);
    button.type = "button";
    button.dataset[type] = value;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-haspopup","dialog");
    return button;
  }
  function pic(photo, size = "thumb") {
    const img = el("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = url(photo, size);
    return img;
  }
  const shotDate = p => p.shot.slice(0,10).replaceAll("-",".") + "  " + p.shot.slice(11,16);
  // 原片的当地时间与星期不随访问者所在时区改变。支持按工序单独覆盖日期与加工/仓储基地。
  const planting = new Map(window.agongH5Content.planting.map(row=>[row.label,row.value]));
  const stageMeta = new Map(
    (window.agongH5Content.processing || [])
      .flatMap(group => group?.stages || [])
      .filter(stage => stage?.id)
      .map(stage => [stage.id, stage])
  );
  const extraFields = ["经纬度","坐标系","海拔","天气","温度"];
  function effectiveDate(p) {
    const custom = stageMeta.get(p.chapter?.key)?.date;
    return /^\d{4}-\d{2}-\d{2}$/.test(custom || "") ? custom : p.shot.slice(0,10);
  }
  function effectiveBase(p, refAddress) {
    const customSite = stageMeta.get(p.chapter?.key)?.site?.trim();
    if (customSite) return customSite;
    const isOrchardStage = ["harvest","transport"].includes(p.chapter?.key);
    const name = planting.get("果园名称")?.replace(/^江门市新会区/,"");
    if (refAddress) {
      return isOrchardStage
        ? [refAddress.replace(/^广东省/,""), name].filter(Boolean).join(" · ")
        : [refAddress.replace(/^广东省/,""), name].filter(Boolean).join(" · ");
    }
    return p.chapter?.key==="harvest" ? planting.get("种植基地") : "";
  }
  function previewFor(p) {
    const ref = window.agongH5Content.stampPreview;
    if (!ref || p.watermark) return null;
    const date = effectiveDate(p);
    const hour = Number(p.shot.slice(11,13));
    const day = ref.days?.[date] || { weather: "晴", wind: "东北风", temperatures: {} };
    const temperature = day.temperatures?.[hour] ?? 21;
    return {
      经度:ref.longitude, 纬度:ref.latitude, 坐标系:"WGS84", 基地:effectiveBase(p, ref.address),
      海拔:ref.altitude, 天气:day.weather || "晴", 温度:temperature+"°C", 风向:day.wind || "东北风",
    };
  }
  function recordOf(p,preview = previewFor(p)) {
    const date = effectiveDate(p);
    const weekday = "日一二三四五六"[new Date(date+"T00:00:00Z").getUTCDay()];
    const time = date + " " + p.shot.slice(11,19) + "  星期" + weekday;
    const orchard = ["harvest","transport"].includes(p.chapter.key);
    const fields = [
      ...(orchard ? [["果园",planting.get("果园名称")]] : []),
      ["基地",preview?.基地 || effectiveBase(p, "")],
      ["时间",time],
      ["工序",p.caption],
      ...(preview ? [["模拟信息","以下定位、海拔和室外气象按果园位置及拍摄时段模拟。"], ...Object.entries(preview).filter(([key])=>key!=="基地")]
        : extraFields.map(key=>[key,p.watermark?.[key]])),
    ].filter(([,value])=>value);
    return fields;
  }
  function stamp(p) {
    const block = el("span","field-stamp");
    const preview = previewFor(p);
    const rows = recordOf(p,preview);
    if (preview) {
      const info = Object.fromEntries(rows);
      const coordinates = el("span","stamp-coordinates");
      coordinates.append(el("span","","经度："+info.经度),el("span","","纬度："+info.纬度));
      const weather = el("span","","天气：");
      const icon = el("i",info.天气==="晴"?"stamp-sun":"stamp-cloud");
      icon.setAttribute("aria-hidden","true");
      weather.append(icon,[info.天气,info.温度,info.风向].join("  "));
      block.append(coordinates, el("span","","基地："+info.基地), el("span","","时间："+info.时间),
        el("span","","海拔："+info.海拔), weather);
      if (!window.agongH5Content.hideStampRemark && info.工序) {
        block.append(el("span","","备注："+info.工序));
      }
    } else {
      for (const [name,value] of rows) block.append(el("span","",name+"："+value));
    }
    block.append(el("small","",preview?"定位及气象模拟":"水印示例"));
    return block;
  }
  function recordInfo(frame,photo) {
    const list = frame.parentNode.querySelector(".field-info dl");
    if (!list) return;
    const preview = previewFor(photo);
    const rows = recordOf(photo,preview);
    const note = rows.findIndex(([label])=>label==="模拟信息");
    rows.splice(note<0?rows.length:note,0,["原片编号","Q54A"+photo.id+".JPG"]);
    const missing = extraFields.filter(key=>!photo.watermark?.[key]);
    if (!preview && missing.length) rows.push(["未记录",missing.join("、")]);
    list.replaceChildren(...rows.map(([name,value])=>{
      const row = el("div","h5-row");
      if (name==="模拟信息") row.classList.add("preview-note");
      row.append(el("dt","",name),el("dd",name==="未记录"?"pending":"",value));
      return row;
    }));
  }
  // 每组保留上一版的主照片。下方切换工序，左右滑动查看同一工序的其他照片。
  const spreads = [
    { title:"采摘与运输", initial:"harvest", frames:["orchard","harvest","transport"] },
    { title:"清洗与开皮", initial:"opening", frames:["washing","opening","turning"] },
    { title:"晾晒与入仓", initial:"peel", frames:["drying","peel","storage"] },
  ];
  const contact = new Map();
  const fieldChapters = [];
  const fieldGroups = new Map();
  // 拖动结束后，不把同一次松手识别成点击放大或收起。
  function ignoreRelease(target) {
    const skip = e=>{ e.preventDefault(); e.stopImmediatePropagation(); };
    target.addEventListener("click",skip,{capture:true,once:true});
    setTimeout(()=>target.removeEventListener("click",skip,true),0);
  }
  function renderSpread(spread, group, field = null) {
    const host = field || el("section", "folio");
    const lead = el("div", "folio-lead");
    const title = el("h3", "", spread.title);
    title.id = "group-" + group;
    host.setAttribute("aria-labelledby",title.id);
    const rail = el("div",field ? "field-rail" : "folio-rail");
    rail.id = "frames-" + group;
    rail.setAttribute("role","group");
    const counter = el("span", "frame-count");
    counter.setAttribute("aria-live", "polite");
    counter.setAttribute("aria-atomic", "true");
    const caption = el("div","folio-foot");
    const tabs = el("div","scenes");
    tabs.setAttribute("role","group");
    tabs.setAttribute("aria-label", spread.title + "，选择工序");
    const expandIcon = el("span","frame-size");
    expandIcon.setAttribute("aria-hidden","true");
    expandIcon.innerHTML = '<svg class="icon" viewBox="0 0 24 24"><path class="grow" d="M4 10V5a1 1 0 0 1 1-1h5m4 0h5a1 1 0 0 1 1 1v5m0 4v5a1 1 0 0 1-1 1h-5m-4 0H5a1 1 0 0 1-1-1v-5"/></svg>';
    caption.append(title,counter,expandIcon);
    const steps = [-1,1].map(direction => {
      const button = el("button", "folio-arrow " + (direction < 0 ? "back" : "forward"));
      button.type = "button";
      button.setAttribute("aria-label",direction < 0 ? "上一张" : "下一张");
      button.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
      button.onclick = () => move(direction);
      return button;
    });
    const cursor = new Map();
    let scene, active, timer;
    function update(index) {
      if (index === active) return;
      active = index;
      cursor.set(scene.key, index);
      const length = scene.photos.length;
      counter.replaceChildren(el("b","",pad(index+1)),el("span","","/"),el("span","",pad(length)));
      counter.setAttribute("aria-label","第 " + (index+1) + " 张，共 " + length + " 张");
      if (field) recordInfo(field,scene.photos[index]);
      Array.from(rail.children).forEach((slide,i) => {
        const focused = i === index+1;
        slide.tabIndex = focused ? 0 : -1;
        slide.setAttribute("aria-hidden", String(!focused));
      });
    }
    // 每组首尾各补一张照片。原生滚动吸附后回到相同的原图，左右均可连续翻阅。
    const stepWidth = () => rail.firstElementChild.getBoundingClientRect().width;
    const position = () => Math.round(rail.scrollLeft / stepWidth());
    function align() {
      rail.scrollLeft = stepWidth() * (active+1);
    }
    function settle() {
      if (!rail.clientWidth) return;
      const pos = position();
      if (pos <= 0 || pos > scene.photos.length) align();
    }
    rail.addEventListener("scroll", () => {
      if (!rail.clientWidth) return;
      const n = scene.photos.length;
      const pos = Math.max(0,Math.min(n+1,position()));
      update((pos-1+n)%n);
      clearTimeout(timer);
      timer = setTimeout(settle,140);
    },{passive:true});
    rail.addEventListener("scrollend",settle);
    // 浏览器重排时可能把图集滚回最左端的循环副本，先对齐已选的照片。
    // 首次排版、折叠后再打开，以及横竖屏切换时都应对齐真实帧，避开首尾的循环副本。
    if (window.ResizeObserver) {
      new ResizeObserver(()=>{ if (rail.clientWidth) align(); }).observe(rail);
    } else {
      window.addEventListener("resize",settle);
      field?.closest(".h5-stage").addEventListener("toggle",settle);
    }
    window.addEventListener("load",()=>requestAnimationFrame(settle),{once:true});
    function move(direction,keyboard=false) {
      settle();
      if (keyboard || reduced.matches) {
        const n = scene.photos.length;
        update((active+direction+n)%n);
        align();
        if (keyboard) rail.children[active+1].focus({preventScroll:true});
      } else {
        rail.scrollTo({left:stepWidth()*(active+1+direction),behavior:"smooth"});
      }
    }
    function choose(key, index = cursor.get(key) || 0) {
      if (scene?.key !== key) {
        scene = field ? spread : byKey.get(key);
        host.dataset.scene = key;
        active = -1;
        Array.from(tabs.children).forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.scene===key)));
        rail.setAttribute("aria-label",scene.title + "，左右滑动看照片，轻点全屏放大");
        const items = scene.photos;
        const frames = [items[items.length-1],...items,items[0]].map(photo=>{
          const label = field ? "放大" + scene.title + "，" + recordOf(photo).map(row=>row.join(" ")).join("，")
            : "放大" + scene.title + "，" + photo.caption;
          const b = action(field ? "field-slide" : "folio-cover",label,"photo",photo.id);
          const img = pic(photo,"card");
          img.alt = photo.caption;
          img.draggable = false;
          b.append(img);
          if (field) b.append(stamp(photo));
          return b;
        });
        rail.replaceChildren(...frames);
      }
      update(index);
      align();
    }
    // 手机由浏览器处理滑动。电脑的窄屏预览也可用鼠标拖动。
    let mouseStart;
    rail.addEventListener("pointerdown", e=>{
      mouseStart = e.pointerType==="mouse" && e.button===0 ? e.clientX : null;
    });
    rail.addEventListener("pointerup", e=>{
      if (mouseStart==null) return;
      const distance = e.clientX - mouseStart;
      mouseStart = null;
      if (Math.abs(distance)<24) return;
      ignoreRelease(rail);
      move(distance>0 ? -1 : 1);
    });
    rail.addEventListener("keydown",event=>{
      if (event.key!=="ArrowLeft" && event.key!=="ArrowRight") return;
      event.preventDefault();
      move(event.key==="ArrowLeft" ? -1 : 1,true);
    });
    lead.append(rail,caption,...steps);
    if (field) {
      field.append(lead);
      const source = { photos:spread.photos, select:index=>choose(spread.key,index) };
      for (const photo of spread.photos) fieldGroups.set(photo.id, source);
      choose(spread.key,0);
      return;
    }
    for (const key of spread.frames) {
      const ch = byKey.get(key);
      const b = el("button","scene-name",ch.title);
      b.type = "button";
      b.dataset.scene = key;
      b.setAttribute("aria-controls",rail.id);
      b.onclick = () => choose(key);
      tabs.append(b);
      contact.set(key, choose);
    }
    host.append(lead,tabs);
    $("story-grid").append(host);
    choose(spread.initial);
  }
  spreads.forEach((spread,group)=>renderSpread(spread,group));
  const select = $("album-select");
  const tools = album.querySelector(".album-tools");
  function jumpToPhoto(node) {
    const top = tools.getBoundingClientRect().bottom;
    album.scrollTop += node.getBoundingClientRect().top - top - 4;
  }
  select.addEventListener("change", () => jumpToPhoto($("album-" + select.value)));
  album.addEventListener("scroll", () => {
    const top = tools.getBoundingClientRect().bottom + 14;
    const currentGroup = Array.from($("albums").children).find(e=>e.getBoundingClientRect().bottom > top);
    if (currentGroup) select.value = currentGroup.dataset.group;
  },{passive:true});
  function albumSection(ch, showStamp) {
    const section = el("section", "album-block");
    section.id = "album-" + ch.key;
    section.dataset.group = ch.key;
    select.append(new Option(ch.title, ch.key));
    const head = el("h3", "album-heading", ch.title);
    const tiles = el("div","album-tiles");
    ch.photos.forEach(p => {
      const tile = action("album-tile", p.caption, "photo", p.id);
      const thumb = pic(p, "card");
      thumb.width = p.portrait ? 640 : 960;
      thumb.height = p.portrait ? 960 : 640;
      thumb.alt = p.caption;
      if (showStamp) {
        const frame = el("span","field-album-photo");
        frame.append(thumb,stamp(p));
        tile.append(frame);
      } else {
        tile.append(thumb);
      }
      tile.append(el("span","album-caption",p.caption));
      tiles.append(tile);
    });
    section.append(head, tiles);
    $("albums").append(section);
  }
  let activeAlbum;
  function renderAlbum(groups) {
    if (activeAlbum === groups) return;
    activeAlbum = groups;
    const isField = groups === fieldChapters;
    $("album-title").textContent = isField ? "加工溯源" : "实拍相册";
    select.replaceChildren();
    $("albums").replaceChildren();
    groups.forEach(ch => albumSection(ch, isField));
  }
  renderAlbum(chapters);
  chapters.forEach((ch, index) => {
    const cue = el("button","chapter-cue");
    cue.type = "button";
    cue.dataset.cue = index;
    cue.append(pic(ch.photos[0]), el("span","",ch.title), el("time","",clock(ch.start)));
    $("film-chapters").append(cue);
  });
  const fieldSource = new Map((film.fieldPhotos || []).map(p => [p.id,p]));
  for (const field of document.querySelectorAll(".field-view")) {
    const stage = field.closest(".h5-stage");
    const ch = {key:stage.id, title:stage.querySelector("h5").textContent};
    ch.photos = field.dataset.ids.split(",").map(id=>({...fieldSource.get(Number(id)), chapter:ch}));
    ch.photos.forEach(p=>photoById.set(p.id,p));
    fieldChapters.push(ch);
    renderSpread(ch,stage.id,field);
  }
  function centerItem(parent, child, vertical) {
    const a = parent.getBoundingClientRect(), b = child.getBoundingClientRect();
    const distance = vertical ? b.top - a.top + (b.height-a.height)/2 : b.left - a.left + (b.width-a.width)/2;
    if (vertical) parent.scrollTop += distance;
    else parent.scrollLeft += distance;
  }
  // 从工序打开时沿用该组页码。从相册打开时可连续翻阅全部照片。
  let originGroup, originField, customSeries = false, onCustomSelect = null, series = photos;
  const viewStamp = el("div","viewer-stamp");
  const albumTrigger = viewer.querySelector(".view-count");
  room.append(viewStamp);
  let scale = 1, previousTap, tapTimer, swipe, pinch;
  const fingers = new Map();
  const photoDetails = $("photo-details");
  function details(on) {
    $("photo-info").hidden = !on;
    photoDetails.setAttribute("aria-expanded",String(on));
  }
  function controls(on) {
    clearTimeout(tapTimer);
    viewer.classList.toggle("controls-hidden",!on);
  }
  photoDetails.onclick = () => details($("photo-info").hidden);
  function setZoom(value, anchor, dest = anchor) {
    if (value > 1 && (!image.complete || !image.naturalWidth)) return;
    const prior = scale;
    scale = Math.max(1,Math.min(5,value));
    const zoomed = scale > 1;
    const label = zoomed ? "还原照片" : "放大照片";
    $("zoom").setAttribute("aria-pressed",String(zoomed));
    $("zoom").setAttribute("aria-label",label);
    $("zoom").title = label;
    const w = room.clientWidth, h = room.clientHeight;
    const ax = (room.scrollLeft + (anchor?.x ?? w/2) - room.scrollWidth/2) / prior;
    const ay = (room.scrollTop + (anchor?.y ?? h/2) - room.scrollHeight/2) / prior;
    room.classList.toggle("zoomed",zoomed);
    if (!zoomed) {
      image.style.width = image.style.height = "";
      room.scrollTo(0,0);
      return;
    }
    const factor = scale * Math.min(w/image.naturalWidth,h/image.naturalHeight);
    image.style.width = Math.round(image.naturalWidth*factor) + "px";
    image.style.height = Math.round(image.naturalHeight*factor) + "px";
    room.scrollLeft = room.scrollWidth/2 + ax*scale - (dest?.x ?? w/2);
    room.scrollTop = room.scrollHeight/2 + ay*scale - (dest?.y ?? h/2);
  }
  function setPhoto(index) {
    clearTimeout(tapTimer);
    previousTap = null;
    setZoom(1);
    selected = (index + series.length) % series.length;
    const p = series[selected];
    image.src = customSeries ? p.src : url(p,"large");
    image.alt = p.caption || "";
    viewStamp.replaceChildren();
    if (albumTrigger) {
      albumTrigger.disabled = customSeries;
      albumTrigger.style.visibility = customSeries ? "hidden" : "";
    }
    if (originField) {
      // 只给当前已载入的原图加字，避免慢网切换时把下一张的说明盖在上一张上。
      const decorate = ()=>{ if (originField && series[selected]===p) viewStamp.replaceChildren(stamp(p)); };
      if (image.complete && image.naturalWidth) decorate();
      else image.addEventListener("load",decorate,{once:true});
      originField.select(selected);
    }
    $("photo-caption").textContent = p.caption || "";
    if (customSeries) {
      $("shot-stage").textContent = p.stage || "";
      $("shot-time").removeAttribute("datetime");
      $("shot-time").textContent = p.time || "";
      $("shot-time").hidden = !p.time;
      if (typeof onCustomSelect === "function") onCustomSelect(selected);
    } else {
      const section = originField ? "加工溯源" : spreads.find(s=>s.frames.includes(p.chapter.key)).title;
      $("shot-stage").textContent = section + " · " + p.chapter.title;
      $("shot-time").dateTime = p.shot;
      $("shot-time").textContent = "拍摄于 " + shotDate(p);
      $("shot-time").hidden = false;
    }
    $("photo-index").textContent = customSeries && p.badge ? p.badge : pad(selected+1) + " / " + pad(series.length);
    if (originGroup) originGroup(p.chapter.key,selected);
    if (!viewer.open) {
      details(false);
      controls(true);
      viewer.showModal();
    }
    if (!reduced.matches && image.animate) image.animate([{opacity:.65},{opacity:1}],{duration:150});
  }
  function openPhoto(button,id) {
    const p = photoById.get(id);
    if (!p) return;
    customSeries = false;
    onCustomSelect = null;
    originField = fieldGroups.get(id);
    originGroup = contact.get(button.closest(".folio")?.dataset.scene);
    series = originField ? originField.photos : originGroup ? photos.filter(item=>item.chapter===p.chapter) : photos;
    setPhoto(series.indexOf(p));
  }
  window.agongViewer = {
    open(list, startIndex = 0, onSelect = null) {
      if (!Array.isArray(list) || !list.length) return;
      customSeries = true;
      originField = null;
      originGroup = null;
      onCustomSelect = onSelect;
      series = list;
      setPhoto(startIndex);
    },
  };
  $("previous").onclick = () => setPhoto(selected-1);
  $("next").onclick = () => setPhoto(selected+1);
  $("zoom").onclick = () => setZoom(scale>1 ? 1 : 2.3);
  viewer.addEventListener("keydown",e=>{
    controls(true);
    if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
      e.preventDefault();
      setPhoto(selected + (e.key==="ArrowLeft"?-1:1));
    }
  });
  function pair() {
    const [a,b] = fingers.values();
    return { x:(a.x+b.x)/2, y:(a.y+b.y)/2, distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)) };
  }
  room.addEventListener("pointerdown",e=>{
    if (e.button!==0) return;
    clearTimeout(tapTimer);
    const point = {x:e.clientX,y:e.clientY};
    fingers.set(e.pointerId,point);
    room.setPointerCapture(e.pointerId);
    if (fingers.size===1) {
      swipe = {...point, left:room.scrollLeft, top:room.scrollTop};
    } else {
      swipe = previousTap = null;
      pinch = {...pair(),scale};
    }
  });
  room.addEventListener("pointermove",e=>{
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pinch && fingers.size===2) {
      const now = pair();
      setZoom(pinch.scale * now.distance / pinch.distance,pinch,now);
      pinch = {...now,scale};
    } else if (scale>1 && swipe) {
      room.scrollLeft = swipe.left + swipe.x - e.clientX;
      room.scrollTop = swipe.top + swipe.y - e.clientY;
    }
  });
  room.addEventListener("pointerup",e=>{
    fingers.delete(e.pointerId);
    if (fingers.size<2) pinch = null;
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (scale===1 && Math.abs(dx)>36 && Math.abs(dx)>1.35*Math.abs(dy)) {
      setPhoto(selected+(dx<0?1:-1));
      return;
    }
    if (Math.hypot(dx,dy)>8) return;
    const tap = {x:e.clientX,y:e.clientY,at:e.timeStamp};
    if (previousTap && tap.at-previousTap.at<320 && Math.hypot(tap.x-previousTap.x,tap.y-previousTap.y)<32) {
      setZoom(scale>1 ? 1 : 2.3,tap);
      previousTap = null;
    } else {
      previousTap = tap;
      tapTimer = setTimeout(()=>controls(viewer.classList.contains("controls-hidden")),320);
    }
  });
  function resetGesture() {
    fingers.clear();
    swipe = pinch = previousTap = null;
    clearTimeout(tapTimer);
  }
  room.addEventListener("pointercancel",resetGesture);
  viewer.addEventListener("close",resetGesture);
  window.addEventListener("resize",()=>{if (viewer.open) setZoom(1);});
  function activeCue() {
    const time = movie.currentTime;
    let key = 0;
    chapters.forEach((ch,i) => { if (time+.02 >= ch.start) key = i; });
    if (key===current) return;
    const list = $("film-chapters");
    list.children[current]?.removeAttribute("aria-current");
    current = key;
    const now = list.children[current];
    now.setAttribute("aria-current","true");
    if (cinema.open) centerItem(list,now,true);
  }
  let playback = 0;
  function watch(ch) {
    const request = ++playback;
    if (!cinema.open) cinema.showModal();
    if (!movie.getAttribute("src") || movie.error) {
      movie.poster = url(ch.photos[0],"card");
      movie.src = film.src;
    }
    $("film-status").hidden = true;
    const seek = () => {
      if (request !== playback) return;
      movie.currentTime = ch.start;
      current = -1;
      for (const c of $("film-chapters").children) c.removeAttribute("aria-current");
      activeCue();
    };
    if (movie.readyState >= 1) seek();
    else movie.addEventListener("loadedmetadata", seek,{once:true});
    const promise = movie.play();
    if (promise) promise.catch(() => {
      if (request!==playback || movie.error) return;
      $("film-status").textContent = "请点播放器中的播放按钮";
      $("film-status").hidden = false;
    });
  }
  movie.addEventListener("playing",()=>{$("film-status").hidden = true;});
  movie.addEventListener("timeupdate",activeCue);
  movie.addEventListener("error",()=>{
    const link=el("a","","直接打开影片");
    link.href=film.src;
    link.target="_blank";
    link.rel="noopener";
    $("film-status").replaceChildren("浏览器暂时无法播放。",link);
    $("film-status").hidden=false;
  });
  cinema.addEventListener("close",()=>{ ++playback; movie.pause(); });
  document.addEventListener("click", e => {
    const button=e.target.closest("button");
    if (!button) return;
    const data=button.dataset;
    if ("cue" in data) return watch(chapters[Number(data.cue)]);
    if (!("photo" in data || "album" in data || "watch" in data)) return;
    if ("photo" in data) openPhoto(button,Number(data.photo));
    if ("watch" in data) watch(byKey.get(data.watch));
    if ("album" in data) {
      if (cinema.open) cinema.close();
      const fromPhoto = viewer.open;
      if (fromPhoto) viewer.close();
      renderAlbum(fromPhoto && originField ? fieldChapters : chapters);
      if (!album.open) { album.showModal(); album.scrollTop = 0; }
      if (fromPhoto) {
        select.value = series[selected].chapter.key;
        jumpToPhoto(album.querySelector('[data-photo="' + series[selected].id + '"]'));
      } else if (album.scrollTop === 0) select.selectedIndex = 0;
    }
  });
  for (const modal of [cinema,viewer,album]) {
    modal.addEventListener("click",e=>{
      if (e.target!==modal) return;
      const b=modal.getBoundingClientRect();
      if (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) modal.close();
    });
  }
})();
