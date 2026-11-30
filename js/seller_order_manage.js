/* ============================================================
 * 订单管理页 · 渲染与交互
 * 依赖：js/seller_orders.js
 * ============================================================ */
(function () {
  "use strict";

  var curTab = "all";
  var kw = "";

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

  var TAB_MAP = ["all", "unpaid", "pending", "shipping", "done"];

  function usd(n) {
    return "¥ " + (parseFloat(n) || 0).toFixed(2);
  }

  function statusCls(st) {
    if (st === "pending") return "status";
    if (st === "shipping") return "status ship";
    if (st === "done") return "status done";
    if (st === "unpaid") return "status unpaid";
    return "status after";
  }

  function match(o) {
    if (curTab !== "all" && o.status !== curTab) return false;
    if (!kw) return true;
    var hay = (o.orderId + " " + o.buyer + " " + o.goods.map(function (g) { return g.name; }).join(" ")).toLowerCase();
    return hay.indexOf(kw.toLowerCase()) > -1;
  }

  function actionCell(o) {
    if (o.status === "pending")
      return '<a class="link" href="shipping_manage.html?order=' + encodeURIComponent(o.orderId) + '">去发货</a>';
    if (o.status === "shipping")
      return '<button class="link" onclick="viewTrack(\'' + o.orderId + '\')">查看物流</button>';
    if (o.status === "unpaid")
      return '<button class="link" onclick="showToast(\'已向买家发送付款提醒\')">催付款</button>';
    if (o.status === "after")
      return '<button class="link" onclick="viewDetail(\'' + o.orderId + '\')">处理售后</button>';
    return '<button class="link" onclick="viewDetail(\'' + o.orderId + '\')">查看详情</button>';
  }

  function render() {
    var box = $("orders");
    if (!box) return;

    var list = window.MD_ORDER.all();

    /* 统计 */
    var n = { all: list.length, unpaid: 0, pending: 0, shipping: 0, done: 0, after: 0 };
    for (var i = 0; i < list.length; i++) {
      if (n[list[i].status] != null) n[list[i].status]++;
    }
    var stats = document.querySelectorAll(".stats .stat b");
    if (stats.length >= 4) {
      stats[0].textContent = n.all;
      stats[1].textContent = n.unpaid;
      stats[2].textContent = n.pending;
      stats[3].textContent = n.after;
    }

    /* tab 数字 */
    /* 别的标签页发完货切回来，自动刷新，不用手动 F5 */
    window.addEventListener("storage", function (e) {
      if (!e.key || e.key === "md_order_status" || e.key === "md_orders") render();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) render();
    });

    var tabs = document.querySelectorAll(".tabs .tab");
    var counts = [n.all, n.unpaid, n.pending, n.shipping, n.done];
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].innerHTML = ["全部", "待付款", "待发货", "运输中", "已完成"][t]
        + ' <small>（' + (counts[t] || 0) + '）</small>';
      tabs[t].className = "tab" + (TAB_MAP[t] === curTab ? " on" : "");
    }

    var shown = list.filter(match);
    if (!shown.length) {
      box.innerHTML = '<div style="padding:48px 0;text-align:center;color:#8a929e;font-size:13px">没有符合条件的订单</div>';
      return;
    }

    var h = "";
    for (var k = 0; k < shown.length; k++) {
      var o = shown[k];
      var total = (o.amount + (o.freight || 0)).toFixed(2);
      var firstGood = o.goods[0] || {};
      var extra = o.goods.length > 1 ? ' 等 ' + o.goods.length + " 件" : "";

      h += '<article class="order" data-state="' + o.status + '" data-key="'
        + (o.orderId + " " + o.buyer + " " + o.goods.map(function (g) { return g.name; }).join(" ")) + '">'
        + '<div class="order-head">'
        + "<span>订单号：" + o.orderId + "</span>"
        + "<span>下单时间：" + o.time + "</span>"
        + "<span>销售站点：" + o.site + "</span>"
        + "</div>"
        + '<div class="order-body">'
        + '<div class="cell"><div class="prod">'
        + '<div class="pic"><img src="' + (firstGood.image || "images/goods/goods013.jpg") + '" alt=""></div>'
        + "<div><b>" + (firstGood.name || "商品") + "</b><span>" + (firstGood.spec || "") + extra + "</span></div>"
        + "</div></div>"
        + '<div class="cell">' + o.buyer + "<br><small>" + o.country + "</small></div>"
        + '<div class="cell">' + usd(total) + "<br><small>含运费 " + usd(o.freight || 0) + "</small></div>"
        + '<div class="cell"><span class="' + statusCls(o.status) + '">'
        + window.MD_ORDER.statusText(o.status) + "</span></div>"
        + '<div class="cell">' + actionCell(o) + "</div>"
        + "</div></article>";
    }
    box.innerHTML = h;
  }

  /* ---------- 物流弹窗 ---------- */
  window.viewTrack = function (id) {
    var o = window.MD_ORDER.find(id);
    if (!o) return;
    var dlg = $("trackModal");
    if (!dlg) { toast("物流单号：" + (o.tracking || "暂无")); return; }

    $("tkNo").textContent = o.tracking || "暂无";
    $("tkCarrier").textContent = (o.carrier || "云途物流") + (o.shipTime ? " · " + o.shipTime + " 发出" : "");
    $("tkOrder").textContent = o.orderId;

    /* 刚发的货用发货时间作时间线基准，比用下单时间更贴近实际 */
    var base = o.shipTime || o.time;
    var steps = [
      { t: o.time, s: "订单已创建，等待揽收", on: true },
      { t: base, s: "已揽收，离开深圳分拨中心", on: true },
      { t: addHour(base, 20), s: "已到达洛杉矶清关中心", on: true },
      { t: addHour(base, 44), s: "清关完成，转运至派送网点", on: o.status === "done" },
      { t: addHour(base, 70), s: "已签收", on: o.status === "done" }
    ];
    var h = "";
    for (var i = steps.length - 1; i >= 0; i--) {
      h += '<li class="' + (steps[i].on ? "on" : "") + '">'
        + "<b>" + steps[i].s + "</b><span>" + (steps[i].on ? steps[i].t : "待更新") + "</span></li>";
    }
    $("tkSteps").innerHTML = h;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  };

  function addHour(base, h) {
    var d = new Date(String(base).replace(/-/g, "/"));
    if (isNaN(d.getTime())) return base;
    d.setHours(d.getHours() + h);
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate())
      + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  /* ---------- 详情弹窗 ---------- */
  window.viewDetail = function (id) {
    var o = window.MD_ORDER.find(id);
    if (!o) return;
    var dlg = $("detailModal");
    if (!dlg) return;

    $("dtOrder").textContent = o.orderId;
    $("dtTime").textContent = o.time;
    $("dtBuyer").textContent = o.buyer + "（" + o.country + "）";
    $("dtStatus").textContent = window.MD_ORDER.statusText(o.status);

    var h = "";
    for (var i = 0; i < o.goods.length; i++) {
      var g = o.goods[i];
      h += '<div class="dt-item">'
        + '<img src="' + (g.image || "images/goods/goods013.jpg") + '" alt="">'
        + "<div><b>" + g.name + "</b><span>" + g.spec + "</span></div>"
        + "<em>" + usd(g.price) + " × " + g.count + "</em>"
        + "</div>";
    }
    $("dtGoods").innerHTML = h;
    $("dtAmount").textContent = usd(o.amount);
    $("dtFreight").textContent = usd(o.freight || 0);
    $("dtTotal").textContent = usd((o.amount + (o.freight || 0)));

    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  };

  /* ---------- 筛选 ---------- */
  window.filterOrders = function () {
    kw = $("key") ? $("key").value.trim() : "";
    var sv = $("state") ? $("state").value : "";
    if (sv) curTab = sv;
    render();
  };

  window.resetOrders = function () {
    if ($("key")) $("key").value = "";
    if ($("state")) $("state").value = "";
    kw = "";
    curTab = "all";
    render();
  };

  function init() {
    /* 支持从发货页跳回时直接定位到「运输中」 */
    var q = new RegExp("[?&]state=([^&#]*)").exec(location.search);
    if (q) {
      var st0 = decodeURIComponent(q[1]);
      if (TAB_MAP.indexOf(st0) > -1) {
        curTab = st0;
        if ($("state")) $("state").value = st0;
      }
    }

    var tabs = document.querySelectorAll(".tabs .tab");
    for (var i = 0; i < tabs.length; i++) {
      (function (idx) {
        tabs[idx].addEventListener("click", function () {
          curTab = TAB_MAP[idx];
          if ($("state")) $("state").value = (curTab === "all" ? "" : curTab);
          render();
        });
      })(i);
    }

    var k = $("key");
    if (k) k.addEventListener("keydown", function (e) { if (e.key === "Enter") window.filterOrders(); });

    var s = $("state");
    if (s) s.addEventListener("change", function () {
      curTab = this.value || "all";
      render();
    });

    /* 弹窗关闭 */
    var dlgIds = ["trackModal", "detailModal"];
    for (var d = 0; d < dlgIds.length; d++) {
      var dlg = $(dlgIds[d]);
      if (!dlg) continue;
      (function (el) {
        var btns = el.querySelectorAll("[data-close]");
        for (var b = 0; b < btns.length; b++) {
          btns[b].addEventListener("click", function () {
            if (el.close) el.close(); else el.removeAttribute("open");
          });
        }
        el.addEventListener("click", function (e) {
          if (e.target === el) { if (el.close) el.close(); else el.removeAttribute("open"); }
        });
      })(dlg);
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
