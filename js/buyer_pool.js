/* ============================================================
 * 买家端商品池 · 打通「卖家 AI 上架 → 买家可见」
 * 数据源：window.DEMO_PRODUCTS（20 条底座商品）
 *         localStorage.md_ai_products（卖家端 AI 上架的商品）
 *         localStorage.md_product_status（上下架状态，下架的不展示）
 * 用法：<script src="js/demo_products.js"></script>
 *       <script src="js/buyer_pool.js"></script>
 *       之后直接读 window.BUYER_POOL
 * ============================================================ */
(function () {
  "use strict";

  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; }
    catch (e) { return d; }
  }

  /* 商品管理里改过的名称 / 价格 / 图片，买家端要跟着变 */
  var edits = read("md_product_edit", {});
  if (!edits || typeof edits !== "object") edits = {};

  /* AI 商品 → 买家商品格式（卖家填多少就是多少，不做汇率换算） */
  function toBuyer(g, i) {
    var ov = edits["ai-" + i] || {};
    var usd = (ov.priceUsd != null) ? parseFloat(ov.priceUsd) : parseFloat(g.price);
    if (!isFinite(usd)) usd = 0;
    return {
      id: "ai-" + i,
      cat: "other",
      name: ov.name || g.name || "未命名商品",
      sub: "AI 智能发布工作台上架 · 跨境直邮 · 支持全球配送",
      price: usd,
      priceUsd: usd,
      image: ov.image || g.image || "images/goods/goods013.jpg",
      sold: "0",
      comments: 0,
      specs: [{ label: "规格", options: ["标准版", "跨境专线装"] }],
      detail:
        "该商品由卖家在 AI 智能发布工作台上架，系统已完成多模态识图、英文标题生成与卖点提炼。" +
        "商品从中国仓直发，支持全球主要国家配送，全程可查询物流轨迹。",
      pack: "商品主体 ×1、跨境包装 ×1",
      svc: "7 天无理由退换 · 跨境专线物流 · 破损包赔",
      isAi: true
    };
  }

  var base = (window.DEMO_PRODUCTS || []).slice();
  var mine = read("md_ai_products", []);
  if (!Array.isArray(mine)) mine = [];
  var status = read("md_product_status", {});
  if (!status || typeof status !== "object") status = {};

  var out = [];

  /* 底座商品：保持原有数字 id，下架的不展示 */
  for (var i = 0; i < base.length; i++) {
    var b = base[i];
    if (status["spu-" + b.id] === "down") continue;
    var eo = edits["spu-" + b.id];
    if (eo) {
      var bb = {};
      for (var kk in b) if (Object.prototype.hasOwnProperty.call(b, kk)) bb[kk] = b[kk];
      if (eo.name) bb.name = eo.name;
      if (eo.sub) bb.sub = eo.sub;
      if (eo.image) bb.image = eo.image;
      if (eo.detail) bb.detail = eo.detail;
      if (eo.priceUsd != null && isFinite(parseFloat(eo.priceUsd))) {
        bb.price = parseFloat(eo.priceUsd);
        bb.priceUsd = parseFloat(eo.priceUsd);
      }
      out.push(bb);
    } else {
      out.push(b);
    }
  }

  /* AI 上架商品：排在前面，让卖家一上架就能在买家端看到 */
  var aiList = [];
  for (var j = 0; j < mine.length; j++) {
    if (status["ai-" + j] === "down") continue;
    aiList.push(toBuyer(mine[j], j));
  }

  window.BUYER_POOL = aiList.concat(out);

  /* 类目名映射（含 AI 商品的 other） */
  window.BUYER_CATS = {
    "3c": "3C 数码", "cloth": "服饰鞋包", "home": "家居生活",
    "beauty": "美妆个护", "food": "食品生鲜", "baby": "母婴玩具",
    "other": "AI 上新"
  };

  /* 按 id 查（支持数字 id、ai-0、spu-13 三种写法） */
  window.BUYER_FIND = function (id) {
    var s = String(id);
    if (s.indexOf("spu-") === 0) s = s.slice(4);
    for (var i = 0; i < window.BUYER_POOL.length; i++) {
      if (String(window.BUYER_POOL[i].id) === s) return window.BUYER_POOL[i];
    }
    return null;
  };
})();
