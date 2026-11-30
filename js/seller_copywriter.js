/* ============================================================
   AI 文案生成页交互层（本地演示）
   - 按商品名匹配预置文案库，按输出语言选择中/英版本
   - 生成过程有状态流转：待生成 → 生成中 → 已生成
   - 三个复制按钮 + 保存草稿
   ============================================================ */
(function () {
  "use strict";

  var LIB = [
    {
      keys: ["dress", "连衣裙", "knit", "针织"],
      en: {
        script: "Meet your new everyday dress. The soft ribbed knit moves with you, while the clean V-neck keeps the look sharp and effortless. Easy to style, comfortable all day — this is the one you will keep reaching for.",
        bullets: "• Soft stretch ribbed knit\n• Clean V-neckline\n• Flattering, comfortable fit\n• Versatile for work and weekends",
        tags: ["#EverydayStyle", "#KnitDress", "#WorkwearEdit", "#NewArrival"]
      },
      zh: {
        script: "这条连衣裙，是你衣柜里最不用费心的一件。罗纹针织面料有弹性、贴身不勒，V 领设计修饰颈线，通勤约会都能穿。上身舒服，搭什么都好看，穿过一次就会一直想穿。",
        bullets: "• 柔软弹力罗纹针织\n• 简洁 V 领修饰颈线\n• 修身版型全天舒适\n• 通勤日常多场景百搭",
        tags: ["#通勤穿搭", "#针织连衣裙", "#每日一件", "#新品上架"]
      }
    },
    {
      keys: ["bag", "包", "backpack", "canvas", "帆布"],
      en: {
        script: "A backpack that actually holds everything. 16oz heavyweight canvas keeps its shape year after year, and the padded sleeve protects your laptop on the commute. Retro Japanese color blocking, built for the long haul.",
        bullets: "• 16oz heavyweight canvas\n• Padded 14-inch laptop sleeve\n• 18L capacity with organizer pockets\n• Cushioned shoulder straps",
        tags: ["#CanvasBackpack", "#CommuterStyle", "#EverydayCarry", "#BackToSchool"]
      },
      zh: {
        script: "这个包能装下你一天要带的所有东西。16oz 加厚帆布，用几年都不塌；内置电脑隔层，通勤路上不怕磕碰。米白配藏青的日系配色，耐看又百搭，上班上课都合适。",
        bullets: "• 16oz 加厚帆布，挺括耐磨\n• 独立 14 寸电脑隔层\n• 18L 容量 + 多口袋收纳\n• 加宽减压肩带不勒肩",
        tags: ["#帆布双肩包", "#通勤好物", "#大容量书包", "#开学必备"]
      }
    },
    {
      keys: ["cream", "面霜", "skin", "moistur", "ceramide"],
      en: {
        script: "When your skin barrier is stressed, this is what it needs. Ceramides, panthenol and squalane work together to calm redness and lock in moisture. Lightweight enough to wear under makeup, gentle enough for sensitive skin.",
        bullets: "• Ceramide + panthenol + squalane\n• Calms redness and tightness\n• Lightweight, non-greasy cream\n• Fragrance-free, sensitive skin safe",
        tags: ["#SkinBarrier", "#SensitiveSkin", "#CeramideCream", "#DailySkincare"]
      },
      zh: {
        script: "换季脸泛红、紧绷起皮的时候，用它。神经酰胺配泛醇和角鲨烷，一边补皮脂膜一边锁水，泛红退得很快。乳霜质地推开就化，不厚重不闷痘，敏感肌也能放心用。",
        bullets: "• 神经酰胺 + 泛醇 + 角鲨烷\n• 缓解泛红与干燥紧绷\n• 轻盈乳霜，上脸不闷痘\n• 无香精无酒精，敏感肌可用",
        tags: ["#屏障修护", "#敏感肌护肤", "#神经酰胺面霜", "#换季救星"]
      }
    },
    {
      keys: ["shoe", "鞋", "running", "sneaker", "跑鞋"],
      en: {
        script: "210 grams. That is what your feet will notice first. The one-piece flyknit upper breathes through summer runs, and the EVA midsole gives back energy with every stride. Built for 5K mornings and everything after.",
        bullets: "• One-piece breathable flyknit upper\n• EVA foam midsole with rebound\n• 210g per shoe, barely there\n• Reinforced toe and anti-slip outsole",
        tags: ["#RunningShoes", "#Flyknit", "#LightweightSneakers", "#MorningRun"]
      },
      zh: {
        script: "单只 210 克，上脚第一感觉就是轻。一体飞织鞋面透气孔密，夏天跑五公里也不闷脚；EVA 中底踩下去有回弹，落地不震膝盖。晨跑、通勤、健身房都能穿。",
        bullets: "• 一体飞织鞋面，透气不闷脚\n• EVA 发泡中底，缓震回弹\n• 单只约 210g，轻量无负担\n• 加固鞋头 + 菱形防滑大底",
        tags: ["#轻量跑鞋", "#飞织透气", "#晨跑装备", "#运动鞋推荐"]
      }
    },
    {
      keys: ["nut", "坚果", "almond", "snack", "零食"],
      en: {
        script: "Thirty small packs. One for every day of the month. Almonds, cashews, walnuts and dried cranberries, slow-roasted to keep the natural crunch. No additives, no preservatives — just good nuts, portioned for you.",
        bullets: "• 4 kinds of nuts and dried fruit\n• 30 individually wrapped packs\n• Low-temperature roasted, no additives\n• Gift-ready box packaging",
        tags: ["#DailyNuts", "#HealthySnack", "#GiftBox", "#OfficeSnack"]
      },
      zh: {
        script: "30 小包，一天一袋刚好一个月。巴旦木、腰果、核桃仁加蔓越莓干，低温烘焙保留原香，不加香精不加防腐剂。上班饿了来一袋，给孩子当加餐也放心。",
        bullets: "• 四种坚果果干科学配比\n• 30 袋独立小包装，便携卫生\n• 低温烘焙，无香精无防腐剂\n• 礼盒装，送人自留都合适",
        tags: ["#每日坚果", "#健康零食", "#办公室加餐", "#送礼推荐"]
      }
    }
  ];

  var GENERIC = {
    en: {
      script: "Here is what makes this product worth a second look. Every detail is designed around daily use — from the materials to the finish. Simple, reliable, and ready for whatever your day throws at it.",
      bullets: "• Carefully selected materials\n• Designed for daily use\n• Consistent quality control\n• Ready to ship worldwide",
      tags: ["#NewArrival", "#QualityPick", "#EverydayEssential", "#ShopNow"]
    },
    zh: {
      script: "这件商品值得你多看两眼。从选材到做工，每一处都是按日常使用的场景来设计的。不花哨，但耐用好用，买回去不会闲置。",
      bullets: "• 精选材质，做工扎实\n• 按日常使用场景设计\n• 出厂全检，品质稳定\n• 现货直发，支持跨境配送",
      tags: ["#新品上架", "#品质好物", "#日常必备", "#立即选购"]
    }
  };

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

  function currentLang() {
    var sel = $("language");
    if (!sel) return "en";
    var t = sel.options[sel.selectedIndex].text || "";
    return /中文|汉语|简体|繁体/.test(t) ? "zh" : "en";
  }

  function pick() {
    var inp = $("productName");
    var name = (inp && inp.value ? inp.value : "").toLowerCase();
    for (var i = 0; i < LIB.length; i++) {
      for (var j = 0; j < LIB[i].keys.length; j++) {
        if (name.indexOf(LIB[i].keys[j].toLowerCase()) !== -1) return LIB[i];
      }
    }
    return GENERIC;
  }

  function paint(data) {
    var s = document.querySelector('[data-output="script"]');
    if (s) s.textContent = data.script;

    var b = document.querySelector('[data-output="bullets"]');
    if (b) b.textContent = data.bullets;

    var t = document.querySelector('[data-output="tags"]');
    if (t) {
      var colors = ["red", "orange", "blue", "green"];
      var html = "";
      for (var i = 0; i < data.tags.length; i++) {
        html += '<span class="tag ' + colors[i % colors.length] + '">' + data.tags[i] + "</span>";
      }
      t.innerHTML = html;
    }
  }

  function setState(text, cls) {
    var el = $("draftState");
    if (!el) return;
    el.textContent = text;
    el.className = "status-badge " + (cls || "pending");
  }

  function generate() {
    var btn = $("generateCopy");
    var inp = $("productName");
    var name = inp && inp.value ? inp.value.trim() : "";

    if (!name) {
      tip("请先填写商品名称");
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.setAttribute("data-label", btn.innerHTML);
      btn.innerHTML = "生成中…";
    }
    setState("生成中", "pending");

    setTimeout(function () {
      var item = pick();
      var lang = currentLang();
      paint(lang === "zh" ? item.zh : item.en);
      setState("已生成", "approved");
      if (btn) {
        btn.disabled = false;
        var lb = btn.getAttribute("data-label");
        if (lb) btn.innerHTML = lb;
      }
      tip("文案生成完成 · " + (lang === "zh" ? "中文" : "英文") + "版本");
    }, 1500);
  }

  function boot() {
    var g = $("generateCopy");
    if (g) g.addEventListener("click", generate);

    var sd = $("saveDraft");
    if (sd) {
      sd.addEventListener("click", function () {
        var name = ($("productName") || {}).value || "";
        try {
          localStorage.setItem("md_last_draft", JSON.stringify({
            name: name,
            script: (document.querySelector('[data-output="script"]') || {}).textContent || "",
            time: Date.now()
          }));
        } catch (e) {}
        setState("已保存草稿", "approved");
        tip("草稿已保存到本地");
      });
    }

    var cbs = document.querySelectorAll(".copy-button[data-copy]");
    for (var i = 0; i < cbs.length; i++) {
      cbs[i].addEventListener("click", function () {
        var key = this.getAttribute("data-copy");
        var node = document.querySelector('[data-output="' + key + '"]');
        var txt = node ? (node.innerText || node.textContent || "").trim() : "";
        var names = { script: "口播文案", bullets: "商品卖点", tags: "话题标签" };
        copyText(txt, (names[key] || "内容") + "已复制");
      });
    }

    var lg = $("language");
    if (lg) {
      lg.addEventListener("change", function () {
        var item = pick();
        paint(currentLang() === "zh" ? item.zh : item.en);
        tip("已切换输出语言，文案同步更新");
      });
    }

    var pf = $("platform");
    if (pf) {
      pf.addEventListener("change", function () {
        var t = pf.options[pf.selectedIndex].text;
        tip("已切换平台：" + t + "，生成时会按该平台规范调整长度");
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
