/* ============================================================
 * 商品管理页 · 渲染与交互
 * 依赖：js/demo_products.js、js/seller_products.js
 * ============================================================ */
(function () {
  "use strict";

  var curTab = "all";
  var kw = "";
  var srcFilter = "";

  function $(id) { return document.getElementById(id); }

  function toast(t) {
    var e = $("toast");
    if (!e) return;
    e.textContent = t;
    e.className = "toast show";
    clearTimeout(e._t);
    e._t = setTimeout(function () { e.className = "toast"; }, 1800);
  }
  window.showToast = toast;

  function tagOf(st) {
    if (st === "up") return '<span class="tag up">出售中</span>';
    if (st === "low") return '<span class="tag low">库存预警</span>';
    return '<span class="tag down">已下架</span>';
  }

  function match(it) {
    if (kw) {
      var hay = (it.name + " " + MD_PRODUCT.spu(it.id)).toLowerCase();
      if (hay.indexOf(kw.toLowerCase()) < 0) return false;
    }
    if (srcFilter && it.source !== srcFilter) return false;
    if (curTab === "all") return true;
    return MD_PRODUCT.stateOf(it.id) === curTab;
  }

  function render() {
    var tb = $("goods");
    if (!tb) return;

    var list = MD_PRODUCT.all();
    var shown = list.filter(match);

    /* 统计 */
    var nAll = list.length, nUp = 0, nDown = 0, nLow = 0;
    for (var i = 0; i < list.length; i++) {
      var st = MD_PRODUCT.stateOf(list[i].id);
      if (st === "up") nUp++;
      else if (st === "low") nLow++;
      else nDown++;
    }
    var tn = $("totalNum");
    if (tn) tn.textContent = nAll;

    var tabs = document.querySelectorAll(".tabs .tab");
    var nums = [nAll, nUp, nDown, nLow];
    for (var t = 0; t < tabs.length; t++) {
      var sm = tabs[t].querySelector("small");
      if (sm) sm.textContent = "（" + nums[t] + "）";
    }

    if (!shown.length) {
      tb.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#8a929e;padding:40px 0">没有找到相关商品</td></tr>';
      return;
    }

    var h = "";
    for (var k = 0; k < shown.length; k++) {
      var it = shown[k];
      var st2 = MD_PRODUCT.stateOf(it.id);
      var stock = MD_PRODUCT.stockOf(it.id);
      var btnLabel = st2 === "down" ? "上架" : "下架";
      var btnFn = st2 === "down" ? "toggleShelf" : "toggleShelf";
      var lowBtn = stock < 10
        ? '<button onclick="restock(\'' + it.id + '\')">补货</button>'
        : "";

      h += '<tr data-name="' + it.name + '" data-status="' + st2 + '">'
        + '<td><div class="product">'
        + '<div class="pic"><a href="product_detail.html?id=' + encodeURIComponent(it.id) + '"><img src="' + it.image + '" alt=""></a></div>'
        + '<div><b><a href="product_detail.html?id=' + encodeURIComponent(it.id) + '" style="color:inherit;text-decoration:none">' + it.name + "</a></b><span>SPU: " + MD_PRODUCT.spu(it.id) + "</span></div>"
        + "</div></td>"
        + "<td>" + MD_PRODUCT.usd(it.priceUsd) + "</td>"
        + "<td>"
        + '<input type="number" min="0" value="' + stock + '" onchange="updateStock(\'' + it.id + '\', this.value)" style="width:64px">'
        + (stock === 0 ? ' <span class="tag low">缺货</span>' : "")
        + "</td>"
        + "<td>" + it.sold + "</td>"
        + "<td>" + tagOf(st2) + "</td>"
        + '<td style="color:#8c95a1;font-size:12px">' + MD_PRODUCT.timeOf(it.id) + "</td>"
        + '<td class="actions">'
        + '<a href="product_edit.html?id=' + encodeURIComponent(it.id) + '"><button>编辑</button></a>'
        + '<button onclick="toggleShelf(\'' + it.id + '\',this)">' + btnLabel + "</button>"
        + lowBtn
        + "</td></tr>";
    }
    tb.innerHTML = h;
  }

  window.toggleShelf = function (id, btn) {
    var st = MD_PRODUCT.stateOf(id);
    if (st === "down") {
      MD_PRODUCT.setStatus(id, "up");
      toast("商品已上架");
    } else {
      MD_PRODUCT.setStatus(id, "down");
      toast("商品已下架");
    }
    render();
  };

  window.restock = function (id) {
    MD_PRODUCT.setStock(id, 100);
    toast("已补货至 100 件");
    render();
  };

  window.updateStock = function (id, val) {
    var n = parseInt(val, 10);
    if (!isFinite(n) || n < 0) n = 0;
    MD_PRODUCT.setStock(id, n);
    toast("库存已更新为 " + n + " 件");
    render();
  };

  window.filterRows = function () {
    var k = $("keyword"), s = $("status"), src = $("source");
    kw = k ? k.value.trim() : "";
    srcFilter = src ? src.value : "";
    var sv = s ? s.value : "";
    if (sv) curTab = sv;
    render();
  };

  window.resetFilter = function () {
    if ($("keyword")) $("keyword").value = "";
    if ($("status")) $("status").value = "";
    if ($( "source" )) $( "source" ). value = "" ;
    kw = "";
    curTab = "all";
    syncTabs();
    render();
  };

  function syncTabs() {
    var tabs = document.querySelectorAll(".tabs .tab");
    var map = ["all", "up", "down", "low"];
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].className = "tab" + (map[i] === curTab ? " on" : "");
    }
  }

  function init() {
    /* tab 点击 */
    var tabs = document.querySelectorAll(".tabs .tab");
    var map = ["all", "up", "down", "low"];
    for (var i = 0; i < tabs.length; i++) {
      (function (idx) {
        tabs[idx].addEventListener("click", function () {
          curTab = map[idx];
          if ($("status")) $("status").value = (curTab === "all" ? "" : curTab);
          syncTabs();
          render();
        });
      })(i);
    }

    /* 搜索框：边输入边过滤（实时） */
    var k = $("keyword");
    if (k) {
      k.addEventListener("input", function () {
        kw = this.value.trim();
        render();
      });
      k.addEventListener("keydown", function (e) { if (e.key === "Enter") window.filterRows(); });
    }

    /* 状态下拉联动 tab */
    var s = $("status");
    if (s) s.addEventListener("change", function () {
      curTab = this.value || "all";
      syncTabs();
      render();
    });

    var src = $( "source" ); 
    if (src) src. addEventListener ( "change" , function ( ) {
      srcFilter = this . value ; 
      render ();
    });

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
