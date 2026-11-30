/* ============================================================
   购物车本地兜底：读写 localStorage.md_cart，不依赖后端
   同时覆盖原有的后端操作方法，避免接口报错打断演示
   ============================================================ */
(function () {
  "use strict";
  var KEY = "md_cart";

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function write(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {}
    try {
      localStorage.setItem("md_cart_count",
        String(a.reduce(function (s, x) { return s + (x.count || 0); }, 0)));
    } catch (e) {}
  }
  function toView(x) {
    return {
      id: x.id,
      name: x.name,
      spec: x.spec || "",
      price: x.price,
      count: x.count,
      default_image_url: x.image,
      selected: x.selected !== false,
      amount: (x.price * x.count).toFixed(2)
    };
  }
  /* 视图 → 存储 */
  function sync() {
    if (typeof vm === "undefined" || !vm || !vm.cart) return;
    var old = read();
    var map = {};
    old.forEach(function (x) { map[x.id + "|" + (x.spec || "")] = x; });
    var out = [];
    vm.cart.forEach(function (v) {
      var key = v.id + "|" + (v.spec || "");
      var base = map[key] || {};
      out.push({
        sku: key, id: v.id, name: v.name, price: v.price,
        image: v.default_image_url, spec: v.spec || "",
        count: parseInt(v.count, 10) || 1,
        selected: v.selected !== false
      });
    });
    write(out);
  }

  function boot() {
    if (typeof vm === "undefined" || !vm) return false;

    var local = read();
    if (!local.length) return false;

    /* 只在后端没给数据时接管 */
    if (vm.cart && vm.cart.length) return false;

    vm.cart = local.map(toView);

    /* 覆盖会打后端的方法 */
    vm.on_add = function (i) {
      var it = vm.cart[i];
      if (!it) return;
      it.count = (parseInt(it.count, 10) || 1) + 1;
      it.amount = (it.price * it.count).toFixed(2);
      sync();
    };
    vm.on_minus = function (i) {
      var it = vm.cart[i];
      if (!it) return;
      if ((parseInt(it.count, 10) || 1) > 1) {
        it.count = parseInt(it.count, 10) - 1;
        it.amount = (it.price * it.count).toFixed(2);
        sync();
      }
    };
    vm.on_input = function (i) {
      var it = vm.cart[i];
      if (!it) return;
      var n = parseInt(it.count, 10);
      if (isNaN(n) || n < 1) n = 1;
      if (n > 99) n = 99;
      it.count = n;
      it.amount = (it.price * n).toFixed(2);
      sync();
    };
    vm.on_delete = function (i) {
      vm.cart.splice(i, 1);
      sync();
    };
    vm.update_selected = function () { /* 本地无需请求 */ };
    vm.on_selected_all = function () {
      var all = vm.cart.every(function (x) { return x.selected; });
      vm.cart.forEach(function (x) { x.selected = !all; });
      sync();
    };

    return true;
  }

  var n = 0;
  var t = setInterval(function () { boot(); if (++n > 12) clearInterval(t); }, 500);
  boot();
})();
