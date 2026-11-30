/* ============================================================
   AI 智能翻译页交互层（本地演示）
   - 字符数实时统计
   - 按原文关键词匹配预置译稿，命中即输出对应译文；未命中走通用模板
   - 支持润色（输出更精炼的电商口吻版本）
   - 复制 / 清空 / 载入示例
   ============================================================ */
(function () {
  "use strict";

  var SAMPLES = [
    {
      keys: ["dress", "knit", "v-neck", "ribbed"],
      label: "女装 · 连衣裙",
      h3: "灰蓝色罗纹针织连衣裙",
      p1: "采用柔软弹力面料，简洁 V 领设计，贴合身形的剪裁兼顾全天穿着的舒适感，可轻松搭配西装外套或轻薄大衣。",
      p2: "罗纹针织 · V 领 · 弹力面料 · 通勤穿搭",
      polish: "灰蓝色罗纹针织连衣裙，柔软弹力面料上身不紧绷，简洁 V 领修饰颈部线条。修身版型兼顾全天舒适度，外搭西装或轻薄大衣即可切换通勤与日常场景。",
      polishP2: "罗纹针织 · V 领修饰 · 高弹不勒 · 通勤百搭"
    },
    {
      keys: ["bag", "canvas", "backpack", "shoulder"],
      label: "箱包 · 双肩包",
      h3: "日系复古帆布双肩包",
      p1: "选用 16oz 加厚帆布，面料挺括耐磨不易变形。米白包身搭配藏青拼色口袋，日系复古风格，内置独立电脑隔层与多个收纳袋，18L 容量可装下 14 英寸笔记本、水杯与折叠伞。",
      p2: "加厚帆布 · 大容量 · 电脑隔层 · 减压肩带",
      polish: "16oz 加厚帆布双肩包，挺括耐磨久用不变形。米白配藏青的日系复古配色，内置电脑隔层与多口袋收纳，18L 容量轻松装下笔记本、水杯与折叠伞。加宽减压肩带，通勤上课久背不勒肩。",
      polishP2: "加厚帆布 · 18L 大容量 · 独立电脑层 · 减压肩带"
    },
    {
      keys: ["cream", "skin", "moistur", "ceramide", "sensitive"],
      label: "美妆 · 面霜",
      h3: "保湿修护面霜 50g",
      p1: "专为屏障受损与敏感肌设计，核心成分为神经酰胺、泛醇与角鲨烷，帮助补充皮脂膜、缓解干燥紧绷与换季泛红。轻盈乳霜质地，推开即化，上脸不厚重不闷痘，四季可用。",
      p2: "神经酰胺 · 舒缓泛红 · 敏感肌适用 · 无香精",
      polish: "神经酰胺修护面霜，针对屏障受损与敏感肌，补充皮脂膜、缓解干燥紧绷与换季泛红。轻盈乳霜质地推开即化，上脸清爽不闷痘，四季可用。无香精、无酒精、无色素。",
      polishP2: "神经酰胺 · 屏障修护 · 舒缓泛红 · 敏感肌友好"
    },
    {
      keys: ["shoe", "running", "sneaker", "mesh", "sport"],
      label: "鞋靴 · 跑鞋",
      h3: "轻量透气飞织跑鞋",
      p1: "鞋面采用一体飞织工艺，透气孔密度高，夏季长时间穿着也不闷脚。EVA 发泡中底提供柔软回弹，落地缓震明显，单只重量约 210g，适合 5 公里以内的慢跑与日常步行。",
      p2: "飞织透气 · EVA 缓震 · 轻量 210g · 防滑底",
      polish: "一体飞织鞋面，透气孔密度高，夏天久穿不闷脚。EVA 发泡中底柔软回弹，落地缓震明显，单只仅 210g，轻量不累脚。鞋头加固防撞，菱形防滑纹路湿滑地面也稳。",
      polishP2: "飞织透气 · EVA 缓震 · 轻量 210g · 防滑耐磨"
    },
    {
      keys: ["nut", "almond", "cashew", "snack", "gift"],
      label: "食品 · 坚果",
      h3: "每日坚果混合礼盒 750g",
      p1: "含巴旦木、腰果、核桃仁与蔓越莓干四种坚果果干，独立小包装共 30 袋，每天一袋方便携带。低温烘焙工艺保留坚果原香，不加香精与防腐剂，适合办公零食、儿童加餐或节日送礼。",
      p2: "四种坚果 · 独立小包 · 低温烘焙 · 送礼体面",
      polish: "巴旦木、腰果、核桃仁配蔓越莓干，30 袋独立小包装，每天一袋随手带走。低温烘焙锁住坚果原香，不添加香精与防腐剂。办公加餐、儿童零食、节日送礼都合适。",
      polishP2: "四种坚果 · 30 袋独立装 · 低温烘焙 · 无添加"
    }
  ];

  var GENERIC = {
    label: "通用",
    h3: "商品描述译文",
    p1: "已按跨境电商商品详情规范完成翻译，保留原文信息层级，统一专业术语译法，并调整为符合目标市场阅读习惯的表达方式。",
    p2: "专业术语 · 规范表达 · 本地化改写",
    polish: "已按跨境电商商品详情规范完成翻译与润色，信息层级保持完整，术语统一，句式调整为符合目标市场阅读习惯的表达。",
    polishP2: "术语统一 · 本地化表达 · 阅读顺畅"
  };

  var LANG_MAP = { "英语": "英语", "简体中文": "简体中文", "繁体中文": "繁体中文", "日语": "日语", "德语": "德语", "西班牙语": "西班牙语" };

  var polished = false;

  function $(id) { return document.getElementById(id); }

  function tip(msg) {
    var exist = document.querySelector(".toast");
    if (exist) {
      exist.textContent = msg;
      exist.classList.add("show");
      setTimeout(function () { exist.classList.remove("show"); }, 2200);
      return;
    }
    var n = document.createElement("div");
    n.textContent = msg;
    n.style.cssText = "position:fixed;left:50%;bottom:48px;transform:translateX(-50%);" +
      "background:rgba(20,28,40,.92);color:#fff;padding:10px 20px;border-radius:8px;" +
      "font-size:14px;z-index:99999;pointer-events:none;";
    document.body.appendChild(n);
    setTimeout(function () { document.body.removeChild(n); }, 2000);
  }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;left:-9999px;top:0;";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      tip(ok ? okMsg : "复制失败，请手动选中");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { tip(okMsg); }, fallback);
    } else {
      fallback();
    }
  }

  function updateCount() {
    var ta = $("sourceText"), n = $("charCount");
    if (ta && n) n.textContent = String(ta.value.length);
  }

  function matchSample(text) {
    var t = String(text || "").toLowerCase();
    for (var i = 0; i < SAMPLES.length; i++) {
      for (var j = 0; j < SAMPLES[i].keys.length; j++) {
        if (t.indexOf(SAMPLES[i].keys[j]) !== -1) return SAMPLES[i];
      }
    }
    return GENERIC;
  }

  function renderResult(s, isPolish) {
    var box = $("translationResult");
    if (!box) return;
    var h3 = isPolish ? (s.h3 + "（润色版）") : s.h3;
    var p1 = isPolish ? s.polish : s.p1;
    var p2 = isPolish ? s.polishP2 : s.p2;
    box.innerHTML = "<h3>" + h3 + "</h3><p>" + p1 + "</p>" +
      "<p><strong>关键词：</strong>" + p2 + "</p>";
  }

  function syncChips() {
    var s = $("sourceLang"), t = $("targetLang");
    var sc = $("sourceChip"), tc = $("targetChip");
    if (s && sc) sc.textContent = s.options[s.selectedIndex].text;
    if (t && tc) tc.textContent = t.options[t.selectedIndex].text;
  }

  function doTranslate() {
    var ta = $("sourceText");
    var text = ta ? ta.value.trim() : "";
    var state = $("translateState");
    var btn = $("translateButton");

    if (!text) {
      tip("请先输入或粘贴待翻译内容");
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.setAttribute("data-label", btn.innerHTML);
      btn.innerHTML = "翻译中…";
    }
    if (state) state.textContent = "正在翻译 · 术语校对中…";

    setTimeout(function () {
      var s = matchSample(text);
      polished = false;
      renderResult(s, false);
      if (state) state.textContent = "已完成 · " + s.label + " · 术语校对已通过";
      if (btn) {
        btn.disabled = false;
        var lb = btn.getAttribute("data-label");
        if (lb) btn.innerHTML = lb;
      }
      tip("翻译完成，命中 " + s.label + " 术语库");
    }, 1200);
  }

  function doPolish() {
    var ta = $("sourceText");
    var text = ta ? ta.value.trim() : "";
    var state = $("translateState");
    var btn = $("polishButton");

    if (!text) {
      tip("请先输入原文并完成翻译");
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.setAttribute("data-label", btn.innerHTML);
      btn.innerHTML = "润色中…";
    }
    if (state) state.textContent = "正在润色 · 调整电商口吻…";

    setTimeout(function () {
      var s = matchSample(text);
      polished = true;
      renderResult(s, true);
      if (state) state.textContent = "已完成 · 润色模式 · 表达更贴近目标市场";
      if (btn) {
        btn.disabled = false;
        var lb = btn.getAttribute("data-label");
        if (lb) btn.innerHTML = lb;
      }
      tip("润色完成，句式已调整为电商详情口吻");
    }, 1100);
  }

  function loadExample() {
    var ta = $("sourceText");
    if (!ta) return;
    ta.value = "Canvas backpack with reinforced stitching\n\nMade of 16oz heavyweight canvas that keeps its shape after long use. The cream body is paired with navy contrast pockets in a retro Japanese style. Inside there is a padded laptop sleeve and several organizer pockets, with 18L capacity for a 14-inch laptop, a water bottle and a folding umbrella.";
    updateCount();
    tip("已载入示例文本");
  }

  function boot() {
    var ta = $("sourceText");
    if (ta) {
      updateCount();
      ta.addEventListener("input", updateCount);
    }

    var tb = $("translateButton");
    if (tb) tb.addEventListener("click", doTranslate);

    var pb = $("polishButton");
    if (pb) pb.addEventListener("click", doPolish);

    var le = $("loadExample");
    if (le) le.addEventListener("click", loadExample);

    var qt = $("quickTranslate");
    if (qt) qt.addEventListener("click", doTranslate);

    var cs = $("clearSource");
    if (cs) {
      cs.addEventListener("click", function () {
        if (ta) ta.value = "";
        updateCount();
        var box = $("translationResult");
        if (box) box.innerHTML = '<p class="muted">译文将在这里显示。</p>';
        var st = $("translateState");
        if (st) st.textContent = "等待翻译";
        tip("已清空");
      });
    }

    var cp = $("copyTranslation");
    if (cp) {
      cp.addEventListener("click", function () {
        var box = $("translationResult");
        var txt = box ? (box.innerText || box.textContent || "").trim() : "";
        copyText(txt, "译文已复制");
      });
    }

    var sl = $("sourceLang");
    if (sl) sl.addEventListener("change", syncChips);
    var tl = $("targetLang");
    if (tl) tl.addEventListener("change", syncChips);

    syncChips();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
