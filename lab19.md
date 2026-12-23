# Звіт з лабораторної роботи №19

**Тема:** підключення готових UI-бібліотек через CDN.

**Мета:** навчитися підключати й налаштовувати сторонні бібліотеки без збирача, зберігаючи роботу сайту, якщо CDN недоступний.

| Бібліотека | Для чого |
|---|---|
| Swiper 11.2.10 | промо-слайдер |
| Lucide 0.460.0 | іконки на кнопках |
| AOS 2.3.4 | анімація появи секцій і карток |
| Toastify 1.12.0 | сповіщення замість `alert()` |

## 1. Підключення CDN

Стилі бібліотек стоять перед `style.css`, щоб їх можна було перевизначити:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css" integrity="sha384-gAPqlBuTCdtVcYt9ocMOYWrnBZ4XSL6q+4eXqwNycOr4iFczhNKtnYhF3NEXJM51" crossorigin="anonymous">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/aos@2.3.4/dist/aos.css" integrity="sha384-/rJKQnzOkEo+daG0jMjU1IwwY9unxt1NBw3Ef2fmOJ3PW/TfAg2KXVoWwMZQZtw9" crossorigin="anonymous">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.css" integrity="sha384-TO4IUm4upNqQuSHA3xAk5ixibmqyKUAvTD3UIJdx9KctftYoctvBVGeH6nzXTOO2" crossorigin="anonymous">
<link rel="stylesheet" href="assets/css/style.css">
```

Скрипти бібліотек стоять перед власними. Атрибут `defer` зберігає цей порядок:

```html
<script src="https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js" integrity="sha384-2UI1PfnXFjVMQ7/ZDEF70CR943oH3v6uZrFQGGqJYlvhh4g6z6uVktxYbOlAczav" crossorigin="anonymous" defer></script>
<script src="https://cdn.jsdelivr.net/npm/aos@2.3.4/dist/aos.js" integrity="sha384-n1AULnKdMJlK1oQCLNDL9qZsDgXtH6jRYFCpBtWFc+a9Yve0KSoMn575rk755NJZ" crossorigin="anonymous" defer></script>
<script src="https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.js" integrity="sha384-VwoO4KYHycI5E2Vzjf4m+IY3C8JKnLhRzzVeR7n4Qdx+Qkq0YUC3aiJ6vY0XVlVT" crossorigin="anonymous" defer></script>
<script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js" integrity="sha384-ieG+IKD0d/ZPXyCBTMVAbqsQdns8QGJR/e26WMw7M4fkaI/rHcS/YIoi+ah9WGge" crossorigin="anonymous" defer></script>
<script src="./assets/js/orderService.js" defer></script>
<script src="./assets/js/uiPlugins.js" defer></script>
<script src="./assets/js/main.js" defer></script>
```

## 2. Основні функції

### refreshIcons()

Замінює теги з `data-lucide` на SVG-іконки. Викликається після кожного перемальовування карток, улюбленого та кнопки теми.

```js
function refreshIcons() {
  if (typeof window.lucide?.createIcons === "function") {
    window.lucide.createIcons();
  }
}
```

### initPromoSlider()

Створює слайдер з автопрокруткою, стрілками та пагінацією. Показує 1, 2 або 3 слайди залежно від ширини вікна. Без Swiper слайди гортаються звичайною прокруткою.

```js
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
```

### showToast()

Показує сповіщення одного з трьох типів. Кольори задані CSS-змінними, окремо для світлої й темної теми. Без Toastify повідомлення виводиться в консоль.

```js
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
```

## 3. Результати перевірки

| Перевірка | Результат |
|---|---|
| Ширина вікна 500, 800 і 1280 px | слайдер показує 1, 2 і 3 слайди |
| Фільтрація каталогу | нові картки отримують іконки та з'являються з анімацією |
| Перемикання теми | змінюються іконка, слайдер і сповіщення |
| Оформлення замовлення | замість `alert()` з'являється сповіщення, DTO коректний |
| Заблоковано `unpkg.com` | іконок немає, текст кнопок на місці, усе працює |
| Заблоковано всі CDN | каталог, кошик, тема й пагінація працюють, неперехоплених помилок немає |

## 4. Додаткові завдання

- **SRI.** Усі CDN-теги мають `integrity` та `crossorigin="anonymous"`.
- **Кнопки у слайдері.** «Додати в кошик» знаходить товар за `data-product-id`:

```js
promoSlider.addEventListener("click", (event) => {
  const button = event.target.closest(".btn-promo");
  if (button) addToCart(button.dataset.productId);
});
```

- **`prefers-reduced-motion`.** Якщо в системі вимкнено анімації, AOS не запускається, а слайдер не гортається сам.
- **Копіювання DTO.** Кнопка показує сповіщення «DTO скопійовано в буфер обміну».

## 5. Відповіді на контрольні запитання

1. **Що таке CDN?** Мережа серверів у різних країнах, яка віддає файли з найближчого до користувача. Переваги: швидке завантаження, не треба зберігати бібліотеки в проєкті. Ризики: сервіс може бути недоступний або заблокований, а підмінений файл виконається на нашому сайті.
2. **Навіщо фіксувати версію?** `@latest` може будь-коли завантажити нову версію з несумісними змінами, і сайт зламається без жодних правок у коді. З точною версією результат завжди однаковий.
3. **Для чого `integrity` і `crossorigin`?** Браузер рахує хеш завантаженого файлу та порівнює з `integrity`. Якщо файл змінили, він не виконається. `crossorigin="anonymous"` вмикає запит через CORS без cookies, інакше браузер не зможе перевірити файл з іншого домену.
4. **Чому такий порядок підключення?** За однакової специфічності діє правило, яке стоїть нижче, тому власний CSS іде після бібліотек. Власні скрипти використовують `Swiper`, `AOS` та інші, тому бібліотеки мають завантажитися раніше.
5. **Чому після `innerHTML` потрібна повторна ініціалізація?** `innerHTML` створює нові елементи, про які бібліотеки не знають. `createIcons()` замінює лише ті теги, що є в DOM на момент виклику, а AOS має знайти нові картки й перерахувати їхні позиції.
6. **Навіщо перевіряти `typeof window.Swiper`?** Якщо CDN не відповів, звернення до `Swiper` дало б `ReferenceError` і зупинило скрипт. Завдяки перевірці зникає лише слайдер, а каталог і кошик працюють.
7. **Коли CDN, а коли npm?** CDN зручний для невеликих проєктів, прототипів і навчання. Для великих краще npm і збирач: він залишає лише потрібний код, фіксує залежності та не залежить від чужого сервера.
