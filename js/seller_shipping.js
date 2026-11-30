/* 发货管理 · 卖家端 */
(function () {
  "use strict";

  var D = window.MD_ORDER;
  if (!D) return;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function money(n) { return "$" + (parseFloat(n) || 0).toFixed(2); }

  function toast(t) {
    var e = $("toast");
    if (!e) return;
    e.textContent = t;
    e.className = "toast show";
    clearTimeout(e._t);
    e._t = setTimeout(function () { e.className = "toast"; }, 1800);
  }

  /* 可发货 / 可跟踪的订单：pending + shipping */
  function list() {
    return D.all().filter(function (o) {
      return o.status === "pending" || o.status === "shipping";
    });
  }

  function deadline(time) {
    var d = new Date(String(time).replace(/-/g, "/"));
    if (isNaN(d.getTime())) return "";
    d.setDate(d.getDate() + 2);
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function goodsTitle(o) {
    return o.goods.map(function (g) {
      return esc(g.name) + " × " + (g.count || 1);
    }).join("　/　");
  }

  function addrHtml(o) {
    var a = o.address || [];
    var out = "<b>" + esc(o.buyer) + "</b>";
    for (var i = 0; i < a.length; i++) out += "<br>" + esc(a[i]);
    return out;
  }

  function item(o) {
    var wait = o.status === "pending";
    var st = wait
      ? '<span class="tag">待发货</span><div class="small">请在 ' + deadline(o.time) + " 前完成发货</div>"
      : '<span class="tag transit">运输中</span><div class="small">' +
        esc(o.carrier || "云途物流") + " · " + esc(o.tracking || "—") + "</div>";
    var act = wait
      ? '<button class="btn" onclick="openShip(\'' + o.orderId + '\')">去发货</button><br>' +
        '<button class="link" onclick="copyAddr(\'' + o.orderId + '\')">复制地址</button>'
      : '<button class="link" onclick="viewTrack(\'' + o.orderId + '\')">查看轨迹</button>';

    return '<article class="ship" data-state="' + (wait ? "wait" : "transit") +
      '" data-key="' + esc(o.orderId + " " + o.buyer + " " + (o.tracking || "") + " " + goodsTitle(o)) + '">' +
      "<div><div class=\"title\">" + goodsTitle(o) + "</div>" +
      '<div class="small">订单号：' + esc(o.orderId) + "</div>" +
      '<div class="small">' + (wait ? "下单时间：" : "发货时间：") +
      esc(wait ? o.time : (o.shipTime || o.time)) + "</div></div>" +
      '<div class="address">' + addrHtml(o) + "</div>" +
      "<div>" + st + "</div>" +
      "<div>" + act + "</div></article>";
  }

  function apply() {
    var box = $("shipList");
    if (!box) return;
    var k = ($("key") && $("key").value || "").toLowerCase().trim();
    var s = $("shipState") && $("shipState").value || "";
    var rows = list();
    var html = "", n = 0;

    for (var i = 0; i < rows.length; i++) {
      var o = rows[i];
      var key = (o.orderId + " " + o.buyer + " " + (o.tracking || "") + " " + goodsTitle(o)).toLowerCase();
      var st = o.status === "pending" ? "wait" : "transit";
      if (k && key.indexOf(k) < 0) continue;
      if (s && st !== s) continue;
      html += item(o);
      n++;
    }

    box.innerHTML = html;
    var em = $("empty");
    if (em) em.style.display = n ? "none" : "block";

    var all = $("shipAll"), w = $("shipWait"), t = $("shipTransit");
    if (all) all.textContent = list().length;
    if (w) w.textContent = list().filter(function (x) { return x.status === "pending"; }).length;
    if (t) t.textContent = list().filter(function (x) { return x.status === "shipping"; }).length;
  }

  /* ============ 发货弹窗 ============ */
  var curId = "";

  window.openShip = function (id) {
    var o = D.find(id);
    if (!o) { toast("订单不存在"); return; }
    curId = id;
    if ($("orderNo")) $("orderNo").value = id;
    if ($("tracking")) $("tracking").value = "";
    if ($("carrier")) $("carrier").value = "YunExpress";
    if ($("shipNote")) $("shipNote").value = "";
    var m = $("modal");
    if (m) m.className = "modal show";
  };

  window.closeShip = function () {
    var m = $("modal");
    if (m) m.className = "modal";
  };

  window.confirmShip = function () {
    if (!curId) return;
    var no = ($("tracking") && $("tracking").value || "").trim();
    if (!no) { toast("请填写物流单号"); return; }
    if (!/^[A-Za-z0-9]{6,30}$/.test(no)) { toast("物流单号格式不正确"); return; }
    var carrier = $("carrier") && $("carrier").value || "YunExpress";
    D.ship(curId, carrier, no);
    window.closeShip();
    toast("发货成功：" + carrier + " " + no);
    apply();

    /* 从订单管理点「去发货」跳来的，发完自动回订单管理看「运输中」 */
    if (/[?&]order=/.test(location.search)) {
      setTimeout(function () { location.href = "order_manage.html?state=shipping"; }, 1200);
    }
  };

  window.filterShip = function () { apply(); };
  window.resetShip = function () {
    if ($("key")) $("key").value = "";
    if ($("shipState")) $("shipState").value = "";
    apply();
  };

  window.copyAddr = function (id) {
    var o = D.find(id);
    if (!o) return;
    var txt = [o.buyer].concat(o.address || []).join(", ");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        toast("收货地址已复制");
      }, function () { toast("复制失败，请手动选择"); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast("收货地址已复制"); }
      catch (e) { toast("复制失败，请手动选择"); }
      document.body.removeChild(ta);
    }
  };

  /* ============ 物流轨迹 ============ */
  function addHour(base, h) {
    var d = new Date(String(base).replace(/-/g, "/"));
    if (isNaN(d.getTime())) d = new Date();
    d.setHours(d.getHours() + h);
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return (d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  window.viewTrack = function (id) {
    var o = D.find(id);
    if (!o) return;
    var base = o.shipTime || o.time;
    var steps = [
      { t: addHour(base, 0), n: "卖家已发货，等待揽收", on: 1 },
      { t: addHour(base, 6), n: "物流商已揽收 · " + (o.carrier || "云途物流"), on: 1 },
      { t: addHour(base, 22), n: "包裹已到达出口转运中心", on: 1 },
      { t: addHour(base, 46), n: "国际干线运输中，已离开中国", on: 1 },
      { t: addHour(base, 96), n: "抵达目的国，等待清关", on: 0 },
      { t: addHour(base, 130), n: "派送中", on: 0 }
    ];
    if ($("tkOrder")) $("tkOrder").textContent = o.orderId;
    if ($("tkNo")) $("tkNo").textContent = o.tracking || "—";
    if ($("tkCarrier")) $("tkCarrier").textContent = o.carrier || "—";

    var ul = $("tkSteps");
    if (ul) {
      ul.innerHTML = steps.map(function (s) {
        return '<li class="' + (s.on ? "on" : "") + '"><b>' + esc(s.n) + "</b><span>" + esc(s.t) + "</span></li>";
      }).join("");
    }
    var dlg = $("trackModal");
    if (dlg && dlg.showModal) dlg.showModal();
  };

  document.addEventListener("click", function (e) {
    if (e.target && e.target.hasAttribute("data-close")) {
      var d = e.target.closest("dialog");
      if (d) d.close();
    }
  });

  function boot() {
    apply();
    /* 从订单管理「去发货」跳过来时，自动打开该单的发货弹窗 */
    var m = new RegExp("[?&]order=([^&#]*)").exec(location.search);
    if (m) {
      var oid = decodeURIComponent(m[1]);
      setTimeout(function () {
        if (D.find(oid)) window.openShip(oid);
      }, 150);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else { boot(); }
})();
