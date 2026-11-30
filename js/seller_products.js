/* ============================================================
 * 卖家端商品数据层 · 供 商品管理 / 商品编辑 / 商品详情 共用
 * 数据源：window.DEMO_PRODUCTS（20 条底座商品）
 *         localStorage.md_ai_products（AI 工作台上架的商品）
 *         localStorage.md_product_status（上下架状态）
 * ============================================================ */
(function () {
  "use strict";

  var K_STATUS = "md_product_status";
  var K_STOCK = "md_product_stock";
  var K_EDIT = "md_product_edit";

  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; }
    catch (e) { return d; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function spu(id) {
    var n = hash(String(id)) % 90000 + 10000;
    return "MD-" + n;
  }

  /* 合并底座商品 + AI 上架商品 */
  function all() {
    var edits = read(K_EDIT, {});
    var base = (window.DEMO_PRODUCTS || []).map(function (g) {
      var ov = edits["spu-" + g.id] || {};
      return {
        id: "spu-" + g.id,
        numId: g.id,
        name: ov.name || g.name,
        sub: ov.sub || g.sub || "",
        image: ov.image || g.image || "images/goods/goods013.jpg",
        cat: g.cat || "other",
        /* 卖家填多少就是多少，不做汇率换算 */
        priceUsd: ov.priceUsd != null ? parseFloat(ov.priceUsd) : (parseFloat(g.price) || 0),
        priceCny: ov.priceUsd != null ? parseFloat(ov.priceUsd) : (parseFloat(g.price) || 0),
        sold: g.sold || "0",
        comments: g.comments || 0,
        detail: ov.detail || g.detail || "",
        pack: g.pack || "",
        svc: g.svc || "",
        specs: g.specs || [],
        source: "base"
      };
    });

    var mine = read("md_ai_products", []);
    if (!Array.isArray(mine)) mine = [];
    mine = mine.map(function (g, i) {
      var ov = edits["ai-" + i] || {};
      var usd = (ov.priceUsd != null) ? parseFloat(ov.priceUsd) : parseFloat(g.price);
      if (!isFinite(usd)) usd = 0;
      return {
        id: "ai-" + i,
        numId: "ai" + i,
        name: ov.name || g.name || "未命名商品",
        sub: ov.sub || "AI 智能发布工作台上架",
        image: ov.image || g.image || "images/goods/goods013.jpg",
        cat: "other",
        priceUsd: usd,
        priceCny: usd,
        sold: "0",
        comments: 0,
        detail: ov.detail || "由 AI 智能发布工作台自动生成，包含多模态识别结果、英文标题与营销文案。",
        pack: "商品主体 ×1",
        svc: "7 天无理由退换",
        specs: [],
        source: "ai"
      };
    });

    return mine.concat(base);
  }

  function find(id) {
    var list = all();
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
    return list[0] || null;
  }

  function statusOf(id) {
    var m = read(K_STATUS, {});
    return m[String(id)] || "up";
  }
  function setStatus(id, st) {
    var m = read(K_STATUS, {});
    m[String(id)] = st;
    write(K_STATUS, m);
  }

  function stockOf(id) {
    var m = read(K_STOCK, {});
    if (m[String(id)] != null) return m[String(id)];
    var v = hash(String(id)) % 180 + 3;
    m[String(id)] = v;
    write(K_STOCK, m);
    return v;
  }
  function setStock(id, n) {
    var m = read(K_STOCK, {});
    m[String(id)] = Math.max(0, parseInt(n, 10) || 0);
    write(K_STOCK, m);
  }

  /* 状态派生：库存 < 10 视为库存预警 */
  function stateOf(id) {
    var st = statusOf(id);
    if (st === "down") return "down";
    return stockOf(id) < 10 ? "low" : "up";
  }

  /* 显示价：卖家填多少就显示多少（字段名沿用 priceUsd，但值是人民币） */
  function usd(v) {
    var n = parseFloat(v);
    if (!isFinite(n)) return "¥ 0.00";
    return "¥ " + n.toFixed(2);
  }

  function timeOf(id) {
    var d = new Date(1761800000000 + (hash(String(id)) % 2000000) * 1000);
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate())
      + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function saveEdit(id, data) {
    var m = read(K_EDIT, {});
    var cur = m[String(id)] || {};
    for (var k in data) if (Object.prototype.hasOwnProperty.call(data, k)) cur[k] = data[k];
    m[String(id)] = cur;
    write(K_EDIT, m);
  }

  window.MD_PRODUCT = {
    saveEdit: saveEdit,
    all: all, find: find,
    statusOf: statusOf, setStatus: setStatus,
    stockOf: stockOf, setStock: setStock,
    stateOf: stateOf, spu: spu, usd: usd, timeOf: timeOf
  };
})();
