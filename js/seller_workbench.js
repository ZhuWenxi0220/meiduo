/* ============================================================
   AI 智能发布工作台 · 本地演示层
   - 覆盖页面内的 processImage / publishProduct，改为本地模拟
   - 上传图片 → 模拟多模态识别 → 输出四段结构化结果 → 预填英文名 → 上架
   - 上架记录写入 localStorage.md_ai_products，首页 index.html 会读取展示
   ============================================================ */
(function () {
  "use strict";

  var SAMPLES = [
    {
      keys: ["bag", "canvas", "包"],
      text:
"【多模态识别】\n" +
"商品类别：箱包 / 双肩包\n" +
"主色：米白 + 藏青\n" +
"材质：16oz 加厚帆布\n" +
"容量：18 L\n" +
"适用场景：通勤、上课、短途出行\n" +
"识别置信度：95%\n\n" +
"【英文翻译】\n" +
"Canvas Backpack With Reinforced Stitching\n" +
"Made of 16oz heavyweight canvas that keeps its shape after long use. The cream body is paired with navy contrast pockets in a retro Japanese style. Inside there is a padded laptop sleeve and several organizer pockets, with 18L capacity for a 14-inch laptop, a water bottle and a folding umbrella.\n\n" +
"【营销文案】\n" +
"短视频口播：A backpack that actually holds everything. 16oz heavyweight canvas keeps its shape year after year, and the padded sleeve protects your laptop on the commute. Retro Japanese color blocking, built for the long haul.\n" +
"商品卖点：\n" +
"• 16oz heavyweight canvas\n" +
"• Padded 14-inch laptop sleeve\n" +
"• 18L capacity with organizer pockets\n" +
"• Cushioned shoulder straps\n" +
"话题标签：#CanvasBackpack #CommuterStyle #EverydayCarry #BackToSchool\n\n" +
"【情感分析】\n" +
"整体情感倾向：正面（0.87）\n" +
"正向关键词：容量大、耐磨、颜值高、通勤好用\n" +
"潜在顾虑：肩带长时间背负的舒适度，建议在详情页补充说明\n" +
"目标市场接受度：北美 高 · 西欧 中高 · 东南亚 中"
    },
    {
      keys: ["shoe", "run", "sneaker", "鞋"],
      text:
"【多模态识别】\n" +
"商品类别：鞋靴 / 运动跑鞋\n" +
"主色：雾灰 + 亮橙\n" +
"材质：飞织网面 + EVA 中底\n" +
"单只重量：约 210 g\n" +
"适用场景：慢跑、健身、日常通勤\n" +
"识别置信度：97%\n\n" +
"【英文翻译】\n" +
"Lightweight Breathable Flyknit Running Shoes\n" +
"The one-piece flyknit upper has a high density of ventilation holes, keeping feet dry even on long summer runs. The EVA foam midsole delivers soft rebound and noticeable shock absorption on landing. At around 210g per shoe, it is built for 5K runs and everyday walking.\n\n" +
"【营销文案】\n" +
"短视频口播：210 grams. That is what your feet will notice first. The one-piece flyknit upper breathes through summer runs, and the EVA midsole gives back energy with every stride. Built for 5K mornings and everything after.\n" +
"商品卖点：\n" +
"• One-piece breathable flyknit upper\n" +
"• EVA foam midsole with rebound\n" +
"• 210g per shoe, barely there\n" +
"• Reinforced toe and anti-slip outsole\n" +
"话题标签：#RunningShoes #Flyknit #LightweightSneakers #MorningRun\n\n" +
"【情感分析】\n" +
"整体情感倾向：正面（0.91）\n" +
"正向关键词：轻、透气、缓震、不磨脚\n" +
"潜在顾虑：浅色鞋面不耐脏，建议强调可机洗或防污涂层\n" +
"目标市场接受度：北美 高 · 西欧 高 · 东南亚 中"
    },
    {
      keys: ["cream", "skin", "面霜", "moist"],
      text:
"【多模态识别】\n" +
"商品类别：美妆个护 / 面霜\n" +
"主色：珍珠白\n" +
"质地：轻盈乳霜\n" +
"核心成分：神经酰胺、泛醇、角鲨烷\n" +
"适用肤质：敏感肌、干性肌\n" +
"识别置信度：94%\n\n" +
"【英文翻译】\n" +
"Moisturizing Repair Face Cream 50g\n" +
"Designed for compromised skin barriers and sensitive skin. The core formula combines ceramide NP, panthenol and squalane to replenish the lipid barrier, relieving dryness, tightness and seasonal redness. The lightweight cream melts on contact and never feels heavy or clogs pores.\n\n" +
"【营销文案】\n" +
"短视频口播：When your skin barrier is stressed, this is what it needs. Ceramides, panthenol and squalane work together to calm redness and lock in moisture. Lightweight enough to wear under makeup, gentle enough for sensitive skin.\n" +
"商品卖点：\n" +
"• Ceramide + panthenol + squalane\n" +
"• Calms redness and tightness\n" +
"• Lightweight, non-greasy cream\n" +
"• Fragrance-free, sensitive skin safe\n" +
"话题标签：#SkinBarrier #SensitiveSkin #CeramideCream #DailySkincare\n\n" +
"【情感分析】\n" +
"整体情感倾向：正面（0.89）\n" +
"正向关键词：不油腻、退红快、敏感肌友好、不闷痘\n" +
"潜在顾虑：功效类表述需规避医疗化用语，建议改为“舒缓”“修护”\n" +
"合规提示：不得使用“治疗”“祛除”等医疗宣称\n" +
"目标市场接受度：北美 高 · 西欧 高 · 日韩 高"
    },
    {
      keys: ["lip", "口红", "cosmetic"],
      text:
"【多模态识别】\n" +
"商品类别：美妆个护 / 唇部彩妆\n" +
"主色：豆沙玫瑰\n" +
"质地：丝绒哑光\n" +
"色号：#03 干枯玫瑰\n" +
"适用场景：日常通勤、约会\n" +
"识别置信度：96%\n\n" +
"【英文翻译】\n" +
"Velvet Matte Lipstick In Dusty Rose\n" +
"A velvet matte texture that delivers full color in one swipe with strong coverage and no lip-line emphasis. Enriched with jojoba oil and vitamin E, it stays comfortable for hours without drying or flaking. The dusty rose shade suits Asian skin tones and works even on bare skin.\n\n" +
"【营销文案】\n" +
"短视频口播：One swipe, full color. This velvet matte lipstick glides on smooth and stays comfortable for hours — no drying, no flaking. The dusty rose shade flatters every skin tone, even on a bare face.\n" +
"商品卖点：\n" +
"• Velvet matte, one-swipe coverage\n" +
"• Jojoba oil + vitamin E, non-drying\n" +
"• Dusty rose shade for all skin tones\n" +
"• Magnetic cap, travel friendly\n" +
"话题标签：#MatteLipstick #DustyRose #EverydayMakeup #LipColor\n\n" +
"【情感分析】\n" +
"整体情感倾向：正面（0.88）\n" +
"正向关键词：显白、不拔干、颜色高级、持妆久\n" +
"潜在顾虑：哑光质地易显唇纹，建议在详情页补充唇部打底建议\n" +
"目标市场接受度：北美 中高 · 西欧 中高 · 东南亚 高"
    },
    {
      keys: ["nut", "snack", "坚果", "food"],
      text:
"【多模态识别】\n" +
"商品类别：食品 / 坚果炒货\n" +
"主色：原木色\n" +
"规格：750 g / 30 小包\n" +
"配料：巴旦木、腰果、核桃仁、蔓越莓干\n" +
"保质期：180 天\n" +
"识别置信度：93%\n\n" +
"【英文翻译】\n" +
"Daily Mixed Nuts Gift Box 750g\n" +
"Four kinds of nuts and dried fruit — almonds, cashews, walnuts and dried cranberries — in 30 individually wrapped packs, one for each day. Low-temperature roasting preserves the natural aroma without added flavoring or preservatives. Suitable for office snacking, children's supplements or holiday gifting.\n\n" +
"【营销文案】\n" +
"短视频口播：Thirty small packs. One for every day of the month. Almonds, cashews, walnuts and dried cranberries, slow-roasted to keep the natural crunch. No additives, no preservatives — just good nuts, portioned for you.\n" +
"商品卖点：\n" +
"• 4 kinds of nuts and dried fruit\n" +
"• 30 individually wrapped packs\n" +
"• Low-temperature roasted, no additives\n" +
"• Gift-ready box packaging\n" +
"话题标签：#DailyNuts #HealthySnack #GiftBox #OfficeSnack\n\n" +
"【情感分析】\n" +
"整体情感倾向：正面（0.85）\n" +
"正向关键词：新鲜、分量足、包装好、送礼体面\n" +
"潜在顾虑：坚果过敏原需明确标注，建议在详情页首屏提示\n" +
"合规提示：食品类需标注过敏原与营养成分表\n" +
"目标市场接受度：北美 中高 · 西欧 中 · 东南亚 高"
    }
  ];

  function pick() {
    var n = "";
    try {
      n = (window.selectedFile && window.selectedFile.name ? window.selectedFile.name : "").toLowerCase();
    } catch (e) { n = ""; }

    for (var i = 0; i < SAMPLES.length; i++) {
      for (var j = 0; j < SAMPLES[i].keys.length; j++) {
        if (n.indexOf(SAMPLES[i].keys[j]) !== -1) return SAMPLES[i];
      }
    }
    /* 文件名匹配不上时按时间轮换，保证每次结果不同 */
    var k = Math.floor(Date.now() / 1000) % SAMPLES.length;
    return SAMPLES[k];
  }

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

  /* ============================================================
   * 识图主流程：默认走本地演示规则，保证纯静态部署也能完整演示
   * 如需接真模型，在页面里设置 window.AI_API = "http://你的服务/ai/" 即可
   * ============================================================ */
  var AI_API = window.AI_API || "";

  /* 页面没有类目提示条时给一个空实现，避免本地演示时 ReferenceError */
  if (typeof window.showCatBar !== "function") {
    window.showCatBar = function () {};
  }

  function esc2(t) {
    return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function sourceBadge(kind, ms) {
    var bar = document.getElementById("srcBar");
    if (!bar) return;
    if (kind === "api") {
      bar.className = "src-bar api";
      bar.innerHTML = "🛰️ 识别来源：<b>云端多模态模型 Qwen3-VL</b>（硅基流动）"
        + (ms ? " · 耗时 " + (ms / 1000).toFixed(1) + "s" : "");
      bar.style.display = "block";
    } else if (kind === "local") {
      bar.className = "src-bar local";
      bar.innerHTML = "💻 识别来源：<b>本地规则引擎</b>（本地演示模式）";
      bar.style.display = "block";
    } else {
      bar.style.display = "none";
    }
  }

  /* 连不上时把问题摊开说，而不是悄悄降级 */
  function showApiError(msg) {
    var resultSection = document.getElementById("resultSection");
    var loading = document.getElementById("loading");
    if (loading) loading.style.display = "none";
    sourceBadge(null);
    if (!resultSection) { tip("连不上 AI 服务：" + msg); return; }

    resultSection.innerHTML =
      '<div class="api-err">' +
        '<div class="api-err-t">⚠️ 连不上 AI 识别服务</div>' +
        '<div class="api-err-m">' + esc2(msg) + '</div>' +
        '<div class="api-err-s">按这三步检查：</div>' +
        '<ol class="api-err-l">' +
          '<li>解压 <code>AI识别服务_跨境电商系统_v2.zip</code>，双击 <code>启动AI服务.bat</code>，' +
              '窗口里要出现「AI 桥接服务已启动」</li>' +
          '<li>浏览器打开 <code>http://127.0.0.1:8001/health</code>，应返回 <code>{"ok": true}</code></li>' +
          '<li>回到本页，重新上传图片再点「开始 AI 智能处理」</li>' +
        '</ol>' +
        '<button class="api-err-btn" onclick="forceLocalDemo()">仍然用本地规则演示（应急）</button>' +
      '</div>';
    resultSection.style.display = "block";
  }

  /* 应急：手动切本地规则，不自动触发 */
  window.forceLocalDemo = function () {
    var V = window.SELLER_VISION;
    var file = window.selectedFile;
    if (!V || !file) { tip("请先上传图片"); return; }
    var resultSection = document.getElementById("resultSection");
    if (resultSection) resultSection.style.display = "none";
    V.analyze(file).catch(function () { return null; }).then(function (info) {
      var out;
      if (info) {
        window.lastImgInfo = info;
        out = V.build(info, window.lastCatKey || null, file.name);
        window.lastCatKey = out.catKey;
      } else {
        out = pick();
      }
      window.lastResult = out.text;
      if (typeof window.renderResult === "function") window.renderResult(out.text);
      if (typeof window.prefillName === "function") window.prefillName(out.text);
      var pb = document.getElementById("publishBox");
      if (pb) pb.style.display = "block";
      sourceBadge("local");
      if (info) showCatBar(out.catKey, out.guessed);
      tip("本地演示模式：已用内置规则生成结果");
    });
  };

  window.processImage = function () {
    if (!window.selectedFile) {
      tip("请先上传一张商品图片");
      return;
    }

    /* 未配置真实 AI 服务时，直接用本地规则跑通演示 */
    if (!AI_API) {
      window.forceLocalDemo();
      return;
    }

    var btn = document.getElementById("btnProcess");
    var loading = document.getElementById("loading");
    var resultSection = document.getElementById("resultSection");
    var publishBox = document.getElementById("publishBox");
    var file = window.selectedFile;

    if (btn) btn.disabled = true;
    if (loading) loading.style.display = "block";
    if (resultSection) resultSection.style.display = "none";
    if (publishBox) publishBox.style.display = "none";
    showCatBar(null, true);
    sourceBadge(null);

    var t0 = Date.now();
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 60000);

    var fd = new FormData();
    fd.append("image", file);

    var opt = { method: "POST", body: fd };
    if (ctrl) opt.signal = ctrl.signal;

    fetch(AI_API + "process/", opt)
      .then(function (r) {
        return r.text().then(function (t) {
          var d = null;
          try { d = JSON.parse(t); } catch (e) {}
          return { status: r.status, data: d, raw: t };
        });
      })
      .then(function (res) {
        clearTimeout(timer);
        if (btn) btn.disabled = false;

        var d = res.data;
        if (d && d.ok && d.result) {
          var ms = d.ms || (Date.now() - t0);
          if (loading) loading.style.display = "none";
          window.lastResult = d.result;
          if (typeof window.renderResult === "function") window.renderResult(d.result);
          if (typeof window.prefillName === "function") window.prefillName(d.result);
          if (publishBox) publishBox.style.display = "block";
          sourceBadge("api", ms);
          tip("云端模型识别完成，耗时 " + (ms / 1000).toFixed(1) + " 秒");
          return;
        }

        var why = (d && d.error) ? d.error : ("HTTP " + res.status + " " + String(res.raw || "").slice(0, 160));
        showApiError(why);
      })
      .catch(function (err) {
        clearTimeout(timer);
        if (btn) btn.disabled = false;
        var m = err && err.message ? err.message : String(err);
        if (/abort/i.test(m)) m = "请求超时（60 秒），模型没有返回结果";
        else if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = "连接被拒绝：8001 端口上没有服务在运行";
        showApiError(m);
      });
  };

  /* ---------------- 改类目后重新生成 ---------------- */
  window.reanalyze = function () {
    var sel = document.getElementById("catPick");
    if (!sel || !window.SELLER_VISION || !window.selectedFile) return;
    window.lastCatKey = sel.value;

    var loading = document.getElementById("loading");
    var resultSection = document.getElementById("resultSection");
    if (loading) loading.style.display = "block";
    if (resultSection) resultSection.style.display = "none";

    var V = window.SELLER_VISION;
    var info = window.lastImgInfo;
    var go = function (inf) {
      var out = V.build(inf, window.lastCatKey, window.selectedFile.name);
      window.lastResult = out.text;
      if (loading) loading.style.display = "none";
      if (typeof window.renderResult === "function") window.renderResult(out.text);
      if (typeof window.prefillName === "function") window.prefillName(out.text);
      showCatBar(out.catKey, false);
      tip("已按「" + out.catName + "」重新生成");
    };
    if (info) setTimeout(function () { go(info); }, 500);
    else V.analyze(window.selectedFile).then(function (inf) {
      window.lastImgInfo = inf;
      go(inf);
    });
  };

  /* ---------------- 覆盖：确认上架 ---------------- */
  window.publishProduct = function () {
    var nameEl = document.getElementById("pubName");
    var priceEl = document.getElementById("pubPrice");
    var msg = document.getElementById("publishMsg");
    var btn = document.getElementById("btnPublish");

    var name = nameEl ? nameEl.value.trim() : "";
    var price = priceEl ? priceEl.value.trim() : "";

    if (!name) {
      if (msg) { msg.className = "publish-msg err"; msg.textContent = "请填写英文商品名"; }
      return;
    }
    if (!price) {
      if (msg) { msg.className = "publish-msg err"; msg.textContent = "请填写价格"; }
      return;
    }
    if (!window.selectedFile) {
      if (msg) { msg.className = "publish-msg err"; msg.textContent = "图片丢失，请重新上传"; }
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "正在上架…"; }

    setTimeout(function () {
      var img = "";
      var pi = document.getElementById("previewImg");
      if (pi && pi.src) img = pi.src;

      try {
        var list = JSON.parse(localStorage.getItem("md_ai_products") || "[]");
        list.unshift({
          name: name,
          price: price,
          image: img,
          result: window.lastResult || "",
          time: Date.now()
        });
        localStorage.setItem("md_ai_products", JSON.stringify(list.slice(0, 12)));
      } catch (e) {
        /* 图片过大导致存储超限时，退化为只存名称与价格 */
        try {
          var slim = JSON.parse(localStorage.getItem("md_ai_products") || "[]");
          slim.unshift({ name: name, price: price, image: "images/goods/goods013.jpg", time: Date.now() });
          localStorage.setItem("md_ai_products", JSON.stringify(slim.slice(0, 12)));
        } catch (e2) {}
      }

      if (btn) { btn.disabled = false; btn.textContent = "确认上架"; }
      if (msg) {
        msg.className = "publish-msg ok";
        msg.innerHTML = '🎉 上架成功！商品已同步到店铺，' +
          '<a href="index.html" style="color:#ff6000;font-weight:bold;">去首页查看 →</a>';
      }
      tip("商品已上架：" + name);
    }, 1400);
  };
})();
