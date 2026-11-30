/* ============================================================
   本地接口拦截层（无后端也能跑通全流程）
   必须在各页面自己的 js 之前加载
   拦截：登录 / 地区 / 收货地址 / 结算 / 下单 / 购物车选择
   ============================================================ */
(function () {
  "use strict";
  if (!window.axios) return;

  var AREAS = window.DEMO_AREAS || [];
  var ADDR_KEY = "md_addresses";
  var CART_KEY = "md_cart";
  var BUYNOW_KEY = "md_buy_now";

  /* ---------------- 登录态（写 cookie，页面用 getCookie('username') 判断） ---------------- */
  function getCk(name) {
    var m = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[2]) : "";
  }
  function setCk(name, val) {
    document.cookie = name + "=" + encodeURIComponent(val) + "; path=/; max-age=86400";
  }
  function delCk(name) {
    document.cookie = name + "=; path=/; max-age=0";
  }

  function ensureLogin() {
    if (!getCk("username")) {
      setCk("username", "阿合");
      setCk("user_id", "1");
    }
  }
  ensureLogin();

  /* ---------------- 本地数据读写 ---------------- */
  function readJSON(key, def) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "null");
      return v === null ? def : v;
    } catch (e) { return def; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function loadAddr() {
    var a = readJSON(ADDR_KEY, null);
    if (a === null) {
      a = [{
        id: 1, receiver: "阿合", mobile: "13800138000",
        province: "四川省", city: "成都市", district: "武侯区",
        province_id: 510000, city_id: 510100, district_id: 510104,
        place: "一环路南一段 24 号 四川大学", email: "", tel: "",
        title: "家", is_default: true
      }];
      writeJSON(ADDR_KEY, a);
    }
    return a;
  }
  function saveAddr(a) { writeJSON(ADDR_KEY, a); }

  /* 首次进入给两条演示订单，避免「我的订单」空白 */
  function ensureOrders() {
    var o = readJSON("md_orders", null);
    if (o !== null) return;
    var now = new Date();
    function fmt(d) {
      function pad(n) { return n < 10 ? "0" + n : "" + n; }
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
        " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    }
    var d1 = new Date(now.getTime() - 3 * 86400000);
    var d2 = new Date(now.getTime() - 1 * 86400000);
    writeJSON("md_orders", [
      {
        order_id: "20261028153001",
        amount: "388.00",
        trade_id: "T20261028153001123",
        status: "待收货",
        pay_method: "支付宝",
        time: fmt(d1),
        goods: [
          { id: 15, name: "保湿修护面霜 50g 敏感肌可用", price: "189.00", count: 2,
            image: "images/goods/goods015.jpg" }
        ]
      },
      {
        order_id: "20261030104512",
        amount: "398.00",
        trade_id: "T20261030104512456",
        status: "已完成",
        pay_method: "货到付款",
        time: fmt(d2),
        goods: [
          { id: 13, name: "帆布双肩包 大容量通勤款", price: "139.00", count: 1,
            image: "images/goods/goods013.jpg" },
          { id: 14, name: "轻量运动跑鞋 透气缓震", price: "259.00", count: 1,
            image: "images/goods/goods014.jpg" }
        ]
      }
    ]);
  }
  ensureOrders();

  function readCart() { return readJSON(CART_KEY, []); }
  function readBuyNow() { return readJSON(BUYNOW_KEY, null); }

  function nextId(list) {
    var max = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id > max) max = list[i].id;
    }
    return max + 1;
  }

  function defaultIdOf(list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].is_default) return list[i].id;
    }
    return list.length ? list[0].id : 0;
  }

  /* ---------------- 地区查找 ---------------- */
  function subOf(id) {
    id = parseInt(id, 10);
    for (var i = 0; i < AREAS.length; i++) {
      if (AREAS[i].id === id) {
        return AREAS[i].cities.map(function (c) { return { id: c.id, name: c.name }; });
      }
      for (var j = 0; j < AREAS[i].cities.length; j++) {
        if (AREAS[i].cities[j].id === id) {
          return AREAS[i].cities[j].districts.map(function (d) { return { id: d.id, name: d.name }; });
        }
      }
    }
    return [];
  }

  /* 根据 id 补全省市区名称 */
  function fillAreaName(item) {
    for (var i = 0; i < AREAS.length; i++) {
      if (AREAS[i].id === item.province_id) {
        item.province = AREAS[i].name;
        for (var j = 0; j < AREAS[i].cities.length; j++) {
          if (AREAS[i].cities[j].id === item.city_id) {
            item.city = AREAS[i].cities[j].name;
            var ds = AREAS[i].cities[j].districts;
            for (var k = 0; k < ds.length; k++) {
              if (ds[k].id === item.district_id) item.district = ds[k].name;
            }
          }
        }
      }
    }
    return item;
  }

  /* ---------------- 结算数据 ---------------- */
  function buildSkus() {
    var bn = readBuyNow();
    if (bn) {
      return [{
        id: bn.id, name: bn.name, default_image_url: bn.image,
        price: bn.price, count: bn.count || 1
      }];
    }
    return readCart().map(function (c) {
      return {
        id: c.id, name: c.name, default_image_url: c.image,
        price: c.price, count: c.count || 1
      };
    });
  }

  /* ---------------- Promise 包装 ---------------- */
  function fake(data) {
    return Promise.resolve({ data: data, status: 200, statusText: "OK", headers: {} });
  }

  /* ---------------- 拦截 ---------------- */
  var _get = axios.get, _post = axios.post, _put = axios.put, _delete = axios.delete;

  axios.get = function (url) {
    var u = String(url || "");

    /* 下级地区 */
    var mArea = /\/areas\/(\d+)\/?/.exec(u);
    if (mArea) return fake({ sub_data: { subs: subOf(mArea[1]) } });

    /* 省份列表 */
    if (/\/areas\/?$/.test(u)) {
      return fake({
        province_list: AREAS.map(function (p) { return { id: p.id, name: p.name }; })
      });
    }

    /* 结算页数据 */
    if (/\/orders\/settlement\//.test(u)) {
      var addrs = loadAddr();
      return fake({
        context: {
          skus: buildSkus(),
          freight: "10.00",
          addresses: addrs,
          default_address_id: defaultIdOf(addrs)
        }
      });
    }

    /* 发起支付：指向本地模拟收银台 */
    var mPay = /\/payment\/([^\/]+)\//.exec(u);
    if (mPay) {
      return fake({
        code: 0,
        alipay_url: "pay_mock.html?order_id=" + encodeURIComponent(mPay[1])
      });
    }

    /* 购物车选中项（部分页面用） */
    if (/\/carts\/selection\//.test(u)) {
      return fake({ skus: buildSkus() });
    }

    /* 搜索：本地按名称过滤 */
    if (/\/search\/?$/.test(u)) {
      var params = (arguments[1] && arguments[1].params) || {};
      var kw = String(params.q || "").trim().toLowerCase();
      var pool = window.BUYER_POOL || window.DEMO_PRODUCTS || [];
      var hit = pool.filter(function (x) {
        if (!kw) return true;
        return (x.name + " " + (x.sub || "") + " " + (x.cat || "")).toLowerCase().indexOf(kw) >= 0;
      });
      return fake(hit.map(function (x) {
        return {
          id: x.id, name: x.name, price: x.price,
          default_image_url: x.image, comments: String(x.comments || 0),
          count: hit.length
        };
      }));
    }

    /* 地址列表：原代码读 response.data.addresses */
    if (/\/addresses\/?$/.test(u)) {
      var list = loadAddr();
      return fake({
        addresses: list,
        default_address_id: defaultIdOf(list),
        limit: ""
      });
    }

    return _get.apply(axios, arguments);
  };

  axios.post = function (url, body) {
    var u = String(url || "");

    /* 登录 */
    if (/\/login\/?$/.test(u)) {
      var uname = (body && (body.username || body.mobile)) || "阿合";
      setCk("username", uname);
      setCk("user_id", "1");
      return fake({ user_id: 1, username: uname });
    }

    /* 注册 */
    if (/\/register\/?$/.test(u)) {
      setCk("username", (body && body.username) || "阿合");
      setCk("user_id", "1");
      return fake({ user_id: 1, username: (body && body.username) || "阿合" });
    }

    /* 提交订单：原代码判断 response.data.code == 0 */
    if (/\/orders\/commit\//.test(u)) {
      /* 先算出实付金额再清空购物车，供支付页使用 */
      var paySkus = buildSkus();
      var payTotal = 0;
      for (var pi = 0; pi < paySkus.length; pi++) {
        payTotal += parseFloat(paySkus[pi].price) * paySkus[pi].count;
      }
      payTotal += 10;

      var orderId = "2026" + String(Date.now()).slice(-10);
      writeJSON("md_last_order", {
        order_id: orderId,
        amount: payTotal.toFixed(2),
        pay_method: (body && body.pay_method) || 1,
        time: Date.now()
      });

      try {
        localStorage.removeItem(CART_KEY);
        localStorage.removeItem("md_cart_count");
        localStorage.removeItem(BUYNOW_KEY);
      } catch (e) {}
      return fake({ code: 0, order_id: orderId, errmsg: "" });
    }

    /* 新增地址：原代码读 response.data.address（数组） */
    if (/\/addresses\/create\//.test(u)) {
      var list = loadAddr();
      var item = {};
      for (var k in body) { if (body.hasOwnProperty(k)) item[k] = body[k]; }
      item.id = nextId(list);
      item.province_id = parseInt(item.province_id, 10);
      item.city_id = parseInt(item.city_id, 10);
      item.district_id = parseInt(item.district_id, 10);
      fillAreaName(item);
      if (list.length === 0) item.is_default = true;
      list.push(item);
      saveAddr(list);
      return fake({ address: list });
    }

    /* 浏览历史等杂项，直接吞掉 */
    /* 用户资料 */
    if (/\/info\/?$/.test(u)) {
      var info = readJSON("md_user_info", null) || {};
      return fake({
        code: 0,
        info_data: {
          username: info.username || getCk("username") || "阿合",
          mobile: info.mobile || "138****8888",
          email: info.email || "",
          email_active: !!info.email_active
        }
      });
    }

    /* 浏览历史（本地无记录时返回空数组，页面显示空态） */
    if (/\/browse_histories\//.test(u)) {
      return fake({ skus: readJSON("md_history", []) });
    }

    if (/\/browse_histories\//.test(u)) return fake({});

    return _post.apply(axios, arguments);
  };

  axios.put = function (url, body) {
    var u = String(url || "");

    /* 修改密码：本地直接成功 */
    if (/\/password\/?$/.test(u)) {
      return fake({ code: 0, errmsg: "" });
    }

    /* 保存邮箱 */
    if (/\/emails\/?$/.test(u)) {
      var inf = readJSON("md_user_info", null) || {};
      inf.username = inf.username || getCk("username") || "阿合";
      inf.email = (body && body.email) || "";
      inf.email_active = true;
      writeJSON("md_user_info", inf);
      return fake({ code: 0, errmsg: "" });
    }

    /* 支付结果查询 */
    if (/\/payment\/status\//.test(u)) {
      var mTrade = /trade_id=([^&]+)/.exec(u);
      return fake({
        trade_id: mTrade ? decodeURIComponent(mTrade[1]) : ("T" + Date.now()),
        status: "TRADE_SUCCESS"
      });
    }

    /* 设为默认地址 */
    var mDef = /\/addresses\/(\d+)\/default\//.exec(u);
    if (mDef) {
      var defId = parseInt(mDef[1], 10);
      var list = loadAddr();
      for (var i = 0; i < list.length; i++) {
        list[i].is_default = (list[i].id === defId);
      }
      saveAddr(list);
      return fake({ address: list });
    }

    /* 修改地址 */
    var mEdit = /\/addresses\/(\d+)\/?/.exec(u);
    if (mEdit) {
      var id = parseInt(mEdit[1], 10);
      var list2 = loadAddr();
      for (var j = 0; j < list2.length; j++) {
        if (list2[j].id === id) {
          for (var key in body) {
            if (body.hasOwnProperty(key)) list2[j][key] = body[key];
          }
          list2[j].province_id = parseInt(list2[j].province_id, 10);
          list2[j].city_id = parseInt(list2[j].city_id, 10);
          list2[j].district_id = parseInt(list2[j].district_id, 10);
          fillAreaName(list2[j]);
        }
      }
      saveAddr(list2);
      return fake({ address: list2 });
    }

    return _put.apply(axios, arguments);
  };

  axios.delete = function (url) {
    var u = String(url || "");

    /* 退出登录 */
    if (/\/logout\//.test(u)) {
      delCk("username");
      delCk("user_id");
      return fake({});
    }

    /* 删除地址 */
    var m = /\/addresses\/(\d+)\/?/.exec(u);
    if (m) {
      var id = parseInt(m[1], 10);
      var list = loadAddr().filter(function (x) { return x.id !== id; });
      saveAddr(list);
      return fake({ address: list });
    }

    return _delete.apply(axios, arguments);
  };

  /* ---------------- 订单成功页「去支付 / 继续购物」直连收银台 ----------------
     不经过 axios 与 Vue 事件，排除拦截层失效导致的点击无反应 */
  window.mdNextOperate = function () {
    var v = window.vm || {};
    var oid = v.order_id || "";
    var amt = v.amount || "";
    var pay = v.pay_method;

    if (!oid) {
      var mm = /[?&]order_id=([^&]*)/.exec(window.location.search);
      if (mm) oid = decodeURIComponent(mm[1]);
    }
    if (!amt) {
      var ma = /[?&]amount=([^&]*)/.exec(window.location.search);
      if (ma) amt = decodeURIComponent(ma[1]);
    }

    if (String(pay) === "1") { window.location.href = "index.html"; return; }

    var last = readJSON("md_last_order", null);
    if (!last || String(last.order_id) !== String(oid)) {
      writeJSON("md_last_order", {
        order_id: oid, amount: amt || "0.00", pay_method: 2, time: Date.now()
      });
    }

    window.location.href = "pay_mock.html?order_id=" + encodeURIComponent(oid)
      + "&amount=" + encodeURIComponent(amt || "");
  };

  /* ---------------- 死链修补：美多原版 /goods/{id}.html 改为本地 detail.html ---------------- */
  function fixDeadLinks() {
    var as = document.querySelectorAll('a[href^="/goods/"]');
    for (var i = 0; i < as.length; i++) {
      var mm = /\/goods\/(\d+)\.html/.exec(as[i].getAttribute("href") || "");
      if (mm) as[i].setAttribute("href", "detail.html?id=" + mm[1]);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      fixDeadLinks();
      setTimeout(fixDeadLinks, 500);
    });
  } else {
    fixDeadLinks();
    setTimeout(fixDeadLinks, 500);
  }

  console.log("[demo_site] 本地接口已接管：登录 / 地区 / 地址 / 结算 / 下单，省份 " + AREAS.length + " 个");
})();
