/* ============================================================
 * AI 批量处理 · 本地交互层
 * 作用：真上传 → 队列 → 逐条处理 → 进度条 → 结果可展开 → 导入商品库
 * ============================================================ */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  function tip(msg, ok) {
    var t = document.querySelector(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    t.style.background = ok === false ? "#c0392b" : "";
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* 预置样本：用户不选文件也能演示 */
  var SAMPLES = [
    { name: "bag_canvas_013.jpg",   size: "1.2 MB", cat: "箱包 / 双肩包",
      title: "Retro Canvas Backpack · 16oz Heavyweight Commuter Daypack" },
    { name: "shoes_running_014.jpg", size: "0.8 MB", cat: "运动 / 跑鞋",
      title: "Lightweight Breathable Running Shoes · Cushioned Road Trainer" },
    { name: "cream_repair_015.jpg",  size: "2.1 MB", cat: "美妆 / 面霜",
      title: "Ceramide Barrier Repair Cream · 50ml Daily Moisturizer" },
    { name: "lipstick_matte_016.jpg", size: "1.5 MB", cat: "美妆 / 口红",
      title: "Velvet Matte Lipstick · Long-Lasting Non-Drying Formula" },
    { name: "nuts_mixed_017.jpg",    size: "0.9 MB", cat: "食品 / 坚果",
      title: "Daily Mixed Nuts Gift Box · 30 Individual Packs" },
    { name: "blocks_wood_020.jpg",   size: "1.8 MB", cat: "母婴 / 玩具",
      title: "Wooden Building Blocks Set · 100 Pcs Montessori Toy" }
  ];

  var queue = [];      /* {name, size, cat, title, state} */
  var running = false;

  /* ---------- 渲染表格 ---------- */
  function render() {
    var tb = $("tableBody");
    if (!tb) return;

    if (!queue.length) {
      tb.innerHTML = '<tr><td colspan="4" class="empty-row">还没有待处理的图片，点击上方区域选择，或直接点「开始批量处理」载入示例</td></tr>';
      updateBar(0, 0);
      return;
    }

    var h = "";
    for (var i = 0; i < queue.length; i++) {
      var it = queue[i];
      var stCls = it.state === "done" ? "st-done" : it.state === "run" ? "st-run" : "st-wait";
      var stTxt = it.state === "done" ? "已完成" : it.state === "run" ? "处理中" : "等待处理";
      var act = it.state === "done"
        ? '<button class="button small" data-view="' + i + '">查看结果</button>'
        : '<span class="muted">—</span>';

      h += '<tr data-idx="' + i + '">'
        + '<td><span class="fname">' + it.name + '</span>'
        + (it.state === "done" ? '<div class="fresult" data-res="' + i + '"><span class="fcat">' + it.cat + '</span>' + it.title + "</div>" : "")
        + "</td>"
        + '<td class="mono">' + it.size + "</td>"
        + '<td><span class="bstatus ' + stCls + '">' + stTxt + "</span></td>"
        + "<td>" + act + "</td>"
        + "</tr>";
    }
    tb.innerHTML = h;

    /* 绑定查看结果 */
    var vs = tb.querySelectorAll("[data-view]");
    for (var k = 0; k < vs.length; k++) {
      vs[k].addEventListener("click", function () {
        var idx = parseInt(this.getAttribute("data-view"), 10);
        var box = tb.querySelector('[data-res="' + idx + '"]');
        if (box) box.classList.toggle("open");
      });
    }

    var done = 0;
    for (var m = 0; m < queue.length; m++) if (queue[m].state === "done") done++;
    updateBar(done, queue.length);
  }

  function updateBar(done, total) {
    var bar = $("progressBar"), txt = $("progressText");
    var pct = total ? Math.round(done / total * 100) : 0;
    if (bar) bar.style.width = pct + "%";
    if (txt) txt.textContent = total ? done + " / " + total + "　" + pct + "%" : "尚未开始";
  }

  /* ---------- 载入示例 ---------- */
  function loadSamples() {
    if (queue.length) return;
    for (var i = 0; i < SAMPLES.length; i++) {
      queue.push({
        name: SAMPLES[i].name, size: SAMPLES[i].size,
        cat: SAMPLES[i].cat, title: SAMPLES[i].title, state: "wait"
      });
    }
    render();
  }

  /* ---------- 真上传 ---------- */
  function addFiles(files) {
    if (!files || !files.length) return;
    var limit = 20 - queue.length;
    var added = 0;
    for (var i = 0; i < files.length && added < limit; i++) {
      var f = files[i];
      var mb = f.size / 1048576;
      var sample = SAMPLES[(queue.length + i) % SAMPLES.length];
      var cat = sample.cat, title = sample.title;
      if (window.SELLER_VISION && window.SELLER_VISION.titleFor) {
        var g = window.SELLER_VISION.titleFor(f.name);
        cat = g.cat;
        title = g.title;
      }
      queue.push({
        name: f.name,
        size: mb >= 1 ? mb.toFixed(1) + " MB" : Math.round(f.size / 1024) + " KB",
        cat: cat,
        title: title,
        state: "wait"
      });
      added++;
    }
    if (files.length > limit) tip("单次最多 20 张，已忽略多余的 " + (files.length - limit) + " 张", false);
    render();
  }

  /* ---------- 开始批量 ---------- */
  function start() {
    if (running) return;
    if (!queue.length) loadSamples();

    var btn = $("batchBtn");
    var pending = [];
    for (var i = 0; i < queue.length; i++) if (queue[i].state !== "done") pending.push(i);
    if (!pending.length) { tip("全部已处理完成"); return; }

    running = true;
    if (btn) { btn.disabled = true; btn.textContent = "批量处理中…"; }

    var k = 0;
    function step() {
      if (k >= pending.length) {
        running = false;
        if (btn) { btn.disabled = false; btn.textContent = "重新处理"; }
        tip("全部 " + queue.length + " 张处理完成");
        var imp = $("importAll");
        if (imp) imp.style.display = "inline-flex";
        return;
      }
      var idx = pending[k];
      queue[idx].state = "run";
      render();
      setTimeout(function () {
        queue[idx].state = "done";
        render();
        k++;
        step();
      }, 900);
    }
    step();
  }

  /* ---------- 导入商品库 ---------- */
  function importAll() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem("md_ai_products") || "[]") || []; } catch (e) { list = []; }
    var n = 0;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].state !== "done") continue;
      list.unshift({
        name: queue[i].title.split("·")[0].trim(),
        price: (Math.random() * 40 + 12).toFixed(2),
        image: "images/goods/goods013.jpg",
        time: Date.now()
      });
      n++;
    }
    try { localStorage.setItem("md_ai_products", JSON.stringify(list.slice(0, 30))); } catch (e) {}
    tip("已导入 " + n + " 件商品到商品库");
  }

  /* ---------- 初始化 ---------- */
  function init() {
    var dz = $("dropZone"), fi = $("fileInput");
    if (dz && fi) {
      dz.addEventListener("click", function () { fi.click(); });
      fi.addEventListener("change", function () { addFiles(this.files); this.value = ""; });
      dz.addEventListener("dragover", function (e) { e.preventDefault(); dz.classList.add("drag"); });
      dz.addEventListener("dragleave", function () { dz.classList.remove("drag"); });
      dz.addEventListener("drop", function (e) {
        e.preventDefault(); dz.classList.remove("drag");
        addFiles(e.dataTransfer.files);
      });
    }

    var btn = $("batchBtn");
    if (btn) btn.addEventListener("click", start);

    var imp = $("importAll");
    if (imp) imp.addEventListener("click", importAll);

    var clr = $("clearAll");
    if (clr) clr.addEventListener("click", function () {
      if (running) { tip("处理中，请稍候", false); return; }
      queue = [];
      render();
      var im = $("importAll");
      if (im) im.style.display = "none";
      tip("列表已清空");
    });

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
