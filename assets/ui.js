/* سيرفا — واجهة v2: تبويبات معرض النماذج + نوافذ التكبير + زر سلة سطح المكتب */
(function () {
  "use strict";

  /* ---------- نوافذ التكبير: نقل العقدة الحقيقية ثم إعادتها لمكانها ---------- */
  var opener = null, moved = null, placeholder = null;

  function openDialog(btn) {
    var dlg = document.getElementById(btn.getAttribute("data-open-dialog"));
    if (!dlg || typeof dlg.showModal !== "function") return;
    var title = btn.getAttribute("data-dialog-title");
    if (title) {
      var h = dlg.querySelector(".v2-dialog-head h3");
      if (h) h.textContent = title;
    }
    opener = btn; moved = null; placeholder = null;
    var imgSrc = btn.getAttribute("data-dialog-img");
    if (imgSrc) {
      /* معرض النماذج v3: صورة السيرة الكاملة 1240 داخل الحوار القابل للتمرير */
      var img = dlg.querySelector(".gal-dialog-img");
      if (img) {
        img.src = imgSrc;
        img.alt = btn.getAttribute("data-dialog-alt") || "";
      }
      var body = dlg.querySelector(".v2-dialog-body");
      if (body) body.scrollTop = 0;
    } else if (btn.getAttribute("data-move")) {
      var node = document.getElementById(btn.getAttribute("data-move"));
      if (!node) return;
      moved = node;
      placeholder = document.createComment("v2-slot");
      node.parentNode.insertBefore(placeholder, node);
      dlg.querySelector("[data-dialog-slot]").appendChild(node);
    }
    dlg.showModal();
    /* بعد الإظهار: قبلها أبعاد الحاوية صفر فيُحسب المؤشر خطأً */
    zooms.forEach(function (z) { if (dlg.contains(z.scroll)) z.reset(); });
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

  /* ---------- تكبير حقيقي 200%: معرض النماذج + ملفات باقة التوظيف الأربعة ----------
     كل منطقة تمرير [data-zoom-scroll] نسخة مستقلة: نقرة/زر/Enter + تمرير وسحب */
  var zooms = [];
  function makeZoom(scroll) {
    var scope = scroll.closest(".docs-panel, .gal-dialog-body") || scroll.parentNode;
    var toggle = scope.querySelector("[data-zoom-toggle]");
    var btn = scope.querySelector("[data-zoom-btn]");
    var btnTxt = scope.querySelector("[data-zoom-btn-txt]");
    var hint = scope.querySelector("[data-zoom-hint]");
    var frame = scroll.parentNode;
    var zoomed = false, suppressClickUntil = 0;

    function updateCue() {
      var atEnd = scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 4;
      frame.classList.toggle("at-end", atEnd);
      /* حبة «مرّر لأسفل» تختفي بعد أول تمرير فلا تحجب سطرًا باستمرار */
      frame.classList.toggle("scrolled", scroll.scrollTop > 24);
    }
    function setZoom(on, point) {
      var ratioX = 0.5, ratioY = 0;
      if (point) {
        var r = scroll.getBoundingClientRect();
        ratioX = (point.x - r.left + Math.abs(scroll.scrollLeft)) / Math.max(1, scroll.scrollWidth);
        ratioY = (point.y - r.top + scroll.scrollTop) / Math.max(1, scroll.scrollHeight);
      }
      var wasZoomed = zoomed;
      zoomed = on;
      scroll.classList.toggle("is-zoomed", on);
      [toggle, btn].forEach(function (b) {
        if (b) b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (toggle) {
        var base = toggle.getAttribute("data-zoom-label") || toggle.getAttribute("aria-label") || "";
        if (!toggle.getAttribute("data-zoom-label")) toggle.setAttribute("data-zoom-label", base);
        toggle.setAttribute("aria-label", on
          ? base.replace(/^تكبير/, "إعادة").replace(/إلى 200 بالمئة لقراءتها$/, "إلى ملاءمة العرض")
          : base);
      }
      if (btnTxt) btnTxt.textContent = on ? "ملاءمة العرض" : "تكبير 200%";
      if (hint) hint.textContent = on
        ? "مكبّرة 200% — مرّر للقراءة، وانقر الصورة للعودة"
        : "انقر الصورة للتكبير ومرّر للقراءة";
      if (on) {
        /* التكبير نحو نقطة النقر (أو المنتصف أفقيًا عند الزر/لوحة المفاتيح) */
        var maxX = scroll.scrollWidth - scroll.clientWidth;
        var rtl = getComputedStyle(scroll).direction === "rtl";
        if (!point) {
          /* زر/لوحة مفاتيح: ابدأ من جهة القراءة (يمين العربية، يسار الإنجليزية) */
          scroll.scrollLeft = 0;
        } else {
          /* ratioX مقاسة من يسار المحتوى؛ في RTL أصل التمرير من اليمين وscrollLeft سالب */
          var frac = rtl ? 1 - ratioX : ratioX;
          var targetX = frac * scroll.scrollWidth - scroll.clientWidth / 2;
          targetX = Math.max(0, Math.min(maxX, targetX));
          scroll.scrollLeft = rtl ? -targetX : targetX;
        }
        if (point) {
          var maxY = scroll.scrollHeight - scroll.clientHeight;
          scroll.scrollTop = Math.max(0, Math.min(maxY,
            ratioY * scroll.scrollHeight - scroll.clientHeight / 2));
        }
      } else {
        scroll.scrollLeft = 0;
        /* إلغاء التكبير: حافظ على موضع القراءة تقريبًا بدل القفز لموضع مضاعف */
        if (wasZoomed) scroll.scrollTop = scroll.scrollTop / 2;
      }
      updateCue();
    }
    function reset() { setZoom(false); scroll.scrollTop = 0; updateCue(); }
    if (toggle) {
      toggle.addEventListener("click", function (e) {
        if (Date.now() < suppressClickUntil) { suppressClickUntil = 0; return; }
        /* نقرة لوحة المفاتيح إحداثياتها صفر: كبّر نحو المنتصف */
        var point = (e.clientX || e.clientY) ? { x: e.clientX, y: e.clientY } : null;
        setZoom(!zoomed, point);
      });
      /* لوحة المفاتيح صراحة: Enter/مسافة على الصورة تبدّل التكبير (ونكبح نقرة التفعيل الأصلية) */
      toggle.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          suppressClickUntil = Date.now() + 400;
          setZoom(!zoomed, null);
        }
      });
    }
    if (btn) btn.addEventListener("click", function () { setZoom(!zoomed, null); });
    var img = scope.querySelector("[data-zoom-img]");
    if (img) img.addEventListener("load", updateCue);
    scroll.addEventListener("scroll", updateCue, { passive: true });
    /* سحب بالفأرة للتحريك أثناء التكبير (اللمس يمرّر طبيعيًا) */
    var drag = null;
    scroll.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || !zoomed) return;
      drag = { x: e.clientX, y: e.clientY, sl: scroll.scrollLeft, st: scroll.scrollTop, moved: false };
    });
    scroll.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        scroll.classList.add("is-dragging");
        try { scroll.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (drag.moved) {
        scroll.scrollLeft = drag.sl - dx;
        scroll.scrollTop = drag.st - dy;
      }
    });
    ["pointerup", "pointercancel"].forEach(function (ev) {
      scroll.addEventListener(ev, function () {
        if (drag && drag.moved) suppressClickUntil = Date.now() + 400;
        drag = null;
        scroll.classList.remove("is-dragging");
      });
    });
    var z = { scroll: scroll, reset: reset, updateCue: updateCue,
              isZoomed: function () { return zoomed; } };
    zooms.push(z);
    return z;
  }
  document.querySelectorAll("[data-zoom-scroll]").forEach(makeZoom);
  document.querySelectorAll(".v2-dialog").forEach(function (dlg) {
    dlg.addEventListener("close", function () {
      zooms.forEach(function (z) { if (dlg.contains(z.scroll)) z.reset(); });
    });
  });

  /* ---------- التبويبات: معرض النماذج + ملفات باقة التوظيف ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var expand = document.getElementById("gal-expand");
    var caption = list.querySelector("[data-sample]") ? document.getElementById("gal-caption") : null;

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
        var dImg = tab.getAttribute("data-dialog-img");
        if (dImg) expand.setAttribute("data-dialog-img", dImg);
        var dAlt = tab.getAttribute("data-dialog-alt");
        if (dAlt) expand.setAttribute("data-dialog-alt", dAlt);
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
      /* لوحة ملف باقة: أعد ضبط تكبيرها ومؤشر تمريرها عند إظهارها */
      var shown = document.getElementById(tab.getAttribute("aria-controls"));
      if (shown) zooms.forEach(function (z) {
        if (shown.contains(z.scroll)) z.reset();
      });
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
