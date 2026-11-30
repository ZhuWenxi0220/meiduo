/* ============================================================
 * AI 处理历史记录 · 本地交互层
 * 数据来源：localStorage.md_ai_history（首次访问写入种子数据）
 * ============================================================ */
(function () {
  "use strict";

  var KEY = "md_ai_history";
  var PAGE_SIZE = 8;

  function $(id) { return document.getElementById(id); }

  function tip(msg, ok) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    t.style.background = ok === false ? "#c0392b" : "";
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 2000);
  }

  /* ---------- 种子数据 ---------- */
  var SEED = [
    { id: 1, time: "2026-11-08 16:42", type: "AI 识图",     target: "bag_canvas_013.jpg",   status: "已生成", cost: "1.6s", detail: "识别出 5 项属性：箱包/双肩包、米白+藏青、16oz 加厚帆布、18L、通勤上课短途。平均置信度 90.7%。" },
    { id: 2, time: "2026-11-08 15:18", type: "AI 英文翻译", target: "灰蓝色罗纹针织连衣裙", status: "已生成", cost: "1.2s", detail: "生成英文标题：Grey-Blue Ribbed Knit Dress · V-Neck Stretch Fabric。含 2 段详情描述，已套用术语库 7 个词条。" },
    { id: 3, time: "2026-11-08 14:05", type: "AI 营销文案", target: "日系复古帆布双肩包",   status: "已生成", cost: "1.5s", detail: "生成 TikTok 口播稿 1 段、卖点 5 条、话题标签 4 个。平台：TikTok Shop，市场：北美，语气：活泼。" },
    { id: 4, time: "2026-11-07 20:31", type: "AI 情感分析", target: "买家评论 · 英文好评",   status: "已生成", cost: "0.9s", detail: "情感倾向：正面（0.92）。关键词：beautiful design、fast shipping、premium fabric。未检测到负面信号。" },
    { id: 5, time: "2026-11-07 19:12", type: "AI 情感分析", target: "买家评论 · 中文差评",   status: "已生成", cost: "0.9s", detail: "情感倾向：负面（0.85）。顾虑：表面划痕、退款流程停滞。建议 24 小时内介入。" },
    { id: 6, time: "2026-11-07 11:48", type: "AI 识图",     target: "shoes_running_014.jpg", status: "已生成", cost: "1.7s", detail: "识别出 5 项属性：运动/跑鞋、白+荧光绿、飞织网面、42 码、日常跑步。平均置信度 88.2%。" },
    { id: 7, time: "2026-11-06 17:22", type: "AI 英文翻译", target: "陶瓷马克杯 350ml",      status: "已生成", cost: "1.1s", detail: "生成英文标题：Ceramic Mug 350ml · Microwave & Dishwasher Safe。术语库命中 4 条。" },
    { id: 8, time: "2026-11-06 10:03", type: "AI 营销文案", target: "无线降噪蓝牙耳机",      status: "已生成", cost: "1.6s", detail: "生成口播稿 1 段、卖点 4 条、标签 3 个。平台：Amazon，市场：西欧，语气：专业。" },
    { id: 9, time: "2026-11-05 21:15", type: "AI 识图",     target: "cream_repair_015.jpg",  status: "已生成", cost: "1.5s", detail: "识别出 5 项属性：美妆/面霜、乳白、神经酰胺+角鲨烷、50ml、干敏肌修护。平均置信度 91.3%。" },
    { id: 10, time: "2026-11-05 14:40", type: "AI 英文翻译", target: "智能运动手环",          status: "处理失败", cost: "—",  detail: "失败原因：原文过短（少于 8 个字），无法生成有效描述。建议补充材质、尺寸、功能等信息后重试。" },
    { id: 11, time: "2026-11-04 16:28", type: "AI 营销文案", target: "便携磁吸充电宝",        status: "已生成", cost: "1.4s", detail: "生成口播稿 1 段、卖点 5 条、标签 4 个。平台：TikTok Shop，市场：东南亚，语气：活泼。" },
    { id: 12, time: "2026-11-04 09:52", type: "AI 情感分析", target: "买家评论 · 中性带吐槽", status: "已生成", cost: "0.9s", detail: "情感倾向：中性（0.55）。顾虑：色差、尺码偏小。建议更新实拍图并修正尺码表。" }
  ];

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (!raw) {
      try { localStorage.setItem(KEY, JSON.stringify(SEED)); } catch (e) {}
      return SEED.slice();
    }
    try {
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : SEED.slice();
    } catch (e) { return SEED.slice(); }
  }

  function save(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
  }

  /* ---------- 状态 ---------- */
  var all = [];
  var filtered = [];
  var page = 1;

  function typeCls(t) {
    if (t === "AI 识图") return "t-img";
    if (t === "AI 英文翻译") return "t-tr";
    if (t === "AI 营销文案") return "t-cw";
    return "t-sa";
  }

  /* ---------- 筛选 ---------- */
  function applyFilter() {
    var ty = $("fType") ? $("fType").value : "";
    var d1 = $("fFrom") ? $("fFrom").value : "";
    var d2 = $("fTo") ? $("fTo").value : "";
    var kw = $("fKw") ? $("fKw").value.trim().toLowerCase() : "";

    filtered = all.filter(function (it) {
      if (ty && it.type !== ty) return false;
      var day = (it.time || "").slice(0, 10);
      if (d1 && day < d1) return false;
      if (d2 && day > d2) return false;
      if (kw) {
        var hay = (it.target + " " + it.detail).toLowerCase();
        if (hay.indexOf(kw) < 0) return false;
      }
      return true;
    });
    page = 1;
    render();
  }

  /* ---------- 渲染 ---------- */
  function render() {
    var tb = $("historyBody");
    if (!tb) return;

    var total = filtered.length;
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > pages) page = pages;
    var start = (page - 1) * PAGE_SIZE;
    var rows = filtered.slice(start, start + PAGE_SIZE);

    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="6" class="empty-row show">没有符合条件的记录</td></tr>';
    } else {
      var h = "";
      for (var i = 0; i < rows.length; i++) {
        var it = rows[i];
        var stCls = it.status === "已生成" ? "ok" : "fail";
        h += "<tr>"
          + '<td class="mono">' + it.time + "</td>"
          + '<td><span class="ttype ' + typeCls(it.type) + '">' + it.type + "</span></td>"
          + "<td>" + it.target + "</td>"
          + '<td><span class="hstatus ' + stCls + '">' + it.status + "</span></td>"
          + '<td class="mono">' + it.cost + "</td>"
          + '<td class="table-actions">'
          + '<a href="javascript:;" data-view="' + it.id + '">查看</a>'
          + '<a href="javascript:;" class="del" data-del="' + it.id + '">删除</a>'
          + "</td></tr>";
      }
      tb.innerHTML = h;
    }

    /* 统计 */
    var cnt = $("totalCount");
    if (cnt) cnt.textContent = total;

    /* 分页 */
    var pg = $("pager");
    if (pg) {
      var ph = '<span class="pg-info">第 ' + page + " / " + pages + " 页</span>";
      ph += '<button class="button small" data-pg="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + ">上一页</button>";
      ph += '<button class="button small" data-pg="' + (page + 1) + '"' + (page >= pages ? " disabled" : "") + ">下一页</button>";
      pg.innerHTML = ph;
      var bs = pg.querySelectorAll("[data-pg]");
      for (var k = 0; k < bs.length; k++) {
        bs[k].addEventListener("click", function () {
          var p = parseInt(this.getAttribute("data-pg"), 10);
          if (p >= 1 && p <= pages) { page = p; render(); }
        });
      }
    }

    /* 绑定查看 / 删除 */
    var vs = tb.querySelectorAll("[data-view]");
    for (var a = 0; a < vs.length; a++) {
      vs[a].addEventListener("click", function () { showDetail(this.getAttribute("data-view")); });
    }
    var ds = tb.querySelectorAll("[data-del]");
    for (var b = 0; b < ds.length; b++) {
      ds[b].addEventListener("click", function () { delOne(this.getAttribute("data-del")); });
    }
  }

  /* ---------- 详情 ---------- */
  function showDetail(id) {
    var it = null;
    for (var i = 0; i < all.length; i++) if (String(all[i].id) === String(id)) { it = all[i]; break; }
    if (!it) return;

    var m = $("detailModal");
    if (!m) return;
    $("dmType").textContent = it.type;
    $("dmTime").textContent = it.time;
    $("dmTarget").textContent = it.target;
    $("dmStatus").textContent = it.status;
    $("dmCost").textContent = it.cost;
    $("dmDetail").textContent = it.detail;
    if (m.showModal) { try { m.showModal(); } catch (e) { m.setAttribute("open", ""); } } else { m.setAttribute("open", ""); }
  }

  /* ---------- 删除 ---------- */
  function delOne(id) {
    if (!window.confirm("确定删除这条记录吗？")) return;
    all = all.filter(function (x) { return String(x.id) !== String(id); });
    save(all);
    applyFilter();
    tip("已删除");
  }

  function clearAll() {
    if (!all.length) { tip("没有记录可清空"); return; }
    if (!window.confirm("确定清空全部 " + all.length + " 条历史记录吗？此操作不可恢复。")) return;
    all = [];
    save(all);
    applyFilter();
    tip("历史记录已清空");
  }

  /* ---------- 初始化 ---------- */
  function init() {
    all = load();

    var q = $("doQuery");
    if (q) q.addEventListener("click", applyFilter);

    var r = $("doReset");
    if (r) r.addEventListener("click", function () {
      if ($("fType")) $("fType").value = "";
      if ($("fFrom")) $("fFrom").value = "";
      if ($("fTo")) $("fTo").value = "";
      if ($("fKw")) $("fKw").value = "";
      applyFilter();
    });

    var c = $("doClear");
    if (c) c.addEventListener("click", clearAll);

    var kw = $("fKw");
    if (kw) kw.addEventListener("keydown", function (e) { if (e.key === "Enter") applyFilter(); });

    /* 弹窗关闭 */
    var m = $("detailModal");
    if (m) {
      var cl = m.querySelectorAll("[data-close]");
      for (var i = 0; i < cl.length; i++) {
        cl[i].addEventListener("click", function () { if (m.close) m.close(); else m.removeAttribute("open"); });
      }
      m.addEventListener("click", function (e) { if (e.target === m) { if (m.close) m.close(); else m.removeAttribute("open"); } });
    }

    applyFilter();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
