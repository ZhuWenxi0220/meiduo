/* ============================================================
   我的订单：读取 localStorage 中的 md_orders 动态渲染
   依赖：无（纯原生 JS）
   ============================================================ */
(function () {
  "use strict";

  var box = document.getElementById("orderList");
  if (!box) return;

  /* 读取订单 */
  var orders = [];
  try {
    orders = JSON.parse(localStorage.getItem("md_orders") || "[]");
  } catch (e) {
    orders = [];
  }

  /* 空态 */
  if (!orders.length) {
    box.innerHTML =
      '<div class="order-empty">' +
      '<div class="order-empty__icon">📦</div>' +
      '<p>还没有任何订单</p>' +
      '<a href="buyer_home.html" class="order-empty__btn">去逛逛</a>' +
      "</div>";
    return;
  }

  /* 状态对应的操作按钮 */
  function actionOf(o) {
    if (o.status === "待付款") {
      return '<a class="order-btn order-btn--primary" href="pay_mock.html?order_id=' +
        encodeURIComponent(o.order_id) + '">去支付</a>';
    }
    if (o.status === "待收货") {
      return '<a class="order-btn" href="shipping_manage.html">查看物流</a>' +
        '<a class="order-btn order-btn--primary" href="goods_judge.html?id=' +
        (o.goods && o.goods[0] ? o.goods[0].id : 1) + '">确认收货</a>';
    }
    if (o.status === "已完成") {
      return '<a class="order-btn" href="goods_judge.html?id=' +
        (o.goods && o.goods[0] ? o.goods[0].id : 1) + '">去评价</a>' +
        '<a class="order-btn order-btn--primary" href="detail.html?id=' +
        (o.goods && o.goods[0] ? o.goods[0].id : 1) + '">再次购买</a>';
    }
    return "";
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  var html = "";

  for (var i = 0; i < orders.length; i++) {
    var o = orders[i];
    var goods = o.goods || [];

    var rows = "";
    for (var j = 0; j < goods.length; j++) {
      var g = goods[j];
      var sub = (parseFloat(g.price) * g.count).toFixed(2);
      rows +=
        '<div class="order-goods">' +
        '<img src="' + esc(g.image) + '" alt="' + esc(g.name) + '">' +
        '<div class="order-goods__info">' +
        '<h4>' + esc(g.name) + "</h4>" +
        '<p>¥' + esc(g.price) + " × " + g.count + "</p>" +
        "</div>" +
        '<div class="order-goods__subtotal">¥' + sub + "</div>" +
        "</div>";
    }

    /* 没有商品明细时兜底显示一行 */
    if (!rows) {
      rows = '<div class="order-goods"><div class="order-goods__info"><h4>订单商品</h4></div></div>';
    }

    html +=
      '<div class="order-block">' +
      '<div class="order-block__head">' +
      '<span class="order-block__time">' + esc(o.time) + "</span>" +
      '<span class="order-block__no">订单号：' + esc(o.order_id) + "</span>" +
      '<span class="order-block__status">' + esc(o.status || "已完成") + "</span>" +
      "</div>" +
      '<div class="order-block__body">' + rows + "</div>" +
      '<div class="order-block__foot">' +
      '<span class="order-block__pay">支付方式：' + esc(o.pay_method || "支付宝") + "</span>" +
      '<span class="order-block__total">实付：<b>¥' + esc(o.amount) + "</b></span>" +
      '<div class="order-block__actions">' + actionOf(o) + "</div>" +
      "</div>" +
      "</div>";
  }

  box.innerHTML = html;

  /* 头部用户名 */
  (function () {
    var m = document.cookie.match(/(^|;\s*)username=([^;]*)/);
    if (!m) return;
    var name = "";
    try { name = decodeURIComponent(m[2]); } catch (e) { name = m[2]; }
    var el = document.querySelector(".login_info em");
    if (el && name) el.textContent = name;
  })();
})();
