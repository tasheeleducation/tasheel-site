/* تسهيل للخدمات التعليمية | Tasheel — السكربت الرئيسي
   يتولى: تبديل اللغة (عربي/إنجليزي) مع حفظ الاختيار،
   ونموذج التواصل الذي يفتح واتساب برسالة جاهزة. */

(function () {
  "use strict";

  var STORAGE_KEY = "tasheel-lang";

  function applyLang(lang) {
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    document.title = document.documentElement.getAttribute(
      lang === "ar" ? "data-title-ar" : "data-title-en"
    ) || document.title;
    document.querySelectorAll(".lang-switch").forEach(function (btn) {
      btn.textContent = lang === "ar" ? "English" : "عربي";
      btn.setAttribute("aria-label", lang === "ar" ? "Switch to English" : "التبديل إلى العربية");
    });
    // عناصر select لا تقبل لغتين داخلها، فنبدّل نصوص خياراتها من سمات البيانات
    document.querySelectorAll("option[data-ar]").forEach(function (opt) {
      opt.textContent = opt.getAttribute("data-" + lang);
    });
    document.querySelectorAll("input[data-placeholder-ar], textarea[data-placeholder-ar]").forEach(function (el) {
      el.setAttribute("placeholder", el.getAttribute("data-placeholder-" + lang));
    });
  }

  function currentLang() {
    return document.documentElement.getAttribute("lang") === "en" ? "en" : "ar";
  }

  function toggleLang() {
    var next = currentLang() === "ar" ? "en" : "ar";
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    applyLang(next);
  }

  // اللغة الافتراضية: العربية. أولوية: معامل ?lang= ثم اختيار الزائر المحفوظ.
  var saved = "ar";
  try {
    var qp = new URLSearchParams(location.search).get("lang");
    if (qp === "en" || qp === "ar") {
      saved = qp;
      try { localStorage.setItem(STORAGE_KEY, qp); } catch (e) {}
    } else {
      saved = localStorage.getItem(STORAGE_KEY) || "ar";
    }
  } catch (e) {}
  applyLang(saved === "en" ? "en" : "ar");

  document.querySelectorAll(".lang-switch").forEach(function (btn) {
    btn.addEventListener("click", toggleLang);
  });

  // أيقونات SVG خفيفة تُحقن في عناصر data-icon (تظهر حتى بدون خطوط إيموجي)
  var ICONS = {
    research: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    statistics: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    proofreading: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    presentations: '<rect x="2" y="3" width="20" height="13" rx="2"/><line x1="12" y1="16" x2="12" y2="19"/><line x1="8" y1="21" x2="16" y2="21"/>',
    consultations: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    courses: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12.5V17c0 1.66 2.69 3 6 3s6-1.34 6-3v-4.5"/><path d="M22 10v6"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M15.5 3.13a4 4 0 0 1 0 7.75"/>'
  };
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    var name = el.getAttribute("data-icon");
    if (ICONS[name]) {
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
    }
  });

  // نموذج التواصل: يبني رسالة واتساب جاهزة ويفتحها.
  var form = document.querySelector("form.wa-form");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var lang = currentLang();
      var name = form.querySelector("[name=name]").value.trim();
      var select = form.querySelector("[name=service]");
      var service = select.options[select.selectedIndex].textContent.trim();
      var message = form.querySelector("[name=message]").value.trim();
      var text;
      if (lang === "ar") {
        text = "مرحباً، أنا " + name + ".\nأرغب بالاستفسار عن: " + service + "\n\n" + message;
      } else {
        text = "Hello, I'm " + name + ".\nI'd like to ask about: " + service + "\n\n" + message;
      }
      var url = "https://wa.me/966581814451?text=" + encodeURIComponent(text);
      window.open(url, "_blank", "noopener");
    });
  }
})();
