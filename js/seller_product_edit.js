/* ============================================================
 * 商品编辑页 · 加载 / 上传预览 / 保存
 * 依赖：js/demo_products.js、js/seller_products.js
 * URL：product_edit.html?id=spu-3  编辑已有
 *      product_edit.html            新建
 * ============================================================ */
(function () {
  "use strict";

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

  var editingId = null;   /* null 表示新建 */
  var newImage = null;    /* 用户新选的图片 dataURL */

  function getId() {
    var m = /[?&]id=([^&]*)/.exec(window.location.search);
    return m ? decodeURIComponent(m[1]) : "";
  }

  /* ---------- 加载 ---------- */
  function load() {
    var id = getId();
    if (!id) {
      /* 新建模式 */
      if ($("pageTitle")) $("pageTitle").textContent = "发布新商品";
      if ($("pageSub")) $("pageSub").textContent = "填写商品信息后可直接上架到店铺";
      if ($("fStock")) $("fStock").value = "100";
      if ($("fPrice")) $("fPrice").value = "";
      if ($("fWeight")) $("fWeight").value = "0.35";
      if ($("fCode")) $("fCode").value = "MD-" + (Math.floor(Math.random() * 90000) + 10000);
      return;
    }

    var g = window.MD_PRODUCT.find(id);
    if (!g) { toast("商品不存在"); return; }
    editingId = g.id;

    if ($("pageTitle")) $("pageTitle").textContent = "编辑商品";
    if ($("pageSub")) $("pageSub").textContent = g.name;
    if ($("fName")) $("fName").value = g.name;
    if ($("fPrice")) $("fPrice").value = g.priceUsd.toFixed(2);
    if ($("fStock")) $("fStock").value = window.MD_PRODUCT.stockOf(g.id);
    if ($("fCode")) $("fCode").value = window.MD_PRODUCT.spu(g.id);
    if ($("fPoints")) {
      $("fPoints").value = g.sub
        ? g.sub.split(/[·、]/).map(function (x) { return x.trim(); }).filter(Boolean).join("\n")
        : "";
    }
    if ($("fCat") && g.cat) {
      var opts = $("fCat").options;
      for (var i = 0; i < opts.length; i++) if (opts[i].value === g.cat) { $("fCat").selectedIndex = i; break; }
    }

    /* 主图预览 */
    if (g.image) showPreview(g.image);
  }

  function showPreview(src) {
    var img = $("upPreview"), hint = $("upHint");
    if (!img) return;
    img.src = src;
    img.style.display = "block";
    if (hint) hint.style.display = "none";
  }

  /* ---------- 保存 ---------- */
  function save(publish) {
    var form = $("form");
    if (form && form.reportValidity && !form.reportValidity()) return;

    var name = ($("fName") ? $("fName").value : "").trim();
    if (!name) { toast("请填写商品名称"); return; }

    var price = parseFloat($("fPrice") ? $("fPrice").value : "");
    if (!isFinite(price) || price <= 0) { toast("售价必须是大于 0 的数字"); return; }

    var stockRaw = ($("fStock") ? $("fStock").value : "").trim();
    var stock = Number(stockRaw);
    if (stockRaw === "" || !isFinite(stock) || stock < 0 || stock % 1 !== 0) {
      toast("库存必须是非负整数");
      return;
    }

    var data = {
      name: name,
      priceUsd: price,
      sub: ($("fPoints") ? $("fPoints").value : "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean).join(" · "),
      image: newImage || undefined
    };

    if (editingId) {
      window.MD_PRODUCT.saveEdit(editingId, data);
      window.MD_PRODUCT.setStock(editingId, stock);
      window.MD_PRODUCT.setStatus(editingId, publish ? "up" : "down");
      toast(publish ? "已保存并上架" : "已保存为草稿");
    } else {
      /* 新建：写入 md_ai_products */
      var list = [];
      try { list = JSON.parse(localStorage.getItem("md_ai_products") || "[]") || []; } catch (e) { list = []; }
      list.unshift({
        name: name,
        price: price.toFixed(2),
        image: newImage || "images/goods/goods013.jpg",
        time: Date.now()
      });
      try { localStorage.setItem("md_ai_products", JSON.stringify(list.slice(0, 30))); } catch (e) {}
      toast(publish ? "新商品已上架" : "已保存为草稿");
    }

    setTimeout(function () { window.location.href = "product_manage.html"; }, 900);
  }
  window.save = save;

  /* ---------- 初始化 ---------- */
  function init() {
    /* 图片上传 */
    var box = $("upBox"), file = $("upFile");
    if (box && file) {
      box.addEventListener("click", function () { file.click(); });
      file.addEventListener("change", function () {
        var f = this.files && this.files[0];
        if (!f) return;
        if (f.size > 2.5 * 1024 * 1024) { toast("图片请控制在 2.5MB 以内"); this.value = ""; return; }
        var r = new FileReader();
        r.onload = function (e) {
          newImage = e.target.result;
          showPreview(newImage);
          toast("主图已更新");
        };
        r.readAsDataURL(f);
        this.value = "";
      });
    }

    load();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
