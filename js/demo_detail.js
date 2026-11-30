/* ============================================================
   商品详情页交互层（纯前端，不依赖后端）
   负责：按 ?id= 渲染商品、数量加减、规格切换、总价联动、
        加入购物车（localStorage）、立即购买
   ============================================================ */
(function () {
  "use strict";

  var LIST = window.BUYER_POOL || window.DEMO_PRODUCTS || [];
  if (!LIST.length) { console.warn("[detail] 商品数据未加载"); return; }

  /* ---------- 1. 解析商品 ---------- */
  function getParam(k) {
    var m = new RegExp("[?&]" + k + "=([^&#]*)").exec(location.search);
    return m ? decodeURIComponent(m[1]) : "";
  }
  /* 支持三种 id：数字（13）、AI 商品（ai-0）、卖家端 SPU（spu-13） */
  var rawId = String(getParam("id") || getParam("sku_id") || "1");
  if (rawId.indexOf("spu-") === 0) rawId = rawId.slice(4);
  var P = null;
  for (var i = 0; i < LIST.length; i++) { if (String(LIST[i].id) === rawId) { P = LIST[i]; break; } }
  if (!P) { P = LIST[0]; }
  var pid = P ? P.id : 1;

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ---------- 2. 渲染商品信息 ---------- */
  var pic = $(".goods_detail_pic img");
  if (pic) { pic.src = P.image; pic.alt = P.name; }

  var title = $(".goods_detail_list h3");
  if (title) { title.textContent = P.name; }

  var sub = $(".goods_detail_list > p");
  if (sub) { sub.textContent = P.sub; }

  var priceEl = $(".show_pirze em");
  if (priceEl) { priceEl.textContent = P.price.toFixed(2); }

  var judgeEl = $(".goods_judge");
  if (judgeEl) {
    judgeEl.textContent = P.comments.toLocaleString("zh-CN") + "人评价";
    judgeEl.setAttribute("href", "goods_judge.html?id=" + P.id);
  }

  /* 面包屑第三级换成商品名 */
  var crumbs = $$(".breadcrumb a");
  if (crumbs.length >= 3) { crumbs[2].textContent = P.name.slice(0, 12); }

  /* ---------- 3. 规格组重建 ---------- */
  var chosen = {};   /* { 规格名: 选项值 } */
  $$(".type_select").forEach(function (g, idx) {
    var spec = P.specs[idx];
    if (!spec) { g.style.display = "none"; return; }
    g.style.display = "";
    chosen[spec.label] = spec.options[0];

    var html = "<label>" + spec.label + "：</label>";
    spec.options.forEach(function (opt, j) {
      html += '<a href="javascript:;" data-group="' + idx + '" data-val="' +
              opt + '" class="' + (j === 0 ? "select" : "") + '">' + opt + "</a>";
    });
    g.innerHTML = html;
  });

  /* 规格点击 */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest(".type_select a") : null;
    if (!a) return;
    e.preventDefault();
    var group = a.getAttribute("data-group");
    var val = a.getAttribute("data-val");
    var spec = P.specs[parseInt(group, 10)];
    if (!spec) return;

    a.parentNode.querySelectorAll("a").forEach(function (x) { x.classList.remove("select"); });
    a.classList.add("select");
    chosen[spec.label] = val;
    if (typeof refreshSpecTab === "function") refreshSpecTab();
  });

  /* ---------- 4. 数量加减 + 总价联动 ---------- */
  var numInput = $(".num_show");
  if (numInput) { numInput.value = "1"; }

  function getCount() {
    var n = parseInt(numInput ? numInput.value : "1", 10);
    if (isNaN(n) || n < 1) n = 1;
    if (n > 99) n = 99;
    return n;
  }
  function refreshTotal() {
    var n = getCount();
    if (numInput) numInput.value = String(n);
    var totalEl = $(".total em");
    if (totalEl) totalEl.textContent = (P.price * n).toFixed(2) + "元";
  }

  var plus = $(".num_add .add");
  var minus = $(".num_add .minus");
  if (plus)  plus.addEventListener("click",  function (e) { e.preventDefault(); if (numInput) numInput.value = String(Math.min(99, getCount() + 1)); refreshTotal(); });
  if (minus) minus.addEventListener("click", function (e) { e.preventDefault(); if (numInput) numInput.value = String(Math.max(1, getCount() - 1)); refreshTotal(); });
  if (numInput) {
    numInput.addEventListener("input", refreshTotal);
    numInput.addEventListener("blur", refreshTotal);
  }
  refreshTotal();

  /* ---------- 5. Tab 内容填实（原来详情与规格文案重复） ---------- */
  var tabs = $$(".tab_content");
  function fillTab(idx, heading, body) {
    var t = tabs[idx];
    if (!t) return;
    var dd = t.querySelector("dd");
    var dt = t.querySelector("dt");
    if (dt) dt.textContent = heading;
    if (dd) dd.textContent = body;
  }
  fillTab(0, "商品详情：", P.detail);
  function refreshSpecTab() {
    fillTab(1, "规格与包装：", P.pack + "　|　当前选择：" +
      P.specs.map(function (s) { return s.label + " " + chosen[s.label]; }).join(" / "));
  }
  refreshSpecTab();
  if (tabs[3]) {
    var dd3 = tabs[3].querySelector("dd");
    if (dd3) dd3.textContent = P.svc;
  }

  /* ---------- 6. 购物车存储 ---------- */
  var CART_KEY = "md_cart";
  function readCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { return []; }
  }
  function writeCart(arr) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(arr)); } catch (e) {}
  }

  function specText() {
    return P.specs.map(function (s) { return chosen[s.label]; }).join(" / ");
  }

  function addToCart() {
    var n = getCount();
    var cart = readCart();
    var sku = P.id + "|" + specText();
    var hit = null;
    for (var i = 0; i < cart.length; i++) { if (cart[i].sku === sku) { hit = cart[i]; break; } }
    if (hit) {
      hit.count += n;
    } else {
      cart.push({
        sku: sku, id: P.id, name: P.name, price: P.price,
        image: P.image, spec: specText(), count: n
      });
    }
    writeCart(cart);
    updateCartBadge();
    toast("已加入购物车 · " + P.name.slice(0, 16) + " ×" + n);
  }

  function updateCartBadge() {
    var cart = readCart();
    var total = cart.reduce(function (s, x) { return s + (x.count || 0); }, 0);
    var badge = $("#show_count");
    if (badge) badge.textContent = String(total);
    try { localStorage.setItem("md_cart_count", String(total)); } catch (e) {}
  }
  updateCartBadge();

  /* ---------- 7. Toast ---------- */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "demoToast";
      toastEl.style.cssText =
        "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);" +
        "background:rgba(31,35,41,.92);color:#fff;padding:14px 24px;border-radius:10px;" +
        "font-size:14px;z-index:99999;pointer-events:none;opacity:0;" +
        "transition:opacity .22s;box-shadow:0 8px 28px rgba(0,0,0,.22);max-width:70vw;text-align:center;";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.style.opacity = "0"; }, 1600);
  }

  /* ---------- 8. 按钮绑定 ---------- */
  var addBtn = $("#add_cart") || $(".add_cart");
  if (addBtn) {
    addBtn.addEventListener("click", function (e) { e.preventDefault(); addToCart(); });
  }

  var buyBtn = $(".buy_btn");
  if (buyBtn) {
    buyBtn.addEventListener("click", function (e) {
      e.preventDefault();
      try {
        localStorage.setItem("md_buy_now", JSON.stringify({
          id: P.id, name: P.name, price: P.price, image: P.image,
          spec: specText(), count: getCount()
        }));
      } catch (err) {}
      location.href = "place_order.html";
    });
  }

  var cartLink = $(".guest_cart .cart_name");
  if (cartLink) { cartLink.setAttribute("href", "cart.html"); }
  var cartWrap = $(".guest_cart");
  if (cartWrap) {
    cartWrap.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) return;
      location.href = "cart.html";
    });
  }

  console.log("[detail] 已渲染商品 #" + P.id + " " + P.name);
})();
