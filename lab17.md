# Звіт з лабораторної роботи №17

**Тема:** параметри URL, історія браузера та пагінація каталогу.

**Мета:** навчитися працювати з `URLSearchParams` та History API, зберігати стан каталогу в адресному рядку й перевіряти дані, отримані з URL.

## 1. Основні функції

### readStateFromURL()

Читає параметри з адреси й перевіряє кожен. Сортування звіряється зі списком дозволених значень, сторінка має бути додатним цілим числом, запит обрізається до 50 символів. Якщо значення некоректне, залишається значення за замовчуванням. Категорія перевіряється окремо, коли завантажаться товари.

```js
function readStateFromURL() {
  const params = new URLSearchParams(window.location.search);
  const state = { ...CATALOG_DEFAULTS };

  state.q = (params.get("q") || "").trim().slice(0, MAX_QUERY_LENGTH);
  state.category = params.get("category") || CATALOG_DEFAULTS.category;

  const sort = params.get("sort");
  if (ALLOWED_SORTS.includes(sort)) state.sort = sort;

  const page = parseInt(params.get("page"), 10);
  if (Number.isInteger(page) && page > 0) state.page = page;

  const perPage = Number(params.get("perPage"));
  if (ALLOWED_PER_PAGE.includes(perPage)) state.perPage = perPage;

  state.minPrice = parsePrice(params.get("minPrice"));
  state.maxPrice = parsePrice(params.get("maxPrice"));

  return state;
}
```

### syncURL()

Записує стан в адресу без перезавантаження. Якщо адреса не змінилася, нічого не робить, тому в історії немає дублікатів. Для пошуку використовується `replaceState()`, для інших дій `pushState()`.

```js
function syncURL(mode) {
  const newURL = buildCatalogURL();
  const currentURL = window.location.pathname + window.location.search + window.location.hash;

  // Однакові записи в історії не потрібні
  if (newURL === currentURL) return;

  if (mode === "replace") {
    history.replaceState({ ...catalogState }, "", newURL);
  } else {
    history.pushState({ ...catalogState }, "", newURL);
  }
}
```

### paginateProducts()

Рахує кількість сторінок, обмежує номер сторінки допустимими межами й вирізає потрібні товари через `slice()`.

```js
function paginateProducts(products, page, perPage) {
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * perPage;
  const items = products.slice(startIndex, startIndex + perPage);

  return { items, totalItems, totalPages, currentPage, startIndex, endIndex: startIndex + items.length };
}
```

### Обробник popstate

Спрацьовує на кнопки «Назад» і «Вперед»: перечитує стан з адреси, оновлює елементи керування та каталог. Історію при цьому не доповнює.

```js
window.addEventListener("popstate", () => {
  catalogState = readStateFromURL();

  if (globalStoreProducts.length > 0) {
    catalogState.category = validateCategory(catalogState.category);
  }

  applyStateToControls();
  updateCatalog();
});
```

## 2. Скриншоти та перевірка

### Адреса з параметрами фільтрів

![Фільтри в адресі](screenshots/1-filters.png)

### Друга сторінка каталогу

![Друга сторінка](screenshots/2-page.png)

### Результати інших перевірок

| Адреса або дія | Результат |
|---|---|
| `?page=999&sort=hack` | відкривається остання сторінка, адреса виправляється на `?page=4` |
| `?page=-1` | відкривається перша сторінка, параметр зникає з адреси |
| `?q=<img src=x onerror=alert(1)>` | запит виводиться звичайним текстом, скрипт не виконується |
| `history.state` після зміни фільтра | об'єкт із полями `q`, `category`, `sort`, `page`, `minPrice`, `maxPrice`, `perPage` |

## 3. Додаткові завдання

- **Діапазон цін.** Параметри `minPrice` і `maxPrice`, перевірка через `Number()` та `Number.isFinite()`.
- **Кількість товарів на сторінці.** Параметр `perPage`: 4, 6, 8 або 12.
- **Рейтинг.** Показується на картці, є сортування за рейтингом.
- **Клавіатура.** Стрілки ← і → гортають сторінки, якщо фокус не в полі вводу.

Приклад адреси: `index.html?sort=rating_desc&minPrice=10&maxPrice=200&perPage=4`

## 4. Відповіді на контрольні запитання

1. **Чому фільтри зберігають в URL, а не в `localStorage`?** Фільтри описують те, що зараз на екрані: таким посиланням можна поділитися, а кнопка «Назад» поверне попередній вигляд. У `localStorage` зберігають особисті дані, які не повинні потрапляти в посилання: кошик, тему, улюблене.
2. **Методи `URLSearchParams`.** `get()` повертає перше значення або `null`, `set()` записує або замінює, `append()` додає ще одне значення з тим самим ключем, `delete()` видаляє. Це краще за склеювання рядків, бо спецсимволи (`&`, пробіли, кирилиця) кодуються автоматично.
3. **Чому `location.search` перезавантажує сторінку, а `pushState()` ні?** Зміна `location.search` для браузера означає перехід на нову адресу, тому він завантажує документ заново. `pushState()` лише змінює адресу й додає запис в історію.
4. **Коли `pushState`, а коли `replaceState`?** `pushState` для окремих дій, до яких хочеться повернутися: сторінка, категорія, сортування. `replaceState` для живого пошуку та виправлення адреси, щоб не засмічувати історію.
5. **Коли спрацьовує `popstate`?** Під час переходу по історії кнопками «Назад» і «Вперед» або через `history.back()`. Сам `pushState()` цю подію не викликає. Викликати `pushState()` в обробнику не можна: з'явиться новий запис, а історія «Вперед» зітреться.
6. **Чому пагінація йде останньою?** Інакше фільтр і сортування працювали б тільки з товарами однієї сторінки. Початковий індекс: `(page - 1) * perPage`, кінцевий: початковий плюс `perPage`.
7. **Чому `sortProducts()` копіює масив?** `sort()` змінює сам масив. Без копії втратився б початковий порядок, і варіант «За замовчуванням» перестав би працювати.
8. **Чим небезпечні неперевірені параметри?** Користувач може вписати в адресу що завгодно: неіснуючу сторінку або HTML-код для XSS. Захист: список дозволених значень, перевірка чисел і вивід тексту через `textContent`.
9. **Чому сторінка скидається на першу?** Після зміни фільтра товарів може стати менше, і поточної сторінки вже не буде. До того ж користувач очікує побачити результати з початку.
10. **Як працює debounce?** Кожне натискання скидає таймер, тому функція виконується лише через 300 мс після останнього символу. Так каталог не перемальовується на кожну літеру.
