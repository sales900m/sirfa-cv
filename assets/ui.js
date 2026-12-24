/* سيرفا — واجهة v2: تبويبات معرض النماذج + نوافذ التكبير + زر سلة سطح المكتب */
(function () {
  "use strict";

  /* ---------- نوافذ التكبير: نقل العقدة الحقيقية ثم إعادتها لمكانها ---------- */
  var opener = null, moved = null, placeholder = null;

  function openDialog(btn) {
    var dlg = document.getElementById(btn.getAttribute("data-open-dialog"));
    var node = document.getElementById(btn.getAttribute("data-move"));
    if (!dlg || !node || typeof dlg.showModal !== "function") return;
    var title = btn.getAttribute("data-dialog-title");
    if (title) {
      var h = dlg.querySelector(".v2-dialog-head h3");
      if (h) h.textContent = title;
    }
    opener = btn; moved = node;
    placeholder = document.createComment("v2-slot");
    node.parentNode.insertBefore(placeholder, node);
    dlg.querySelector("[data-dialog-slot]").appendChild(node);
    dlg.showModal();
    var close = dlg.querySelector("[data-close-dialog]");
    if (close) close.focus();
  }

  function restore() {
    if (moved && placeholder && placeholder.parentNode) {
      placeholder.parentNode.insertBefore(moved, placeholder);
      placeholder.remove();
    }
    moved = null; placeholder = null;
    if (opener) { opener.focus(); opener = null; }
  }

  document.querySelectorAll("[data-open-dialog]").forEach(function (btn) {
    btn.addEventListener("click", function () { openDialog(btn); });
  });
  document.querySelectorAll(".v2-dialog").forEach(function (dlg) {
    var close = dlg.querySelector("[data-close-dialog]");
    if (close) close.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("close", restore);
    dlg.addEventListener("click", function (e) {
      var r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
  });

  /* ---------- تبويبات معرض النماذج ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var expand = document.getElementById("gal-expand");
    var caption = document.getElementById("gal-caption");

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      var id = tab.getAttribute("data-sample");
      if (expand && id) {
        expand.setAttribute("data-move", "cv-" + id);
        var title = tab.getAttribute("data-dialog-title");
        if (title) expand.setAttribute("data-dialog-title", title);
      }
      if (caption) {
        var cap = tab.getAttribute("data-caption") || "";
        var label = tab.querySelector("b");
        caption.innerHTML = "";
        var strong = document.createElement("b");
        strong.textContent = "نموذج " + (label ? label.textContent : "") + ": ";
        caption.appendChild(strong);
        caption.appendChild(document.createTextNode(cap));
      }
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, i) {
      tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
      tab.addEventListener("click", function () { select(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowLeft") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowRight") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* ---------- زر سلة سطح المكتب العائم: يفتح نفس درج السلة ---------- */
  var fab = document.getElementById("openCartFab");
  var openBtn = document.getElementById("openCart");
  if (fab && openBtn) {
    fab.addEventListener("click", function () { openBtn.click(); });
    var count = document.getElementById("cartCount");
    var fabCount = document.getElementById("cartCountFab");
    if (count && fabCount && window.MutationObserver) {
      var sync = function () {
        fabCount.textContent = count.textContent;
        fabCount.hidden = count.hidden;
        fab.hidden = count.hidden; /* يظهر بعد أول إضافة فقط */
      };
      new MutationObserver(sync).observe(count, { childList: true, attributes: true, attributeFilter: ["hidden"] });
      sync();
    }
  }

  /* ---------- مؤشرات الصفوف المنزلقة: نقاط تتابع موضع التمرير ---------- */
  function bindDots(scroller, hint) {
    if (!scroller || !hint) return;
    var dots = hint.querySelectorAll(".snap-dots i");
    if (!dots.length) return;
    var update = function () {
      var max = scroller.scrollWidth - scroller.clientWidth;
      var ratio = max > 0 ? Math.abs(scroller.scrollLeft) / max : 0;
      var idx = Math.min(dots.length - 1, Math.round(ratio * (dots.length - 1)));
      dots.forEach(function (d, i) { d.classList.toggle("on", i === idx); });
    };
    scroller.addEventListener("scroll", update, { passive: true });
    update();
  }
  document.querySelectorAll(".snap-hint").forEach(function (hint) {
    bindDots(hint.previousElementSibling, hint);
  });
  var mxScroll = document.querySelector(".mx-scroll");
  bindDots(mxScroll, document.querySelector(".mx-scroll-hint"));
})();
