/* ============================================================
   AI 识图页交互层（本地演示，无需后端）
   - 选本地图片 → 预览 → 扫描动画 → 输出结构化属性/置信度/标题/描述
   - 识别结果来自预置样本库，按顺序轮换，模拟"识别不同商品得到不同结果"
   - 复制按钮走 Clipboard API，失败降级到 execCommand
   ============================================================ */
(function () {
  "use strict";

  /* ---------------- 预置识别样本 ---------------- */
  var SAMPLES = [
    {
      image: "images/goods/goods013.jpg",
      file: "bag_canvas_013.jpg",
      attrs: [
        ["商品类别", "箱包 / 双肩包"],
        ["主色", "米白 + 藏青"],
        ["材质", "16oz 加厚帆布"],
        ["容量", "18 L"],
        ["适用场景", "通勤、上课、短途出行"]
      ],
      conf: [95, 90, 87],
      title: "日系复古帆布双肩包 · 16oz 加厚大容量通勤书包",
      desc: "这款双肩包采用 16oz 加厚帆布，面料挺括耐磨，久用不易变形。米白包身配藏青拼色口袋，日系复古风格，日常通勤与校园场景都能轻松驾驭。内置独立电脑隔层与多个收纳袋，18L 容量可装下 14 英寸笔记本、水杯与折叠伞。加宽肩带配减压海绵，长时间背负不勒肩。"
    },
    {
      image: "images/goods/goods014.jpg",
      file: "shoes_running_014.jpg",
      attrs: [
        ["商品类别", "鞋靴 / 运动跑鞋"],
        ["主色", "雾灰 + 亮橙"],
        ["材质", "飞织网面 + EVA 中底"],
        ["鞋重", "单只约 210 g"],
        ["适用场景", "慢跑、健身、日常通勤"]
      ],
      conf: [97, 89, 93],
      title: "轻量透气飞织跑鞋 · 缓震回弹男女同款运动鞋",
      desc: "鞋面采用一体飞织工艺，透气孔密度高，夏季长时间穿着也不闷脚。EVA 发泡中底提供柔软回弹，落地缓震明显，适合 5 公里以内的慢跑与日常步行。单只重量约 210 g，轻量不累脚。鞋头加固防撞，鞋底为菱形防滑纹路，湿滑地面抓地稳定。"
    },
    {
      image: "images/goods/goods015.jpg",
      file: "cream_repair_015.jpg",
      attrs: [
        ["商品类别", "美妆个护 / 面霜"],
        ["主色", "珍珠白"],
        ["质地", "轻盈乳霜"],
        ["核心成分", "神经酰胺、泛醇、角鲨烷"],
        ["适用肤质", "敏感肌、干性肌"]
      ],
      conf: [94, 92, 85],
      title: "保湿修护面霜 50g · 神经酰胺舒缓泛红敏感肌可用",
      desc: "专为屏障受损与敏感肌设计，核心成分为神经酰胺 NP、泛醇与角鲨烷，帮助补充皮脂膜、缓解干燥紧绷与换季泛红。质地为轻盈乳霜，推开即化，上脸不厚重不闷痘，四季可用。50g 装约可用 2 个月。无香精、无酒精、无色素，孕妇可用。"
    },
    {
      image: "images/goods/goods016.jpg",
      file: "lipstick_matte_016.jpg",
      attrs: [
        ["商品类别", "美妆个护 / 唇部彩妆"],
        ["主色", "豆沙玫瑰"],
        ["质地", "丝绒哑光"],
        ["色号", "#03 干枯玫瑰"],
        ["适用场景", "日常通勤、约会"]
      ],
      conf: [96, 88, 94],
      title: "丝绒哑光口红 · 干枯玫瑰色不拔干显白唇膏",
      desc: "丝绒哑光质地，一抹即显色，遮盖力强不显唇纹。添加荷荷巴油与维生素 E，雾面同时保持滋润，长时间佩戴不拔干不起皮。干枯玫瑰色调适配亚洲肤色，素颜涂也不突兀，通勤与约会场景都合适。管身磁吸设计，随身携带不易开盖。"
    },
    {
      image: "images/goods/goods017.jpg",
      file: "nuts_mixed_017.jpg",
      attrs: [
        ["商品类别", "食品 / 坚果炒货"],
        ["主色", "原木色"],
        ["规格", "750 g / 30 小包"],
        ["配料", "巴旦木、腰果、核桃仁、蔓越莓干"],
        ["保质期", "180 天"]
      ],
      conf: [93, 91, 84],
      title: "每日坚果混合礼盒 750g · 独立小包装孕妇儿童零食",
      desc: "含巴旦木、腰果、核桃仁与蔓越莓干四种坚果果干，独立小包装共 30 袋，每天一袋方便携带。低温烘焙工艺保留坚果原香，不加香精与防腐剂。坚果富含不饱和脂肪酸与膳食纤维，适合作为办公零食、儿童加餐或节日送礼。礼盒装外观体面，可直接送人。"
    },
    {
      image: "images/goods/goods020.jpg",
      file: "blocks_wood_020.jpg",
      attrs: [
        ["商品类别", "母婴 / 益智玩具"],
        ["主色", "原木 + 马卡龙色"],
        ["材质", "榉木实木"],
        ["适龄", "3 岁以上"],
        ["安全认证", "EN71 / GB6675"]
      ],
      conf: [95, 93, 88],
      title: "儿童木质积木套装 · 榉木益智拼搭早教玩具",
      desc: "选用榉木实木整块打磨，无毛刺无尖角，边缘全部做圆角处理。水性漆上色，通过 EN71 与 GB6675 安全认证，儿童啃咬也不易掉色。共 60 粒多种形状，可拼搭建筑、动物与几何图形，锻炼空间想象力与手眼协调。配收纳桶，玩完可自行整理。"
    }
  ];

  var idx = 0;
  var scanning = false;

  function $(id) { return document.getElementById(id); }

  /* ---------------- 注入动画样式 ---------------- */
  var STYLE = [
    ".preview{position:relative;}",
    ".preview.scanning::before{content:'AI 识别中…';position:absolute;inset:0;z-index:3;",
    "display:flex;align-items:center;justify-content:center;",
    "background:rgba(20,28,40,.42);color:#fff;font-size:15px;font-weight:500;",
    "letter-spacing:1px;border-radius:inherit;backdrop-filter:blur(1px);}",
    ".preview.scanning::after{content:'';position:absolute;left:0;right:0;top:0;height:3px;z-index:4;",
    "background:linear-gradient(90deg,transparent,#5aa2ff,transparent);",
    "box-shadow:0 0 20px 5px rgba(90,162,255,.6);",
    "animation:mdScanMove 1.45s ease-in-out infinite;}",
    "@keyframes mdScanMove{0%{top:0}50%{top:calc(100% - 3px)}100%{top:0}}",
    ".insights.md-loading{opacity:.42;filter:blur(1px);transition:opacity .25s;}",
    ".insights{transition:opacity .3s;}",
    ".button.md-busy{opacity:.65;pointer-events:none;}"
  ].join("");

  var st = document.createElement("style");
  st.textContent = STYLE;
  document.head.appendChild(st);

  /* ---------------- 渲染识别结果 ---------------- */
  function render(d) {
    var img = $("previewImage");
    if (img) img.src = d.image;

    var meta = $("imageMeta");
    if (meta) meta.textContent = d.file + " · 识别完成";

    /* 结构化属性 */
    var dl = document.querySelector(".kv-list");
    if (dl) {
      var html = "";
      for (var i = 0; i < d.attrs.length; i++) {
        html += '<div class="kv-row"><dt>' + d.attrs[i][0] + "</dt><dd>" + d.attrs[i][1] + "</dd></div>";
      }
      dl.innerHTML = html;
    }

    /* 置信度：三条进度条 + 右侧百分比 */
    var fills = document.querySelectorAll(".confidence-fill");
    for (var j = 0; j < fills.length && j < d.conf.length; j++) {
      fills[j].style.width = d.conf[j] + "%";
    }
    var nums = document.querySelectorAll(".insight-block b");
    for (var k = 0; k < nums.length && k < d.conf.length; k++) {
      var t = (nums[k].textContent || "").replace("%", "").trim();
      if (/^\d+$/.test(t)) nums[k].textContent = d.conf[k] + "%";
    }

    /* 标题与描述 */
    var ti = $("generatedTitle");
    if (ti) ti.textContent = d.title;
    var de = $("descriptionText");
    if (de) de.textContent = d.desc;
  }

  /* ---------------- 扫描动画 ---------------- */
  function scan(done) {
    if (scanning) return;
    scanning = true;

    var box = $("preview");
    var panel = $("insightsPanel");
    var btn = $("scanButton");

    if (box) box.classList.add("scanning");
    if (panel) panel.classList.add("md-loading");
    if (btn) {
      btn.classList.add("md-busy");
      btn.setAttribute("data-label", btn.innerHTML);
    }

    setTimeout(function () {
      if (box) box.classList.remove("scanning");
      if (panel) panel.classList.remove("md-loading");
      if (btn) {
        btn.classList.remove("md-busy");
        var lb = btn.getAttribute("data-label");
        if (lb) btn.innerHTML = lb;
      }
      scanning = false;
      if (typeof done === "function") done();
    }, 1600);
  }

  /* ---------------- 复制 ---------------- */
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

  function tip(msg) {
    if (typeof window.toast === "function") { window.toast(msg); return; }
    /* 复用页面内已有的 .toast 节点，保持样式统一 */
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

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    var chooseBtn = $("chooseImage");
    var fileInput = $("imageInput");
    var scanBtn = $("scanButton");

    if (chooseBtn && fileInput) {
      chooseBtn.addEventListener("click", function () { fileInput.click(); });

      fileInput.addEventListener("change", function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;

        var img = $("previewImage");
        var meta = $("imageMeta");
        if (img) {
          if (window.URL && window.URL.createObjectURL) {
            img.src = window.URL.createObjectURL(f);
          }
        }
        if (meta) meta.textContent = f.name + " · 待识别";

        scan(function () {
          idx = (idx + 1) % SAMPLES.length;
          render(SAMPLES[idx]);
          if (meta) meta.textContent = f.name + " · 识别完成";
          tip("识别完成，已生成标题与描述");
        });
      });
    }

    if (scanBtn) {
      scanBtn.addEventListener("click", function () {
        scan(function () {
          idx = (idx + 1) % SAMPLES.length;
          render(SAMPLES[idx]);
          tip("已重新识别");
        });
      });
    }

    var ct = $("copyTitle");
    if (ct) {
      ct.addEventListener("click", function () {
        var t = $("generatedTitle");
        copyText(t ? t.textContent.trim() : "", "标题已复制");
      });
    }

    var cd = $("copyDescription");
    if (cd) {
      cd.addEventListener("click", function () {
        var t = $("descriptionText");
        copyText(t ? t.textContent.trim() : "", "描述已复制");
      });
    }
  }

  function boot() {
    render(SAMPLES[0]);
    bind();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
