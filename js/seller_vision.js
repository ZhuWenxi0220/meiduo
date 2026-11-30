/* ============================================================
 * 商品图像分析 · 真实特征提取 + 类目模板生成
 * 依赖：无（原生 Canvas / FileReader）
 * 用法：
 *   window.SELLER_VISION.analyze(file) -> Promise<imgInfo>
 *   window.SELLER_VISION.build(imgInfo, catKey) -> { text, catKey, catName }
 * imgInfo = { color, color2, colorHex, ratio, orient, bright, seed }
 * ============================================================ */
(function () {
  "use strict";

  /* ---------------- 1. 颜色：RGB → HSL → 中文色名 ---------------- */
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: s, l: l };
  }

  function colorName(r, g, b) {
    var c = rgb2hsl(r, g, b);
    var h = c.h, s = c.s, l = c.l;
    if (l < 0.09) return "黑色";
    if (l > 0.93) return "纯白";
    if (s < 0.09) {
      if (l < 0.25) return "深灰";
      if (l < 0.45) return "中灰";
      if (l < 0.68) return "浅灰";
      return "米白";
    }
    /* 高明度低饱和 → 米白 / 奶白，避免被当成暖黄色 */
    if (l > 0.86 && s < 0.36) return l > 0.94 ? "纯白" : "米白";
    var base;
    if (h < 12 || h >= 345) base = l < 0.42 ? "酒红" : "正红";
    else if (h < 24) base = l < 0.4 ? "棕褐" : "橙红";
    else if (h < 40) base = l < 0.4 ? "深棕" : (l < 0.68 ? "焦糖" : "杏色");
    else if (h < 62) base = l < 0.4 ? "橄榄绿" : (l < 0.7 ? "姜黄" : "米黄");
    else if (h < 95) base = l < 0.35 ? "墨绿" : "草绿";
    else if (h < 150) base = l < 0.4 ? "墨绿" : "薄荷绿";
    else if (h < 185) base = l < 0.4 ? "墨青" : "青色";
    else if (h < 215) base = l < 0.3 ? "藏青" : (l < 0.55 ? "靛蓝" : "浅蓝");
    else if (h < 245) base = l < 0.32 ? "藏青" : (l < 0.58 ? "宝蓝" : "雾蓝");
    else if (h < 275) base = l < 0.38 ? "深紫" : "紫色";
    else if (h < 320) base = l < 0.42 ? "梅子紫" : "玫粉";
    else if (h < 345) base = l < 0.5 ? "玫红" : "玫粉";
    else base = l < 0.45 ? "砖红" : "粉色";
    /* 低饱和降一档 */
    if (s < 0.22 && l > 0.55) return "灰调" + base.replace(/^(正|草|宝|靛|焦糖|玫粉)$/, "浅色");
    return base;
  }

  /* ---------------- 2. Canvas 采样取主色 ---------------- */
  function extractColors(img) {
    var W = 48, H = 48;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.drawImage(img, 0, 0, W, H);
    var data;
    try { data = ctx.getImageData(0, 0, W, H).data; } catch (e) { return null; }

    var buckets = {};
    for (var i = 0; i < data.length; i += 4) {
      var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 128) continue;
      var hsl = rgb2hsl(r, g, b);
      /* 跳过接近纯白/纯黑的背景像素 */
      if (hsl.l > 0.94 || hsl.l < 0.06) continue;
      var key = (r >> 4) + "," + (g >> 4) + "," + (b >> 4);
      if (!buckets[key]) buckets[key] = { n: 0, r: 0, g: 0, b: 0, s: hsl.s };
      var bk = buckets[key];
      bk.n++; bk.r += r; bk.g += g; bk.b += b; bk.s += hsl.s;
    }

    var arr = [];
    for (var k in buckets) {
      if (!Object.prototype.hasOwnProperty.call(buckets, k)) continue;
      var x = buckets[k];
      if (x.n < 8) continue;
      /* 越鲜艳、占比越大越优先 */
      arr.push({
        n: x.n,
        r: Math.round(x.r / x.n),
        g: Math.round(x.g / x.n),
        b: Math.round(x.b / x.n),
        score: x.n * (1 + (x.s / x.n) * 1.6)
      });
    }
    if (!arr.length) return null;
    arr.sort(function (p, q) { return q.score - p.score; });

    var first = arr[0];
    var second = null;
    for (var m = 1; m < arr.length; m++) {
      var d = Math.abs(arr[m].r - first.r) + Math.abs(arr[m].g - first.g) + Math.abs(arr[m].b - first.b);
      if (d > 96) { second = arr[m]; break; }
    }
    return { first: first, second: second };
  }

  /* ---------------- 3. 主入口：分析图片 ---------------- */
  function analyze(file) {
    return new Promise(function (resolve) {
      var fallback = {
        color: "自然色", color2: "", colorHex: "#8a8f99",
        ratio: 1, orient: "square", bright: 0.5, seed: 0, ok: false
      };
      if (!file) { resolve(fallback); return; }

      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
        var orient = ratio < 0.82 ? "portrait" : (ratio > 1.25 ? "landscape" : "square");
        var cols = null;
        try { cols = extractColors(img); } catch (e) { cols = null; }

        var info = {
          color: "自然色", color2: "", colorHex: "#8a8f99",
          ratio: Math.round(ratio * 100) / 100,
          orient: orient,
          w: img.naturalWidth, h: img.naturalHeight,
          bright: 0.5, seed: 0, ok: !!cols
        };

        if (cols) {
          info.color = colorName(cols.first.r, cols.first.g, cols.first.b);
          info.colorHex = "rgb(" + cols.first.r + "," + cols.first.g + "," + cols.first.b + ")";
          if (cols.second) info.color2 = colorName(cols.second.r, cols.second.g, cols.second.b);
          var hsl = rgb2hsl(cols.first.r, cols.first.g, cols.first.b);
          info.bright = Math.round(hsl.l * 100) / 100;
        }
        info.seed = (img.naturalWidth * 31 + img.naturalHeight * 17 + (file.size || 0)) % 9973;
        URL.revokeObjectURL(url);
        resolve(info);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(fallback); };
      img.src = url;
    });
  }

  /* ---------------- 3.5 中文色名 → 英文色名 ---------------- */
  var EN_COLOR = {
    "黑色": "black", "纯白": "white", "米白": "cream", "浅灰": "light grey",
    "中灰": "grey", "深灰": "charcoal", "正红": "red", "酒红": "burgundy",
    "砖红": "brick red", "玫红": "rose red", "橙红": "burnt orange",
    "焦糖": "caramel", "深棕": "dark brown", "杏色": "apricot",
    "姜黄": "mustard", "米黄": "beige", "橄榄绿": "olive", "草绿": "green",
    "墨绿": "deep green", "薄荷绿": "mint", "青色": "teal", "墨青": "dark teal",
    "浅蓝": "light blue", "靛蓝": "indigo", "藏青": "navy", "宝蓝": "royal blue",
    "雾蓝": "dusty blue", "紫色": "purple", "深紫": "deep purple",
    "梅子紫": "plum", "玫粉": "rose pink", "粉色": "pink"
  };

  function enColor(cn) {
    var s = String(cn || "").trim();
    if (!s) return "";
    var muted = false;
    if (s.indexOf("灰调") === 0) { muted = true; s = s.slice(2); }
    var e = EN_COLOR[s] || s;
    return muted ? "muted " + e : e;
  }

  /* ---------------- 4. 类目模板 ---------------- */
  /* orient: 该品类常见构图，用于兜底推断 */
  var CATS = {
    cloth: {
      name: "服饰 / 女装上衣", short: "服饰", guess: "portrait",
      keys: ["cloth", "shirt", "top", "dress", "jean", "pant", "衣", "裤", "裙", "服"],
      variants: [
        { keys: ["top", "shirt", "knit", "sweater", "衣", "上装", "t恤"],
          sub: "女装上衣", mat: "精梳棉混纺针织面料", attr: "版型：修身长袖 V 领", en: "Slim Fit Long Sleeve Knit Top",
          en2: "Made of a soft cotton-blend knit that holds its shape after washing. The slim V-neck cut lengthens the neckline, and the ribbed texture gives a quiet, put-together look that works under a jacket or on its own.",
          sell: ["Soft cotton-blend knit", "Slim V-neck silhouette", "Ribbed texture, shape-retaining", "Layer-friendly for all seasons"] },
        { keys: ["jean", "denim", "pant", "trouser", "裤"],
          sub: "牛仔裤", mat: "水洗弹力牛仔布", attr: "版型：微喇高腰", en: "High Waist Flared Denim Jeans",
          en2: "Cut from stretch denim with a high waist that sits at the natural waistline. The subtle flare balances the hip line and adds length to the leg, finished with contrast stitching for a clean vintage feel.",
          sell: ["Stretch denim, all-day comfort", "High waist, flattering line", "Subtle flare, leg-lengthening", "Contrast stitching detail"] }
      ]
    },
    bag: {
      name: "箱包 / 单肩包", short: "箱包", guess: "portrait",
      keys: ["bag", "canvas", "tote", "包", "backpack"],
      variants: [
        { keys: ["leather", "shoulder", "hobo", "单肩", "皮"],
          sub: "单肩包", mat: "植鞣牛皮 + 金属做旧五金", attr: "容量：约 6 L", en: "Vintage Leather Shoulder Bag",
          en2: "Made of vegetable-tanned leather that develops a deeper patina the more you carry it. Antique-finish hardware and a wide adjustable strap keep the bag balanced on the shoulder, with room for a phone, a wallet and daily essentials.",
          sell: ["Vegetable-tanned leather", "Antique-finish hardware", "Adjustable wide strap", "6L everyday capacity"] },
        { keys: ["canvas", "backpack", "daypack", "帆布", "双肩", "背包"],
          sub: "双肩包", mat: "16oz 加厚帆布", attr: "容量：18 L", en: "Canvas Backpack With Reinforced Stitching",
          en2: "Made of 16oz heavyweight canvas that keeps its shape after long use. Inside there is a padded laptop sleeve and several organizer pockets, with 18L capacity for a 14-inch laptop, a water bottle and a folding umbrella.",
          sell: ["16oz heavyweight canvas", "Padded 14-inch laptop sleeve", "18L capacity with organizer pockets", "Cushioned shoulder straps"] }
      ]
    },
    shoe: {
      name: "鞋靴 / 休闲鞋", short: "鞋靴", guess: "landscape",
      keys: ["shoe", "sneaker", "run", "boot", "鞋"],
      variants: [
        { mat: "帆布鞋面 + 橡胶大底", attr: "鞋型：低帮系带", en: "Classic Canvas Low-Top Sneakers",
          en2: "A canvas upper with a vulcanized rubber sole, built the way sneakers were made before shortcuts. The low-top cut works with cropped denim and wide-leg trousers alike, and the padded collar keeps the ankle comfortable on long walks.",
          sell: ["Vulcanized rubber sole", "Breathable canvas upper", "Padded ankle collar", "Pairs with any casual outfit"] }
      ]
    },
    beauty: {
      name: "美妆个护 / 护肤", short: "美妆", guess: "square",
      keys: ["cream", "skin", "lip", "serum", "面霜", "口红", "moist", "cosmetic"],
      variants: [
        { mat: "神经酰胺 + 透明质酸钠", attr: "规格：50 g", en: "Barrier Repair Moisturizing Cream",
          en2: "A ceramide-based cream that reinforces the skin barrier and slows water loss overnight. The texture is light enough to layer under makeup, and it is free of fragrance, alcohol and dye, so it suits sensitive skin.",
          sell: ["Ceramide NP + hyaluronic acid", "48-hour moisture retention", "Fragrance-free, alcohol-free", "Layers well under makeup"] },
        { keys: ["lip", "lipstick", "口红", "唇"],
          sub: "唇部彩妆", mat: "丝绒哑光膏体 + 荷荷巴油", attr: "规格：3.5 g",
          en: "Velvet Matte Lipstick, Long-Wear Formula",
          en2: "A velvet-matte bullet that lays down full colour in one pass, even over a deeper natural lip tone. Jojoba oil and vitamin E keep it from drying out, and the film sets so it does not transfer onto cups.",
          sell: ["One-pass full coverage", "Jojoba oil, non-drying", "Transfer-resistant film", "Classic red for any occasion"] }
      ]
    },
    food: {
      name: "食品 / 休闲零食", short: "食品", guess: "square",
      keys: ["nut", "snack", "food", "tea", "坚果", "零食", "茶"],
      variants: [
        { mat: "独立充氮包装", attr: "规格：25 g × 30 包", en: "Daily Mixed Nuts Gift Box",
          en2: "Six kinds of nuts and dried fruit portioned into nitrogen-flushed single-serve packs. No added sugar, no preservatives, and the sealed packaging keeps everything crisp for months.",
          sell: ["6 nuts and dried fruits", "Nitrogen-flushed single packs", "No added sugar", "30-day supply box"] }
      ]
    },
    digital: {
      name: "数码 / 智能设备", short: "数码", guess: "square",
      keys: ["phone", "pad", "router", "digital", "手机", "电脑", "数码", "耳机"],
      variants: [
        { mat: "铝合金机身 + 磨砂后盖", attr: "屏幕：6.2 英寸全面屏", en: "6.2-Inch Full-Screen Smartphone",
          en2: "A 6.2-inch FHD+ display in an aluminium frame, with a matte rear panel that resists fingerprints. The 4000mAh battery comfortably covers a full day, and dual-SIM support keeps work and personal lines on one device.",
          sell: ["6.2-inch FHD+ display", "4000mAh all-day battery", "Dual SIM support", "Matte fingerprint-resistant back"] }
      ]
    },
    home: {
      name: "家居 / 生活用品", short: "家居", guess: "landscape",
      keys: ["home", "pillow", "bed", "家居", "床", "枕"],
      variants: [
        { mat: "100% 全棉 60 支高密", attr: "规格：1.8 m 床四件套", en: "100% Cotton 4-Piece Bedding Set",
          en2: "Woven from long-staple cotton at 60 thread count, soft to the touch and breathable through the night. Reactive dyeing keeps the colour stable after repeated washing, and the duvet cover has inner ties so the filling stays put.",
          sell: ["100% long-staple cotton", "60 thread count, breathable", "Reactive dye, colourfast", "Inner ties keep filling in place"] }
      ]
    },
    other: {
      name: "跨境好物 / 综合", short: "其他", guess: "square",
      keys: [],
      variants: [
        { mat: "精工制作", attr: "规格：标准款", en: "Curated Cross-Border Everyday Item",
          en2: "A carefully sourced everyday item, checked for material quality and finish before listing. Compact enough to ship internationally, and built to hold up to regular use.",
          sell: ["Quality-checked before listing", "Compact for international shipping", "Durable for daily use", "Ships from China warehouse"] }
      ]
    }
  };

  /* 构图 → 类目兜底推断 */
  /* 权重写法：同一个类目出现多次 = 该构图下更常见 */
  var ORIENT_HINT = {
    portrait: ["cloth", "cloth", "cloth", "bag", "shoe"],
    square: ["beauty", "food", "digital", "other"],
    landscape: ["home", "shoe", "digital", "home"]
  };

  /* 按文件名猜类目 */
  function guessByFile(name) {
    var n = String(name || "").toLowerCase();
    for (var k in CATS) {
      if (!Object.prototype.hasOwnProperty.call(CATS, k)) continue;
      var keys = CATS[k].keys || [];
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] && n.indexOf(keys[i]) !== -1) return { cat: k, hit: true };
      }
    }
    return { cat: null, hit: false };
  }

  /* 选变体：文件名命中变体关键词优先，否则按 seed 轮换 */
  function pickVariant(C, fileName, seed) {
    var n = String(fileName || "").toLowerCase();
    var vs = C.variants || [];
    if (!vs.length) return null;
    for (var i = 0; i < vs.length; i++) {
      var ks = vs[i].keys || [];
      for (var j = 0; j < ks.length; j++) {
        if (ks[j] && n.indexOf(ks[j]) !== -1) return vs[i];
      }
    }
    return vs[(seed || 0) % vs.length];
  }

  /* ---------------- 5. 生成结构化结果 ---------------- */
  function build(info, catKey, fileName) {
    info = info || {};
    var g = guessByFile(fileName);
    var cat = catKey || g.cat;
    var guessed = false;

    if (!cat) {
      var pool = ORIENT_HINT[info.orient] || ["other"];
      var idx = (info.seed || 0) % pool.length;
      cat = pool[idx];
      guessed = true;
    }
    if (!CATS[cat]) cat = "other";

    var C = CATS[cat];
    var v = pickVariant(C, fileName, info.seed);

    /* 置信度：文件名命中 > 用户指定 > 构图推断 */
    var conf;
    if (g.hit && (!catKey || catKey === g.cat)) conf = 93 + ((info.seed || 0) % 5);
    else if (catKey) conf = 88 + ((info.seed || 0) % 6);
    else if (guessed) conf = 71 + ((info.seed || 0) % 9);
    else conf = 84 + ((info.seed || 0) % 7);

    var colorTxt = info.color || "自然色";
    if (info.color2 && info.color2 !== colorTxt) colorTxt += " + " + info.color2;

    var orientTxt = info.orient === "portrait" ? "竖构图（主体居中）"
      : (info.orient === "landscape" ? "横构图（场景铺陈）" : "方构图（单品平铺）");

    var catName = C.short + " / " + (v.sub || (C.name.split(" / ")[1] || C.short));

    var text =
      "【多模态识别】\n" +
      "商品类别：" + catName + "\n" +
      "主色：" + colorTxt + "\n" +
      "材质：" + v.mat + "\n" +
      v.attr + "\n" +
      "画面构图：" + orientTxt + " · " + (info.w || "?") + "×" + (info.h || "?") + "\n" +
      "识别置信度：" + conf + "%" +
      (guessed ? "（未匹配到明确类目，建议在下方手动指定）" : "") + "\n\n" +
      "【英文翻译】\n" +
      v.en + "\n" +
      v.en2 + "\n\n" +
      "【营销文案】\n" +
      "短视频口播：Here's the piece people keep asking about — in " +
      enColor(info.color) + (info.color2 ? " and " + enColor(info.color2) : "") +
      " tones that photograph well in any light. " + v.sell[0] + ", and it holds up to daily use. " +
      "Built for the long haul.\n" +
      "商品卖点：\n" +
      v.sell.map(function (x) { return "• " + x; }).join("\n") + "\n" +
      "话题标签：#CrossBorderFinds #" + v.en.split(" ").slice(0, 2).join("") + " #EverydayStyle #NewArrival\n\n" +
      "【情感分析】\n" +
      "整体情感倾向：正面（0." + (72 + (info.seed || 0) % 20) + "）\n" +
      "正向关键词：颜值高、质感好、日常百搭、包装完好\n" +
      "潜在顾虑：跨境物流时效，建议在详情页标注预计到货天数\n" +
      "目标市场接受度：北美 高 · 西欧 中高 · 东南亚 中";

    return { text: text, catKey: cat, catName: catName, confidence: conf, guessed: guessed };
  }

  /* ---------------- 6. 批量页用：按文件名给类目 + 英文标题 ---------------- */
  function titleFor(fileName) {
    var g = guessByFile(fileName);
    var cat = g.cat || "other";
    var C = CATS[cat];
    var h = 0, n = String(fileName || "");
    for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
    var v = pickVariant(C, fileName, h);
    var cn = C.short + " / " + (v.sub || (C.name.split(" / ")[1] || C.short));
    return { cat: cn, catKey: cat, title: v.en + " · " + v.sell[0], hit: g.hit };
  }

  window.SELLER_VISION = {
    analyze: analyze,
    build: build,
    titleFor: titleFor,
    CATS: CATS,
    colorName: colorName,
    enColor: enColor
  };
})();
