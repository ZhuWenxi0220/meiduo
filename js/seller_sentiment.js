/* ============================================================
 * AI 情感分析 · 本地交互层
 * 依赖：无（纯原生 JS）
 * 作用：把静态页面的"分析结果写死"改成按输入文本匹配不同样本
 * ============================================================ */
(function () {
  "use strict";

  /* ---------- 工具 ---------- */
  function $(id) { return document.getElementById(id); }

  function tip(msg, ok) {
    var t = document.querySelector(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    if (ok === false) t.style.background = "#c0392b";
    else t.style.background = "";
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 2000);
  }

  /* ---------- 样本库 ----------
   * 每组包含：关键词（用于匹配）、情感倾向、置信度、关键词提取、
   *           买家顾虑、建议回复、推荐动作
   */
  var SAMPLES = [
    {
      keys: ["beautiful", "fast", "premium", "love", "gorgeous", "amazing", "perfect", "recommend"],
      lang: "en",
      sentiment: "正面",
      score: 0.92,
      label: "Positive",
      keywords: ["beautiful design", "fast shipping", "premium fabric", "highly recommend"],
      concerns: [],
      concernNote: "未检测到明确负面信号",
      reply: "Thank you so much for your kind words! We're thrilled that the fabric quality and delivery speed met your expectations. If you'd like, we can send you a care guide to keep the piece looking new for longer.",
      action: "邀请追加晒图评价 · 推送同系列新款"
    },
    {
      keys: ["质量好", "物流快", "回购", "满意", "喜欢", "不错", "好评", "划算"],
      lang: "zh",
      sentiment: "正面",
      score: 0.89,
      label: "Positive",
      keywords: ["质量好", "颜色准确", "物流快", "客服态度好", "会回购"],
      concerns: [],
      concernNote: "未检测到明确负面信号",
      reply: "感谢您的认可！很高兴颜色和物流都符合您的期待。您复购时可以使用专属优惠码 WELCOME10，我们也会持续保持发货时效。",
      action: "发放复购优惠券 · 邀请加入会员"
    },
    {
      keys: ["还行", "有点", "但是", "不过", "一般", "偏小", "偏大", "色差", "建议"],
      lang: "zh",
      sentiment: "中性",
      score: 0.55,
      label: "Neutral",
      keywords: ["整体可接受", "颜色偏深", "尺码偏小"],
      concerns: ["色差：实物比图片深约一个色阶", "尺码：偏小，建议按尺码表加大一码"],
      concernNote: "两处可改进点，均属于描述准确性问题",
      reply: "感谢您的详细反馈！关于色差，我们会在详情页补充自然光下的实拍图；关于尺码，已更新尺码表并标注「建议加大一码」。您的意见对我们很有帮助。",
      action: "更新详情页实拍图 · 修正尺码表标注"
    },
    {
      keys: ["broken", "damaged", "terrible", "disappointed", "no reply", "refund", "worst", "late"],
      lang: "en",
      sentiment: "负面",
      score: 0.88,
      label: "Negative",
      keywords: ["arrived broken", "poor packaging", "no customer support response"],
      concerns: ["包装：运输过程中破损", "客服：三次联系未获回复", "情绪：明确表达失望"],
      concernNote: "高风险投诉，建议 24 小时内介入",
      reply: "We're very sorry about the damaged item and the lack of response — that's not the standard we hold ourselves to. We've issued a full refund and are switching to reinforced packaging this week. A replacement is on its way at no cost.",
      action: "优先退款 · 转人工客服跟进 · 排查包装供应商"
    },
    {
      keys: ["划痕", "破损", "退款", "没处理", "失望", "差评", "投诉", "退货"],
      lang: "zh",
      sentiment: "负面",
      score: 0.85,
      label: "Negative",
      keywords: ["收到有划痕", "退款未处理", "表达失望"],
      concerns: ["质量：表面划痕", "售后：退款流程停滞", "情绪：不满升级风险"],
      concernNote: "高风险投诉，建议 24 小时内介入",
      reply: "非常抱歉给您带来不好的体验。已为您加急处理退款，预计 1-3 个工作日到账。同时我们会排查该批次的表面处理工艺，避免同类问题再次发生。",
      action: "加急退款 · 质检同批次库存 · 主动电话回访"
    }
  ];

  /* ---------- 匹配 ---------- */
  function match(text) {
    var low = String(text || "").toLowerCase();
    var best = null, bestHit = 0;
    for (var i = 0; i < SAMPLES.length; i++) {
      var s = SAMPLES[i], hit = 0;
      for (var j = 0; j < s.keys.length; j++) {
        if (low.indexOf(String(s.keys[j]).toLowerCase()) > -1) hit++;
      }
      if (hit > bestHit) { bestHit = hit; best = s; }
    }
    if (best) return best;
    /* 没命中关键词时，做一次粗粒度情感判断 */
    var pos = ["good", "great", "nice", "happy", "好", "棒", "满意", "喜欢", "赞"];
    var neg = ["bad", "poor", "hate", "worst", "差", "烂", "失望", "退货", "投诉"];
    var p = 0, n = 0, k;
    for (k = 0; k < pos.length; k++) if (low.indexOf(pos[k]) > -1) p++;
    for (k = 0; k < neg.length; k++) if (low.indexOf(neg[k]) > -1) n++;
    if (n > p) return SAMPLES[4];
    if (p > n) return SAMPLES[1];
    return SAMPLES[2];
  }

  /* ---------- 渲染 ---------- */
  function render(d) {
    var panel = $("resultPanel");
    if (!panel) return;

    /* 情感倾向 */
    var lb = $("sentLabel");
    if (lb) {
      lb.textContent = d.sentiment + "  " + d.label;
      lb.className = "sent-big " + (d.sentiment === "正面" ? "pos" : d.sentiment === "负面" ? "neg" : "neu");
    }
    var sc = $("sentScore");
    if (sc) sc.textContent = (d.score * 100).toFixed(0) + "%";

    var bar = $("sentBar");
    if (bar) {
      bar.style.width = (d.score * 100).toFixed(0) + "%";
      bar.style.background = d.sentiment === "正面" ? "#00B42A"
        : d.sentiment === "负面" ? "#F53F3F" : "#FF9A2E";
    }

    /* 关键词 */
    var kw = $("kwBox");
    if (kw) {
      kw.innerHTML = "";
      for (var i = 0; i < d.keywords.length; i++) {
        var sp = document.createElement("span");
        sp.className = "tag";
        sp.textContent = d.keywords[i];
        kw.appendChild(sp);
      }
    }

    /* 买家顾虑 */
    var cb = $("concernBox");
    if (cb) {
      if (!d.concerns.length) {
        cb.innerHTML = '<li class="concern-empty">' + d.concernNote + "</li>";
      } else {
        var h = "";
        for (var j = 0; j < d.concerns.length; j++) {
          h += "<li>" + d.concerns[j] + "</li>";
        }
        h += '<li class="concern-note">' + d.concernNote + "</li>";
        cb.innerHTML = h;
      }
    }

    /* 建议回复 */
    var rt = $("replyText");
    if (rt) rt.value = d.reply;

    /* 推荐动作 */
    var at = $("actionText");
    if (at) at.textContent = d.action;

    panel.style.display = "block";
  }

  /* ---------- 分析 ---------- */
  var busy = false;
  function analyze() {
    if (busy) return;
    var ta = $("commentInput");
    var btn = $("analyzeBtn");
    if (!ta) return;
    var text = String(ta.value || "").trim();
    if (!text) { tip("请先输入或选择一段买家评价", false); ta.focus(); return; }

    var d = match(text);
    busy = true;
    if (btn) { btn.disabled = true; btn.textContent = "分析中…"; }

    var panel = $("resultPanel");
    if (panel) panel.style.display = "none";

    setTimeout(function () {
      render(d);
      busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "开始分析"; }
      tip("分析完成");
    }, 900);
  }

  /* ---------- 复制回复 ---------- */
  function copyReply() {
    var rt = $("replyText");
    if (!rt || !rt.value) return;
    var done = function () { tip("回复已复制到剪贴板"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(rt.value).then(done, function () { fallback(rt, done); });
    } else {
      fallback(rt, done);
    }
  }
  function fallback(el, cb) {
    el.removeAttribute("readonly");
    el.select();
    try { document.execCommand("copy"); cb(); } catch (e) { tip("复制失败，请手动选中", false); }
  }

  /* ---------- 初始化 ---------- */
  function init() {
    var btn = $("analyzeBtn");
    if (btn) btn.addEventListener("click", analyze);

    var cp = $("copyReply");
    if (cp) cp.addEventListener("click", copyReply);

    /* 字符数统计 */
    var ta = $("commentInput");
    var cc = $("charCount");
    if (ta && cc) {
      var upd = function () { cc.textContent = String(ta.value || "").length; };
      ta.addEventListener("input", upd);
      upd();
    }

    /* 样本快选 */
    var chips = document.querySelectorAll("[data-sample]");
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener("click", function () {
        var idx = parseInt(this.getAttribute("data-sample"), 10);
        var s = SAMPLES[idx];
        if (!s || !ta) return;
        /* 用第一组关键词拼一段像人写的评价 */
        ta.value = s.lang === "en"
          ? (idx === 0 ? "The dress is beautiful and the shipping was incredibly fast! The fabric feels premium. I love it so much."
            : "Item arrived broken and the packaging was terrible. I contacted support three times but no reply. Very disappointed.")
          : (idx === 1 ? "质量很好，颜色和图片一样，物流也快，客服态度不错，会回购。"
            : idx === 2 ? "东西还行，就是颜色比图片深了一点，尺码偏小，建议买大一号。"
              : "收到货发现有划痕，申请退款一直没处理，太失望了。");
        if (cc) cc.textContent = ta.value.length;
        ta.focus();
      });
    }

    /* 清空 */
    var clr = $("clearInput");
    if (clr) clr.addEventListener("click", function () {
      if (ta) { ta.value = ""; if (cc) cc.textContent = "0"; ta.focus(); }
      var p = $("resultPanel");
      if (p) p.style.display = "none";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
