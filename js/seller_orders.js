/* ============================================================
 * 卖家端订单数据层 · 供 订单管理 / 发货管理 共用
 * 数据源：localStorage.md_orders（买家下单产生）
 *         + 种子订单（覆盖全部状态，便于演示）
 *         + localStorage.md_order_status（卖家侧状态流转）
 * ============================================================ */
(function () {
  "use strict";

  var K_STATUS = "md_order_status";
  var K_SEED = "md_seller_seed_orders";

  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; }
    catch (e) { return d; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var SEED = [
    { orderId: "OD20261108001", time: "2026-11-08 15:42", site: "美国", buyer: "Emma Wilson", address: ["125 W 25th St", "New York, NY 10001", "United States"], country: "United States",
      amount: 279.00, freight: 0, status: "pending",
      goods: [{ name: "无线降噪蓝牙耳机", spec: "曜石黑 · 1 件", image: "images/goods/goods005.jpg", price: 279.00, count: 1 }] },
    { orderId: "OD20261108002", time: "2026-11-08 10:16", site: "英国", buyer: "Liam Brown", address: ["10 Oxford Street", "London W1D 1BS", "United Kingdom"], country: "United Kingdom",
      amount: 199.00, freight: 21.00, status: "pending",
      goods: [{ name: "便携磁吸充电宝", spec: "冰川白 · 1 件", image: "images/goods/goods006.jpg", price: 199.00, count: 1 }] },
    { orderId: "OD20261107018", time: "2026-11-07 19:33", site: "加拿大", buyer: "Sophia Lee", address: ["88 King St W", "Toronto, ON M5H 1J9", "Canada"], country: "Canada",
      amount: 419.00, freight: 35.00, status: "shipping",
      goods: [{ name: "复古机械键盘", spec: "奶油白 · 1 件", image: "images/goods/goods007.jpg", price: 419.00, count: 1 }],
      tracking: "YT20261107018", carrier: "云途物流" },
    { orderId: "OD20261106009", time: "2026-11-06 14:05", site: "澳大利亚", buyer: "Oliver Chen", address: ["21 Collins St", "Melbourne VIC 3000", "Australia"], country: "Australia",
      amount: 319.00, freight: 0, status: "shipping",
      goods: [{ name: "智能运动手环", spec: "深空灰 · 2 件", image: "images/goods/goods008.jpg", price: 160.00, count: 2 }],
      tracking: "YT20261106009", carrier: "燕文物流" },
    { orderId: "OD20261104012", time: "2026-11-04 09:20", site: "德国", buyer: "Mia Schmidt", address: ["Hauptstrasse 12", "10115 Berlin", "Germany"], country: "Germany",
      amount: 899.00, freight: 56.00, status: "done",
      goods: [{ name: "日系复古帆布双肩包", spec: "米白+藏青 · 1 件", image: "images/goods/goods013.jpg", price: 899.00, count: 1 }] },
    { orderId: "OD20261102003", time: "2026-11-02 17:48", site: "法国", buyer: "Noah Martin", address: ["48 Rue de Rivoli", "75004 Paris", "France"], country: "France",
      amount: 546.00, freight: 0, status: "after",
      goods: [{ name: "轻量运动跑鞋", spec: "白+荧光绿 · 1 件", image: "images/goods/goods014.jpg", price: 546.00, count: 1 }] },
    { orderId: "OD20261101007", time: "2026-11-01 11:02", site: "美国", buyer: "Ava Johnson", address: ["700 N Michigan Ave", "Chicago, IL 60611", "United States"], country: "United States",
      amount: 188.00, freight: 14.00, status: "unpaid",
      goods: [{ name: "陶瓷马克杯 350ml", spec: "奶白 · 1 件", image: "images/goods/goods016.jpg", price: 188.00, count: 1 }] }
  ];

  var STATUS_TEXT = {
    unpaid: "待付款", pending: "待发货", shipping: "运输中",
    done: "已完成", after: "售后处理中"
  };

  /* 把买家端 md_orders 转成卖家端结构 */
  function fromBuyer() {
    var raw = read("md_orders", []);
    if (!Array.isArray(raw)) return [];
    return raw.map(function (o, i) {
      var g = (o.goods && o.goods[0]) || {};
      var st = "pending";
      if (o.status === "已完成") st = "done";
      else if (o.status === "待收货") st = "shipping";
      else if (o.status === "待付款") st = "unpaid";
      var amount = parseFloat(o.amount) || 0;
      return {
        orderId: "OD" + String(o.order_id || "").slice(-11),
        rawId: o.order_id,
        time: o.time || "",
        site: "中国",
        buyer: "阿合",
        country: "China",
        amount: amount,
        freight: 0,
        status: st,
        goods: (o.goods || []).map(function (x) {
          return {
            name: x.name, spec: "× " + (x.count || 1) + " 件",
            image: x.image || "images/goods/goods013.jpg",
            price: parseFloat(x.price) || 0,
            count: x.count || 1
          };
        }),
        tracking: st === "shipping" ? "YT" + String(o.order_id || "").slice(-9) : "",
        carrier: st === "shipping" ? "云途物流" : "",
        address: ["北京市朝阳区建国路 88 号", "SOHO 现代城 B 座 1203", "China"],
        fromBuyer: true
      };
    });
  }

  function all() {
    var over = read(K_STATUS, {});
    var list = fromBuyer().concat(SEED.map(function (o) {
      var c = {};
      for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) c[k] = o[k];
      return c;
    }));
    /* 应用状态覆盖 */
    for (var i = 0; i < list.length; i++) {
      var ov = over[list[i].orderId];
      if (ov && typeof ov === "object") {
        if (ov.status) list[i].status = ov.status;
        if (ov.tracking) list[i].tracking = ov.tracking;
        if (ov.carrier) list[i].carrier = ov.carrier;
        if (ov.shipTime) list[i].shipTime = ov.shipTime;
      } else if (ov) {
        list[i].status = ov;
      }
    }
    /* 按时间倒序 */
    list.sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); });
    return list;
  }

  function find(id) {
    var list = all();
    for (var i = 0; i < list.length; i++) if (list[i].orderId === id) return list[i];
    return null;
  }

  function setStatus(id, st) {
    var m = read(K_STATUS, {});
    var cur = m[id];
    /* 已经存成对象（含物流信息）时只改 status，别把整条覆盖掉 */
    if (cur && typeof cur === "object") {
      cur.status = st;
      m[id] = cur;
    } else {
      m[id] = st;
    }
    write(K_STATUS, m);
  }

  /* 发货：状态 + 承运商 + 单号 + 时间，一次写全 */
  function ship(id, carrier, tracking) {
    var m = read(K_STATUS, {});
    var cur = m[id];
    var st = (cur && typeof cur === "object")
      ? cur
      : { status: (typeof cur === "string" ? cur : "") };
    st.status = "shipping";
    st.carrier = carrier;
    st.tracking = tracking;
    st.shipTime = nowStr();
    m[id] = st;
    write(K_STATUS, m);
  }

  function setTrack(id, carrier, tracking) {
    var m = read(K_STATUS, {});
    var cur = m[id];
    var st = (cur && typeof cur === "object") ? cur : { status: cur || "" };
    st.carrier = carrier;
    st.tracking = tracking;
    st.shipTime = nowStr();
    m[id] = st;
    write(K_STATUS, m);
  }

  function nowStr() {
    var d = new Date();
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
      " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function statusText(st) { return STATUS_TEXT[st] || st; }

  window.MD_ORDER = {
    all: all, find: find, setStatus: setStatus, setTrack: setTrack, ship: ship,
    statusText: statusText, nowStr: nowStr, STATUS_TEXT: STATUS_TEXT
  };
})();
