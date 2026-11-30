/* ============================================================
   列表页本地数据兜底 + 分类筛选
   后端未启动 / 接口返回空时，用本地演示商品填充
   URL 参数：?cat=3c|cloth|home|beauty|food|baby
   ============================================================ */
(function () {
  "use strict";
  var P = window.BUYER_POOL || window.DEMO_PRODUCTS || [];
  if (!P.length) return;

  var CAT_NAME = window.BUYER_CATS || {
    "3c": "3C 数码", "cloth": "服饰鞋包", "home": "家居生活",
    "beauty": "美妆个护", "food": "食品生鲜", "baby": "母婴玩具",
    "other": "AI 上新"
  };

  function getParam(k) {
    var m = new RegExp("[?&]" + k + "=([^&#]*)").exec(location.search);
    return m ? decodeURIComponent(m[1]) : "";
  }

  var curCat = getParam("cat") || "";
  /* 美多原版导航用的是 cat=115 这类旧参数，不匹配任何本地类目时按「全部」处理，避免空列表 */
  if (curCat && !CAT_NAME[curCat]) curCat = "";

  function toItem(p) {
    return {
      id: p.id, cat: p.cat, name: p.name,
      url: "detail.html?id=" + p.id,
      default_image_url: p.image,
      price: p.price,
      comments: p.comments
    };
  }

  var ALL = P.map(toItem);
  var VIEW = curCat ? ALL.filter(function (x) { return x.cat === curCat; }) : ALL;

  var filled = false;
  function fill() {
    if (typeof vm === "undefined" || !vm) return false;
    if (vm.skus && vm.skus.length) return false;
    if (filled) return false;

    vm.skus = VIEW.slice();
    vm.hot_skus = ALL.slice(0, 3);
    vm.count = 1;
    vm.cat1 = { url: "buyer_home.html", name: "全部分类" };
    vm.cat2 = { name: CAT_NAME[curCat] || "全部商品" };
    vm.cat3 = { name: curCat ? (VIEW.length + " 件商品") : "全部商品" };
    filled = true;

    /* 该分类无商品时给空态 */
    if (!VIEW.length) {
      setTimeout(function () {
        var box = document.querySelector(".goods_type_list");
        if (box && !box.querySelector("li")) {
          box.innerHTML =
            '<li style="float:none;width:100%;text-align:center;padding:80px 0;color:#A9AEB8;">' +
            '<div style="font-size:44px;margin-bottom:14px;opacity:.35;">📦</div>' +
            '<div style="font-size:15px;color:#4E5969;margin-bottom:6px;">「' +
            (CAT_NAME[curCat] || "该分类") + '」商品正在上架中</div>' +
            '<div style="font-size:13px;">可以先看看 <a href="buyer_home.html" style="color:#FF6000;">全部商品</a></div>' +
            "</li>";
        }
      }, 300);
    }
    return true;
  }

  var n = 0;
  var t = setInterval(function () { fill(); if (++n > 12) clearInterval(t); }, 500);
  fill();
})();
