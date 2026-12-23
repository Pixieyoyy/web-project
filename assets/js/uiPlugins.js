"use strict";

// Бібліотеки завантажуються з CDN і можуть бути недоступні.
// Тому кожна функція спершу перевіряє, чи є потрібна бібліотека.

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== Іконки (Lucide) =====

// Викликаємо після кожної зміни DOM: Lucide замінює на SVG лише ті теги, які вже є на сторінці
function refreshIcons() {
  if (typeof window.lucide?.createIcons === "function") {
    window.lucide.createIcons();
  }
}

// ===== Промо-слайдер (Swiper) =====

function initPromoSlider() {
  const slider = document.getElementById("promoSwiper");
  if (!slider) return null;

  if (typeof window.Swiper === "undefined") {
    console.warn("ЛР №19: Swiper не завантажено, слайди можна гортати прокруткою.");
    slider.classList.add("no-swiper");
    return null;
  }

  return new window.Swiper(slider, {
    loop: true,
    spaceBetween: 16,
    slidesPerView: 1,
    autoplay: prefersReducedMotion
      ? false
      : { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true },
    pagination: { el: ".swiper-pagination", clickable: true },
    navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" },
    a11y: {
      prevSlideMessage: "Попередній слайд",
      nextSlideMessage: "Наступний слайд",
      paginationBulletMessage: "Перейти до слайда {{index}}",
    },
    breakpoints: {
      640: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
    },
  });
}

// ===== Анімації появи (AOS) =====

function initScrollAnimations() {
  // Стилі AOS ховають елементи до початку анімації.
  // Якщо анімації не буде, клас no-aos робить їх видимими
  if (typeof window.AOS === "undefined") {
    console.warn("ЛР №19: бібліотеку AOS не завантажено.");
    document.body.classList.add("no-aos");
    return;
  }

  if (prefersReducedMotion) {
    document.body.classList.add("no-aos");
    return;
  }

  window.AOS.init({ duration: 550, easing: "ease-out-cubic", once: true, offset: 40 });
}

// refreshHard() на відміну від refresh() знаходить і щойно додані картки
function refreshScrollAnimations() {
  if (typeof window.AOS === "undefined" || prefersReducedMotion) return;
  window.AOS.refreshHard();
}

// ===== Сповіщення (Toastify) =====

const TOAST_TYPES = ["success", "error", "info"];

function showToast(message, type = "info") {
  if (typeof window.Toastify !== "function") {
    console.log(`[Toast ${type}]:`, message);
    return;
  }

  const toastType = TOAST_TYPES.includes(type) ? type : "info";

  window
    .Toastify({
      text: message,
      duration: 3200,
      gravity: "top",
      position: "right",
      close: true,
      stopOnFocus: true,
      className: `toast-${toastType}`,
    })
    .showToast();
}
