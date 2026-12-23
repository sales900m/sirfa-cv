/* سيرفا — سلة طلب تُجمَّع وتُرسل واتساب */
(function () {
  "use strict";
  var WA = "201026638047";
  var PRODUCTS = {
    "ats-ar":   { name: "سيرة ذاتية ATS بالعربية", price: 39 },
    "ats-en":   { name: "سيرة ذاتية ATS بالإنجليزية", price: 49 },
    "both":     { name: "سيرة ذاتية مدمجة باللغتين", price: 59 },
    "linkedin": { name: "بناء حساب لينكدإن احترافي", price: 44 },
    "hiring":   { name: "باقة التوظيف", price: 69 },
    "gold":     { name: "الباقة الذهبية", price: 99 }
  };
  var KEY = "sirfa-cart-v1";
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(function (id) { if (!PRODUCTS[id] || !(cart[id] > 0)) delete cart[id]; });

  var drawer = document.getElementById("drawer"),
      overlay = document.getElementById("overlay"),
      itemsEl = document.getElementById("cartItems"),
      fieldsEl = document.getElementById("cartFields"),
      footEl = document.getElementById("cartFoot"),
      totalEl = document.getElementById("cartTotal"),
      countEl = document.getElementById("cartCount"),
      countMobile = document.getElementById("cartCountMobile"),
      toast = document.getElementById("toast"), toastMsg = document.getElementById("toastMsg"), lastFocus = null,
      toastTimer = null;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function count() { return Object.keys(cart).reduce(function (s, id) { return s + cart[id]; }, 0); }
  function total() { return Object.keys(cart).reduce(function (s, id) { return s + cart[id] * PRODUCTS[id].price; }, 0); }

  function showToast(msg) {
    toastMsg.textContent = msg; toast.removeAttribute("inert");
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); toast.setAttribute("inert", ""); }, 4200);
  }

  function render() {
    var ids = Object.keys(cart), n = count();
    countEl.textContent = n; countEl.hidden = n === 0;
    countMobile.textContent = n ? "(" + n + ")" : "";
    if (!ids.length) {
      itemsEl.innerHTML = '<div class="cart-empty"><p><b>سلتك فارغة</b></p><p>أضف خدمة من الباقات أو جدول المقارنة، ثم أتمم طلبك في رسالة واتساب واحدة.</p></div>';
      fieldsEl.hidden = true; footEl.hidden = true;
      return;
    }
    itemsEl.innerHTML = ids.map(function (id) {
      var p = PRODUCTS[id], q = cart[id];
      return '<div class="cart-item" data-id="' + id + '">' +
        '<div><b>' + p.name + '</b><div class="unit">' + p.price + ' ريال للخدمة</div></div>' +
        '<div class="line-total">' + (p.price * q) + ' ريال</div>' +
        '<div class="qty" role="group" aria-label="الكمية">' +
          '<button data-dec="' + id + '" aria-label="إنقاص الكمية">−</button><span>' + q + '</span>' +
          '<button data-inc="' + id + '" aria-label="زيادة الكمية">+</button></div>' +
        '<button class="remove" data-remove="' + id + '">حذف من السلة</button></div>';
    }).join("");
    fieldsEl.hidden = false; footEl.hidden = false;
    totalEl.textContent = total() + " ريال";
  }

  function add(id) {
    if (!PRODUCTS[id]) return;
    cart[id] = (cart[id] || 0) + 1;
    save(); render();
    showToast("أُضيفت «" + PRODUCTS[id].name + "» إلى السلة");
  }

  function buildMessage() {
    var lines = ["مرحبًا سيرفا، أرغب في طلب الخدمات التالية:", ""];
    Object.keys(cart).forEach(function (id, i) {
      var p = PRODUCTS[id];
      lines.push((i + 1) + ". " + p.name + " × " + cart[id] + " = " + (p.price * cart[id]) + " ريال");
    });
    lines.push("", "المجموع: " + total() + " ريال");
    var name = document.getElementById("custName").value.trim();
    var job = document.getElementById("custJob").value.trim();
    if (name) lines.push("الاسم: " + name);
    if (job) lines.push("الوظيفة المستهدفة: " + job);
    lines.push("", "بانتظار تأكيد التفاصيل وطريقة الدفع. شكرًا لكم.");
    return lines.join("\n");
  }

  function setExpanded(v) {
    ["openCart", "openCartMobile"].forEach(function (id) {
      var b = document.getElementById(id); if (b) b.setAttribute("aria-expanded", v);
    });
  }
  function openCart() {
    lastFocus = document.activeElement;
    drawer.classList.add("open"); overlay.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    drawer.removeAttribute("inert"); setExpanded("true");
    document.body.style.overflow = "hidden";
    document.getElementById("closeCart").focus();
  }
  function closeCart() {
    drawer.classList.remove("open"); overlay.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    drawer.setAttribute("inert", ""); setExpanded("false");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener("click", function (e) {
    var addBtn = e.target.closest("[data-add]");
    if (addBtn) { add(addBtn.getAttribute("data-add")); return; }
    var inc = e.target.closest("[data-inc]");
    if (inc) { var iid = inc.getAttribute("data-inc"); cart[iid]++; save(); render();
      var nb = itemsEl.querySelector('[data-inc="' + iid + '"]'); if (nb) nb.focus(); return; }
    var dec = e.target.closest("[data-dec]");
    if (dec) {
      var id = dec.getAttribute("data-dec");
      cart[id]--; if (cart[id] <= 0) delete cart[id];
      save(); render();
      var db = itemsEl.querySelector('[data-dec="' + id + '"]') || document.getElementById("closeCart");
      if (db) db.focus(); return;
    }
    var rem = e.target.closest("[data-remove]");
    if (rem) { delete cart[rem.getAttribute("data-remove")]; save(); render(); document.getElementById("closeCart").focus(); }
  });

  document.getElementById("openCart").addEventListener("click", openCart);
  var mb = document.getElementById("openCartMobile");
  if (mb) mb.addEventListener("click", openCart);
  document.getElementById("closeCart").addEventListener("click", closeCart);
  overlay.addEventListener("click", closeCart);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer.classList.contains("open")) { closeCart(); return; }
    if (e.key !== "Tab" || !drawer.classList.contains("open")) return;
    var focusables = drawer.querySelectorAll("button, input, a[href]");
    var list = Array.prototype.filter.call(focusables, function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.getElementById("checkoutBtn").addEventListener("click", function () {
    if (!Object.keys(cart).length) return;
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(buildMessage()), "_blank", "noopener");
  });

  document.getElementById("toastAction").addEventListener("click", function () { toast.classList.remove("show"); toast.setAttribute("inert", ""); openCart(); });
  render();
})();
