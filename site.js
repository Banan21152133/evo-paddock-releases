// EVO Paddock site: launcher replica, in-game scene, scroll reveal, latest release from the public releases repo.
(function () {
  "use strict";
  var REPO = "MeAssDev/evo-paddock-releases";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- fixed-size mockups scaled to their column ----
  function fit(el, w, h) {
    var box = el.parentElement;
    function apply() {
      var s = Math.min(1, box.clientWidth / w);
      el.style.transform = "scale(" + s + ")";
      box.style.height = Math.ceil(h * s) + "px";
    }
    apply();
    window.addEventListener("resize", apply);
  }
  fit($("#win"), 1200, 740);
  fit($("#game"), 960, 540);

  // ---- scroll reveal (the launcher's PageIn) + active top link ----
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
    var links = $$("#topnav a");
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { so.observe(s); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  // ---- the launcher's NameGradientConverter, same palettes and hash ----
  var PAL = [["#3A0F1A", "#E0213F"], ["#0E2240", "#2F80ED"], ["#2B1440", "#9B51E0"], ["#0D3328", "#27AE60"], ["#3D2A08", "#F2994A"],
    ["#102A36", "#2D9CDB"], ["#3B0E2E", "#EB5797"], ["#262626", "#8E9AAF"], ["#33200A", "#F2C94C"], ["#0B2E2E", "#1ABC9C"]];
  function nameGradient(el, name, firstWordOnly) {
    var s = (firstWordOnly ? name.split(" ")[0] : name).toLowerCase(), h = 17;
    for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    var p = PAL[Math.abs(h % PAL.length)];
    el.style.setProperty("--a", p[0]);
    el.style.setProperty("--b", p[1]);
    return p;
  }
  $$(".vcard.car").forEach(function (c) { nameGradient(c, c.dataset.name, true); });
  $$(".vcard.track").forEach(function (c) { nameGradient(c, c.dataset.name, false); });

  // ---- launcher window ----
  var win = $("#win"), touched = false;
  function touch() { touched = true; }
  win.addEventListener("pointerdown", touch);

  var secs = $$("#wnav button");
  function show(id) {
    secs.forEach(function (b) { b.classList.toggle("on", b.dataset.sec === id); });
    $$(".w-sec", win).forEach(function (s) { s.classList.toggle("on", s.dataset.sec === id); });
  }
  secs.forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.sec); }); });

  // car / track pickers – real previews and names from data/data.json when present (exported from EVO Paddock's cache)
  var cars = [{ name: "Porsche 992 GT3 R", brand: "Porsche" }, { name: "BMW M4 GT3", brand: "BMW" }, { name: "Ferrari 296 GT3", brand: "Ferrari" },
    { name: "Mazda MX-5 ND Cup", brand: "Mazda" }, { name: "Porsche 911 GT3 RS (992)", brand: "Porsche" }, { name: "BMW M4 CSL", brand: "BMW" }];
  var tracks = [{ name: "Brands Hatch", layouts: ["Grand Prix", "Indy"] }, { name: "Imola", layouts: ["Grand Prix"] }, { name: "Monza", layouts: ["Grand Prix"] },
    { name: "Spa-Francorchamps", layouts: ["Grand Prix"] }, { name: "Nürburgring", layouts: ["GP", "Sprint"] }];
  var ci = 0, ti = 0, li = 0;
  function img(url) { return url ? "url('" + encodeURI(url).replace(/'/g, "%27") + "')" : ""; }
  function lapFor(a, b) { var t = 82 + ((a * 7 + b * 13) % 31) + ((a * 37 + b * 11) % 1000) / 1000; return Math.floor(t / 60) + ":" + ("0" + (t % 60).toFixed(3)).slice(-6); }
  function paintCard(card, item, isCar) {
    var p = nameGradient(card, item.name, isCar);
    card.style.backgroundImage = item.image ? img(item.image) + ", linear-gradient(45deg," + p[0] + "," + p[1] + ")" : "";
    card.classList.toggle("has-img", !!item.image);
    return p;
  }
  function setCar(i) {
    ci = i; var car = cars[ci], c = $("#carCard");
    var p = paintCard(c, car, true);
    $(".ghostword", c).textContent = car.name.split(" ")[0];
    $("#carName").textContent = car.name;
    $("#carCombo span").textContent = car.name;
    if (!tracks[ti].image) $("#loadHead").style.background = "linear-gradient(45deg," + p[0] + "," + p[1] + ")";
    refreshStats();
  }
  function setTrack(i) {
    ti = i; li = 0; var t = tracks[ti], c = $("#trackCard");
    paintCard(c, t, false);
    $("#trackName").textContent = t.name;
    showLayout();
    var lh = $("#loadHead");
    lh.classList.toggle("has-img", !!t.image);
    if (t.image) lh.style.background = img(t.image) + " center/cover";
    refreshStats();
  }
  function refreshStats() {
    $("#best1").textContent = lapFor(0, ti);
    $("#best2").textContent = lapFor(ci + 1, ti);
    var lay = (tracks[ti].layouts || [])[li];
    $("#loadTitle").textContent = tracks[ti].name + (lay ? " · " + (lay.name || lay) : "");
    $("#loadCar").textContent = cars[ci].name;
  }
  function layoutName(l) { return l ? (typeof l === "string" ? l : l.name + (l.lengthKm ? " · " + l.lengthKm.toFixed(2) + " km" : "")) : ""; }
  function showLayout() {
    var t = tracks[ti], l = (t.layouts || [])[li];
    $("#layoutCombo span").textContent = layoutName(l);
    var im = (l && l.image) || t.image;
    if (im) { $("#trackCard").style.backgroundImage = img(im); $("#loadHead").style.background = img(im) + " center/cover"; }
  }
  $("#layoutCombo").addEventListener("click", function () {
    var ls = tracks[ti].layouts || []; if (!ls.length) return;
    li = (li + 1) % ls.length; showLayout(); refreshStats();
  });

  // picker overlay: brands → tiles, like CarPickerOverlay
  function openPicker(isCar) {
    var grid = $("#pkGrid"), list = isCar ? cars : tracks, last = null;
    grid.textContent = "";
    $("#pkTitle").textContent = isCar ? "CHOOSE A CAR" : "CHOOSE A TRACK";
    $("#pkCount").textContent = list.length + (isCar ? " cars" : " tracks") + " from the game";
    var order = list.map(function (x, i) { return i; });
    if (isCar) order.sort(function (a, b) { return (list[a].brand || "").localeCompare(list[b].brand || "") || list[a].name.localeCompare(list[b].name); });
    order.forEach(function (i) {
      var it = list[i];
      if (isCar && it.brand && it.brand !== last) { last = it.brand; grid.appendChild(Object.assign(document.createElement("div"), { className: "pk-brand", textContent: it.brand.toUpperCase() })); }
      var tile = document.createElement("div");
      tile.className = "pk-tile" + (i === (isCar ? ci : ti) ? " on" : "");
      var p = nameGradient(tile, it.name, isCar);
      if (it.image) tile.style.backgroundImage = img(it.image) + ", linear-gradient(45deg," + p[0] + "," + p[1] + ")";
      var nm = document.createElement("div"); nm.className = "vname";
      var t = document.createElement("span"); t.textContent = it.name;
      var sub = isCar ? it["class"] : [it.country, it.layouts && it.layouts.length ? (it.layouts.length > 1 ? it.layouts.length + " layouts" : layoutName(it.layouts[0])) : ""].filter(Boolean).join(" · ");
      if (sub) { var sm = document.createElement("small"); sm.textContent = sub; t.appendChild(sm); }
      nm.appendChild(t); tile.appendChild(nm);
      tile.addEventListener("click", function () { (isCar ? setCar : setTrack)(i); $("#picker").hidden = true; });
      grid.appendChild(tile);
    });
    $("#picker").hidden = false; grid.scrollTop = 0;
  }
  $("#carCard").addEventListener("click", function () { openPicker(true); });
  $("#carCombo").addEventListener("click", function () { openPicker(true); });
  $("#trackCard").addEventListener("click", function () { openPicker(false); });
  $("#pkClose").addEventListener("click", function () { $("#picker").hidden = true; });

  fetch("data/data.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    function path(x) { return x ? "data/" + x.replace(/^\.?\/?(data\/)?/, "") : ""; }
    if (d.cars && d.cars.length) {
      cars = d.cars.map(function (c) { return { name: c.name, brand: c.brand || c.name.split(" ")[0], "class": [c["class"], c.year].filter(Boolean).join(" · "), image: path(c.image) }; });
      var pref = cars.findIndex(function (c) { return c.name === "BMW M4 GT3"; }); if (pref < 0) pref = cars.findIndex(function (c) { return /GT3/.test(c.name); });
      setCar(pref < 0 ? 0 : pref);
      var road = cars.find(function (c) { return c.name === "BMW M4 CSL"; }) || cars[0];
      var fc = $(".f-side .vcard");
      paintCard(fc, road, true);
      $(".vname span", fc).textContent = road.name; $(".ghostword", fc).textContent = road.brand;
    }
    if (d.tracks && d.tracks.length) {
      tracks = d.tracks.map(function (t) {
        var ls = (t.layouts || []).map(function (l) { return typeof l === "string" ? { name: l } : { name: l.name, lengthKm: l.lengthKm, image: path(l.image) }; });
        return { name: t.name, country: t.country, layouts: ls, image: path(t.image) };
      });
      var bh = tracks.findIndex(function (t) { return /brands/i.test(t.name); });
      setTrack(bh < 0 ? 0 : bh);
    }
    var fr = d.freeroam;
    if (fr && fr.image) {
      var map = $("#map");
      $$(".pin", map).forEach(function (p) { map.removeChild(p); });
      map.classList.add("has-img");
      var frame = document.createElement("div"); frame.className = "map-frame";
      frame.style.aspectRatio = (fr.imageWidth || 1800) + " / " + (fr.imageHeight || 1440);
      frame.style.backgroundImage = img(path(fr.image));
      map.appendChild(frame);
      (fr.towns || []).forEach(function (tw) {
        var l = document.createElement("span"); l.className = "town s" + (tw.size || 1);
        l.style.left = (tw.x * 100) + "%"; l.style.top = (tw.y * 100) + "%"; l.textContent = tw.name;
        frame.appendChild(l);
      });
      var first = null;
      (fr.spawns || []).forEach(function (sp) {
        var b = document.createElement("button");
        b.className = "pin"; b.style.left = (sp.x * 100) + "%"; b.style.top = (sp.y * 100) + "%";
        b.title = sp.name; b.setAttribute("aria-label", sp.name);
        b.addEventListener("click", function () { $$(".pin", frame).forEach(function (x) { x.classList.toggle("on", x === b); }); $("#spawnName").textContent = sp.name; });
        frame.appendChild(b);
        if (!first || sp.name === "Touristenfahrten") first = [b, sp];
      });
      if (first) { first[0].classList.add("on"); $("#spawnName").textContent = first[1].name; }
      $(".maplbl", map).textContent = (fr.name || "Eifel").toUpperCase() + " · " + (fr.spawns || []).length + " CAR PARKS";
    }
    var nl = tracks.reduce(function (n, t) { return n + (t.layouts || []).length; }, 0);
    $("#wstatus").textContent = "Ready – " + cars.length + " cars, " + tracks.length + " tracks (" + nl + " layouts), 1 Free Roam world";
  }).catch(function () { /* no exported data: vector placeholders, as the app shows without previews */ });

  // combos that cycle through options
  $$("[data-cycle]").forEach(function (c) {
    var opts = c.dataset.cycle.split("|"), i = 0;
    c.addEventListener("click", function () { i = (i + 1) % opts.length; $("span", c).textContent = opts[i]; });
  });

  // sliders
  function slider(id, out, fmt) {
    var r = $("#" + id);
    function upd() {
      r.style.setProperty("--p", ((r.value - r.min) / (r.max - r.min) * 100) + "%");
      $("#" + out).textContent = fmt(+r.value);
    }
    r.addEventListener("input", upd); upd();
  }
  slider("tod", "tval", function (v) { var m = v * 15; return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + m % 60).slice(-2); });
  slider("tsp", "sval", function (v) { return "×" + v; });
  slider("tmp", "cval", function (v) { return v + " °C"; });
  slider("wnd", "wval", function (v) { return (v / 10).toFixed(1); });

  // session modes
  var sess = {
    "PRACTICE": "Practice · 60 min · start in the pit lane",
    "HOTLAP": "Hotlap · unlimited laps · flying start",
    "HOT STINT": "Hot stint · 10 laps · tyre and fuel wear",
    "QUICK RACE": "Quick race · 10 laps · 15 AI opponents · grid start",
    "WEEKEND": "Race weekend · practice, qualifying, race"
  };
  function tabs(sel, cb) {
    $$(sel).forEach(function (t, i, all) {
      t.addEventListener("click", function () { all.forEach(function (x) { x.classList.toggle("on", x === t); }); if (cb) cb(t, i); });
    });
  }
  tabs("#modes span", function (t) { $("#sessInfo").textContent = sess[t.textContent] || ""; });
  tabs(".smalltabs span"); tabs("#finish span", function (t, i) { $(".showcar").style.filter = ["", "saturate(1.2) brightness(1.1) drop-shadow(0 26px 18px rgba(0,0,0,.7))", "saturate(.7) brightness(.85) drop-shadow(0 26px 18px rgba(0,0,0,.7))"][i]; });
  tabs("#doors span", function (t, i) { $(".showcar").classList.toggle("doors", i === 1); });
  tabs(".cats span"); tabs(".filters .seg span");

  // loading popup – the steps the app reads from the game log
  var loadSteps = [
    [0.08, "Starting Assetto Corsa EVO…"], [0.28, "Game is up – loading the session…"], [0.55, "Loading the track…"],
    [0.8, "Loading the car…"], [1, "On track. Have a good drive!"]
  ];
  var timers = [];
  function launch() {
    timers.forEach(clearTimeout); timers = [];
    var load = $("#load"), bar = $("#loadBar"), msg = $("#loadMsg"), spin = $("#spin");
    load.hidden = false; spin.className = "spin"; bar.style.transform = "scaleX(0)";
    loadSteps.forEach(function (s, i) {
      timers.push(setTimeout(function () {
        bar.style.transform = "scaleX(" + s[0] + ")"; msg.textContent = s[1];
        if (i === 1) { $("#gdot").classList.add("on"); $("#gtext").textContent = "game running"; }
        if (i === loadSteps.length - 1) spin.className = "spin done";
      }, reduced ? 0 : 200 + i * 900));
    });
  }
  $("#go").addEventListener("click", launch);
  $$("[data-go]").forEach(function (b) { b.addEventListener("click", launch); });
  $("#loadClose").addEventListener("click", function () { $("#load").hidden = true; });

  // free roam
  $$(".pin").forEach(function (p) {
    p.addEventListener("click", function () {
      $$(".pin").forEach(function (x) { x.classList.toggle("on", x === p); });
      $("#spawnName").textContent = p.dataset.name;
    });
  });
  $$(".tg, .sw, .chk").forEach(function (t) { t.addEventListener("click", function () { t.classList.toggle("on"); }); });

  // showroom: paint and drag-to-turn
  $$("#sw button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("#sw button").forEach(function (x) { x.classList.toggle("on", x === b); });
      var cs = getComputedStyle(b);
      $("#p0").setAttribute("stop-color", cs.getPropertyValue("--c").trim());
      $("#p1").setAttribute("stop-color", cs.getPropertyValue("--d").trim());
    });
  });
  (function () {
    var st = $("#stage3d"), car = $(".showcar"), x0 = null, flip = 1, zoom = 1;
    st.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    window.addEventListener("pointerup", function () { x0 = null; });
    st.addEventListener("pointermove", function (e) {
      if (x0 === null) return;
      var d = (e.clientX - x0) / 120;
      var s = Math.cos(d * Math.PI / 2) * flip;
      car.style.transform = "scale(" + zoom + ") scaleX(" + (Math.abs(s) < .08 ? .08 * Math.sign(s || 1) : s) + ")";
      if (Math.abs(d) >= 2) { flip = -flip; x0 = e.clientX; }
    });
    st.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoom = Math.max(.7, Math.min(1.25, zoom - e.deltaY / 1000));
      car.style.transform = "scale(" + zoom + ")";
    }, { passive: false });
  })();

  // mods: drop highlight and install
  (function () {
    var dz = $("#dz");
    ["dragenter", "dragover"].forEach(function (ev) { win.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add("hot"); show("content"); touch(); }); });
    ["dragleave", "drop"].forEach(function (ev) { win.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove("hot"); }); });
    $("#inst").addEventListener("click", function () {
      var n = $$(".popup .chk.on").length;
      $(".popup .h2").textContent = n ? "Installed " + n + (n === 1 ? " item" : " items") + " ✓" : "Nothing selected";
      $("#wdrop i").textContent = "0";
      $("#wstatus").textContent = n ? "Installed: " + n + " – mods are ready in the game" : "Nothing selected";
    });
  })();

  // graphics presets
  var presets = [
    [false, "DLSS – Performance", false, false, "Low", "Off", "Low", "Off"],
    [true, "DLSS – Quality", true, false, "Medium", "Low", "Medium", "120"],
    [false, "DLSS – Quality", true, false, "Medium", "Medium", "Medium", "Off"],
    [false, "DLAA", true, false, "High", "High", "High", "Off"],
    [false, "Native", true, true, "Ultra", "Ultra", "Ultra", "60"]
  ];
  tabs("#presets span", function (t, i) {
    var p = presets[i], sws = $$(".cols .sw"), cbs = $$(".cols .combo span");
    sws[0].classList.toggle("on", p[0]); sws[1].classList.toggle("on", p[2]); sws[2].classList.toggle("on", p[3]);
    cbs[0].textContent = p[1]; cbs[1].textContent = p[4]; cbs[2].textContent = p[5]; cbs[3].textContent = p[6]; cbs[4].textContent = p[7];
  });

  // auto tour through the launcher until the visitor clicks it
  if (!reduced && "IntersectionObserver" in window) {
    var order = ["drive", "free", "show", "content", "online", "settings"], k = 0, tour = null;
    new IntersectionObserver(function (es) {
      var vis = es[0].isIntersecting;
      if (vis && !tour) tour = setInterval(function () { if (touched || !$("#load").hidden) return; k = (k + 1) % order.length; show(order[k]); }, 4200);
      if (!vis && tour) { clearInterval(tour); tour = null; }
    }, { threshold: .5 }).observe(win);
  }

  // ---- in-game scene: live values ----
  (function () {
    var leds = $("#gleds");
    for (var i = 0; i < 15; i++) leds.appendChild(document.createElement("i"));
    var L = $$("i", leds), path = $("#gpath"), dot = $("#gcar"), len = path.getTotalLength();
    var t0 = performance.now(), lapStart = 84.381;
    function fmt(t) { return Math.floor(t / 60) + ":" + ("0" + (t % 60).toFixed(3)).slice(-6); }
    function frame(now) {
      var t = (now - t0) / 1000;
      var cyc = (t % 3.2) / 3.2, gear = 3 + Math.floor((t / 3.2) % 3);
      var rpm = 4200 + cyc * 3600, n = Math.round(cyc * 15);
      L.forEach(function (e, j) { e.className = j < n ? (j < 8 ? "g" : j < 12 ? "y" : "r") : ""; });
      $("#grpm").textContent = Math.round(rpm / 10) * 10 >= 1000 ? (Math.round(rpm / 10) * 10).toLocaleString("en-US").replace(",", " ") : rpm;
      $("#ggear").textContent = gear;
      $("#gspd").textContent = Math.round(90 + gear * 22 + cyc * 26);
      $("#gcur").textContent = fmt(lapStart + t);
      var d = -0.312 + Math.sin(t / 2.3) * 0.18;
      var g = $("#gdelta"); g.textContent = (d < 0 ? "−" : "+") + Math.abs(d).toFixed(3); g.style.color = d < 0 ? "var(--good)" : "var(--acc)";
      var bar = $("#gdbar"), w = Math.min(50, Math.abs(d) * 120);
      bar.style.width = w + "%"; bar.style.left = d < 0 ? "50%" : (50 - w) + "%"; bar.style.background = d < 0 ? "var(--good)" : "var(--acc)";
      var pt = path.getPointAtLength(((t * 60) % len));
      dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y);
      requestAnimationFrame(frame);
    }
    if (!reduced) {
      var started = false;
      new IntersectionObserver(function (es) { if (es[0].isIntersecting && !started) { started = true; requestAnimationFrame(frame); } }).observe($("#game"));
    }
    var map = { "Tachometer": ".g-rpm", "Lap times": ".g-times", "Tyres": ".g-tyres", "Track map": ".g-map", "CMRT Essential HUD": ".g-delta" };
    $$(".g-app").forEach(function (a) {
      a.addEventListener("click", function () {
        a.classList.toggle("on");
        var w = map[a.childNodes[1].textContent.trim()];
        if (w) $(w, $("#game")).classList.toggle("off", !a.classList.contains("on"));
      });
    });
    var fuel = $$(".g-app")[3]; // fuel app starts off and has no widget in the scene
    fuel.title = "Fuel";
    $$(".g-prof b").forEach(function (b) { b.addEventListener("click", function () { $$(".g-prof b").forEach(function (x) { x.classList.toggle("on", x === b); }); }); });
  })();

  // ---- latest release + changes ----
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function items(body) {
    return (body || "").split(/\r?\n/).filter(function (l) { return /^\s*[-*]\s+/.test(l); })
      .map(function (l) { return l.replace(/^\s*[-*]\s+/, "").replace(/[`*]/g, ""); });
  }
  fetch("https://api.github.com/repos/" + REPO + "/releases?per_page=8")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (list) {
      list = list.filter(function (r) { return !r.draft && /^v\d/.test(r.tag_name); });
      if (!list.length) { renderChanges({}); return; }
      var latest = list[0], ver = latest.tag_name.replace(/^v/, "");
      var exe = (latest.assets || []).filter(function (a) { return /\.exe$/i.test(a.name); })[0];
      $("#ver").textContent = "v" + ver + (exe ? " · " + Math.round(exe.size / 1048576) + " MB" : "") + " · Windows 10/11";
      $("#relpill").textContent = "v" + ver;
      $(".dot", $("#relpill").parentNode).classList.add("on");
      $$(".vnum").forEach(function (v) { v.textContent = ver; });
      if (exe) $$(".dl-link").forEach(function (a) { a.href = exe.browser_download_url; });

      var dates = {};
      list.forEach(function (r) { dates[r.tag_name.replace(/^v/, "")] = r.published_at; });
      renderChanges(dates);
    })
    .catch(function () { renderChanges({}); });

  // English notes live next to the page (changelog.md); release dates come from GitHub when available.
  var rendered = false;
  function renderChanges(dates) {
    if (rendered) return; rendered = true;
    fetch("changelog.md").then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (md) {
      var secs = md.split(/^## /m).slice(1).slice(0, 4);
      if (!secs.length) return;
      var box = $("#changes"); box.textContent = "";
      secs.forEach(function (sec, i) {
        var ver = sec.split(/\r?\n/)[0].trim();
        var card = el("article", "card rel"), head = el("header");
        head.appendChild(el("h3", null, "v" + ver));
        if (i === 0) head.appendChild(el("span", "pill new", "latest"));
        if (dates[ver]) {
          var t = el("time", null, new Date(dates[ver]).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
          t.dateTime = dates[ver]; head.appendChild(t);
        }
        card.appendChild(head);
        var ul = el("ul"), it = items(sec);
        (it.length ? it : ["Fixes and improvements."]).forEach(function (s) { ul.appendChild(el("li", null, s)); });
        card.appendChild(ul); box.appendChild(card);
      });
    }).catch(function () { /* keep the static link */ });
  }
})();
