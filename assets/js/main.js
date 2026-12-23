"use strict";

const THEME_STORAGE_KEY = "techshop_theme";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const DRAFT_ORDER_KEY = "techshop_order_draft";

let globalStoreProducts = [];
let cart = loadCartFromStorage();
let favoriteProductIds = loadFavoritesFromStorage();

// ===== Тема =====

const themeToggleBtn = document.getElementById("themeToggleBtn");

function applyTheme(themeName) {
  const isDark = themeName === "dark";
  document.body.classList.toggle("dark-theme", isDark);

  if (!themeToggleBtn) return;
  // Емодзі всередині тегу видно лише тоді, коли Lucide не завантажився
  themeToggleBtn.querySelector(".theme-icon").innerHTML = isDark
    ? '<i data-lucide="sun" class="ui-icon">☀️</i>'
    : '<i data-lucide="moon" class="ui-icon">🌙</i>';
  themeToggleBtn.querySelector(".theme-text").textContent = isDark ? "Світла тема" : "Темна тема";
  refreshIcons();
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

  if (savedTheme) {
    applyTheme(savedTheme);
    return;
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const newTheme = document.body.classList.contains("dark-theme") ? "light" : "dark";
    applyTheme(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  });
}

initTheme();

// ===== Збереження кошика (localStorage) =====

function loadCartFromStorage() {
  const savedCart = localStorage.getItem(CART_STORAGE_KEY);
  if (!savedCart) return [];

  try {
    const parsedCart = JSON.parse(savedCart);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    console.error("Помилка парсингу кошика з localStorage:", error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart.map(sanitizeProductForCart)));
  } catch (error) {
    console.error("Помилка збереження кошика у Web Storage:", error);
  }
}

// ===== Збереження улюблених товарів (localStorage) =====

function loadFavoritesFromStorage() {
  const savedFavorites = localStorage.getItem(FAVORITES_STORAGE_KEY);
  if (!savedFavorites) return [];

  try {
    const parsedFavorites = JSON.parse(savedFavorites);
    return Array.isArray(parsedFavorites) ? parsedFavorites : [];
  } catch (error) {
    console.error("Помилка парсингу улюблених товарів:", error);
    localStorage.removeItem(FAVORITES_STORAGE_KEY);
    return [];
  }
}

function saveFavoritesToStorage() {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
  } catch (error) {
    console.error("Помилка збереження улюблених товарів:", error);
  }
}

// ===== Каталог товарів =====

async function fetchProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products");

    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    const realProducts = await response.json();
    return realProducts;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    throw error;
  }
}

function renderProducts(productsToDisplay) {
  const container = document.querySelector(".products-grid");
  if (!container) return;

  container.innerHTML = productsToDisplay
    .map(
      (product) => `
        <article class="product-card" draggable="true" data-id="${product.id}" data-aos="fade-up">
          <img src="${product.image}" alt="${product.title}">
          <h3>${product.title}</h3>
          <p class="product-desc">${product.description}</p>
          <p class="product-rating">⭐ ${product.rating?.rate ?? "—"} (${product.rating?.count ?? 0})</p>
          <p class="product-price"><strong>$${product.price}</strong></p>
          <button type="button" class="btn btn-buy" data-id="${product.id}"><i data-lucide="shopping-cart" class="ui-icon"></i>Купити</button>
        </article>
      `
    )
    .join("");

  refreshIcons();
  refreshScrollAnimations();
}

// ===== Стан каталогу =====

const CATALOG_DEFAULTS = Object.freeze({
  q: "",
  category: "all",
  sort: "default",
  page: 1,
  minPrice: null,
  maxPrice: null,
  perPage: 6,
});

const ALLOWED_SORTS = ["default", "price_asc", "price_desc", "title_asc", "rating_desc"];
const ALLOWED_PER_PAGE = [4, 6, 8, 12];
const MAX_QUERY_LENGTH = 50;

let catalogState = { ...CATALOG_DEFAULTS };

const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const minPriceInput = document.getElementById("minPriceInput");
const maxPriceInput = document.getElementById("maxPriceInput");
const perPageSelect = document.getElementById("perPageSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const shareLinkBtn = document.getElementById("shareLinkBtn");
const catalogInfo = document.getElementById("catalogInfo");
const pagination = document.getElementById("pagination");

// ===== Читання стану з URL =====

function parsePrice(value) {
  // Порожній рядок перевіряємо окремо, бо Number("") дорівнює 0
  if (value === null || value.trim() === "") return null;

  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

// Параметрам з URL довіряти не можна: усе некоректне замінюємо значенням за замовчуванням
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

function getAvailableCategories() {
  return [...new Set(globalStoreProducts.map((product) => product.category))];
}

function validateCategory(category) {
  return getAvailableCategories().includes(category) ? category : CATALOG_DEFAULTS.category;
}

// ===== Запис стану в URL =====

function buildCatalogURL() {
  const params = new URLSearchParams();

  // Значення за замовчуванням не пишемо, щоб адреса була короткою
  Object.keys(CATALOG_DEFAULTS).forEach((key) => {
    if (catalogState[key] !== CATALOG_DEFAULTS[key]) {
      params.set(key, catalogState[key]);
    }
  });

  const query = params.toString();
  return window.location.pathname + (query ? `?${query}` : "") + window.location.hash;
}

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

// ===== Конвеєр: фільтрація → сортування → пагінація =====

function filterProducts(products, { q, category, minPrice, maxPrice }) {
  const query = q.toLowerCase();

  return products.filter(
    (product) =>
      product.title.toLowerCase().includes(query) &&
      (category === "all" || product.category === category) &&
      (minPrice === null || product.price >= minPrice) &&
      (maxPrice === null || product.price <= maxPrice)
  );
}

function sortProducts(products, sort) {
  // sort() змінює масив, тому сортуємо копію
  const sorted = [...products];

  switch (sort) {
    case "price_asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price_desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "title_asc":
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    case "rating_desc":
      return sorted.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
    default:
      return sorted;
  }
}

function paginateProducts(products, page, perPage) {
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * perPage;
  const items = products.slice(startIndex, startIndex + perPage);

  return { items, totalItems, totalPages, currentPage, startIndex, endIndex: startIndex + items.length };
}

// ===== Відображення каталогу =====

// historyMode: "push", "replace" або нічого, якщо історію змінювати не треба
function updateCatalog(historyMode) {
  if (globalStoreProducts.length === 0) return;

  const filtered = filterProducts(globalStoreProducts, catalogState);
  const sorted = sortProducts(filtered, catalogState.sort);
  const pageData = paginateProducts(sorted, catalogState.page, catalogState.perPage);

  if (pageData.currentPage !== catalogState.page) {
    // Сторінки з URL не існує: виправляємо номер і адресу
    catalogState.page = pageData.currentPage;
    syncURL(historyMode || "replace");
  } else if (historyMode) {
    syncURL(historyMode);
  }

  renderProducts(pageData.items);
  renderCatalogInfo(pageData);
  renderPagination(pageData);
}

function renderCatalogInfo({ totalItems, startIndex, endIndex }) {
  if (!catalogInfo) return;

  // Тільки textContent: запит з URL не повинен стати HTML-кодом (захист від XSS)
  if (totalItems > 0) {
    catalogInfo.textContent = `Показано ${startIndex + 1}–${endIndex} з ${totalItems} товарів`;
  } else if (catalogState.q) {
    catalogInfo.textContent = `За запитом «${catalogState.q}» нічого не знайдено`;
  } else if (catalogState.minPrice !== null || catalogState.maxPrice !== null) {
    catalogInfo.textContent = "У цьому діапазоні цін товарів немає";
  } else {
    catalogInfo.textContent = "У цій категорії поки немає товарів";
  }
}

function createPageButton(text, page, { disabled = false, active = false, label } = {}) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "page-btn";
  button.textContent = text;
  button.dataset.page = page;
  button.disabled = disabled;

  if (label) button.setAttribute("aria-label", label);
  if (active) {
    button.classList.add("is-active");
    button.setAttribute("aria-current", "page");
  }

  return button;
}

function renderPagination({ currentPage, totalPages }) {
  if (!pagination) return;

  pagination.innerHTML = "";
  if (totalPages <= 1) return;

  pagination.append(
    createPageButton("‹", currentPage - 1, {
      disabled: currentPage === 1,
      label: "Попередня сторінка",
    })
  );

  for (let page = 1; page <= totalPages; page += 1) {
    pagination.append(createPageButton(page, page, { active: page === currentPage }));
  }

  pagination.append(
    createPageButton("›", currentPage + 1, {
      disabled: currentPage === totalPages,
      label: "Наступна сторінка",
    })
  );
}

function applyStateToControls() {
  if (searchInput) searchInput.value = catalogState.q;
  if (categorySelect) categorySelect.value = catalogState.category;
  if (sortSelect) sortSelect.value = catalogState.sort;
  if (minPriceInput) minPriceInput.value = catalogState.minPrice ?? "";
  if (maxPriceInput) maxPriceInput.value = catalogState.maxPrice ?? "";
  if (perPageSelect) perPageSelect.value = catalogState.perPage;
}

function populateCategorySelect() {
  if (!categorySelect) return;

  getAvailableCategories().forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    categorySelect.append(option);
  });
}

// ===== Події каталогу =====

function debounce(callback, delay) {
  let timerId;

  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}

// Після зміни фільтра повертаємось на першу сторінку
function changeFilters(changes, historyMode) {
  catalogState = { ...catalogState, ...changes, page: 1 };
  updateCatalog(historyMode);
}

function goToPage(page) {
  catalogState.page = page;
  updateCatalog("push");
}

if (searchInput) {
  const handleSearch = debounce(() => {
    const q = searchInput.value.trim().slice(0, MAX_QUERY_LENGTH);
    if (q !== catalogState.q) changeFilters({ q }, "replace");
  }, 300);

  searchInput.addEventListener("input", handleSearch);
}

if (categorySelect) {
  categorySelect.addEventListener("change", () => {
    changeFilters({ category: categorySelect.value }, "push");
  });
}

if (sortSelect) {
  sortSelect.addEventListener("change", () => {
    changeFilters({ sort: sortSelect.value }, "push");
  });
}

if (perPageSelect) {
  perPageSelect.addEventListener("change", () => {
    changeFilters({ perPage: Number(perPageSelect.value) }, "push");
  });
}

if (minPriceInput && maxPriceInput) {
  minPriceInput.addEventListener("change", () => {
    changeFilters({ minPrice: parsePrice(minPriceInput.value) }, "push");
  });

  maxPriceInput.addEventListener("change", () => {
    changeFilters({ maxPrice: parsePrice(maxPriceInput.value) }, "push");
  });
}

if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener("click", () => {
    catalogState = { ...CATALOG_DEFAULTS };
    applyStateToControls();
    updateCatalog("push");
  });
}

if (pagination) {
  pagination.addEventListener("click", (event) => {
    const button = event.target.closest(".page-btn");
    if (!button || button.disabled) return;

    const page = Number(button.dataset.page);
    if (page !== catalogState.page) goToPage(page);
  });
}

// Стрілки ← → гортають сторінки, якщо фокус не в полі вводу
document.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.closest?.("input, select, textarea")) return;
  if (cartOverlay && !cartOverlay.classList.contains("hidden")) return;

  const arrowLabel = event.key === "ArrowLeft" ? "Попередня сторінка" : "Наступна сторінка";
  const button = pagination?.querySelector(`[aria-label="${arrowLabel}"]`);
  if (button && !button.disabled) goToPage(Number(button.dataset.page));
});

async function copyToClipboard(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage, "info");
  } catch (error) {
    console.error("Не вдалося скопіювати:", error);
    window.prompt("Скопіюйте вручну:", text);
  }
}

if (shareLinkBtn) {
  shareLinkBtn.addEventListener("click", () => {
    copyToClipboard(window.location.href, "Посилання скопійовано");
  });
}

// Кнопки браузера «Назад» і «Вперед». Викликати pushState тут не можна
window.addEventListener("popstate", () => {
  catalogState = readStateFromURL();

  if (globalStoreProducts.length > 0) {
    catalogState.category = validateCategory(catalogState.category);
  }

  applyStateToControls();
  updateCatalog();
});

async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  if (!container || !loader) return;

  loader.classList.remove("hidden");
  container.innerHTML = "";

  try {
    const data = await fetchProducts();
    globalStoreProducts = data;

    loader.classList.add("hidden");

    populateCategorySelect();
    catalogState.category = validateCategory(catalogState.category);
    if (categorySelect) categorySelect.value = catalogState.category;

    updateCatalog("replace");
    renderFavoritesZone();
  } catch (error) {
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error" style="color: #ef4444; text-align: center; padding: 2rem;">Помилка: ${error.message}</p>`;
  }
}

const productsContainer = document.querySelector(".products-grid");

if (productsContainer) {
  productsContainer.addEventListener("click", (event) => {
    // closest(), бо клік може потрапити на іконку всередині кнопки
    const button = event.target.closest(".btn-buy");
    if (button) addToCart(button.dataset.id);
  });

  productsContainer.addEventListener("dragstart", (event) => {
    if (event.target.classList.contains("product-card")) {
      event.dataTransfer.setData("text/plain", event.target.dataset.id);
      event.target.classList.add("dragging");
    }
  });

  productsContainer.addEventListener("dragend", (event) => {
    if (event.target.classList.contains("product-card")) {
      event.target.classList.remove("dragging");
    }
  });
}

const promoSlider = document.getElementById("promoSwiper");

if (promoSlider) {
  promoSlider.addEventListener("click", (event) => {
    const button = event.target.closest(".btn-promo");
    if (button) addToCart(button.dataset.productId);
  });
}

// ===== Кошик =====

// Прибираємо поля, які кошику не потрібні. Оригінальний товар не змінюється
function toCartItemSnapshot(product) {
  const { description, rating, ...cartFields } = product;
  return { ...cartFields, quantity: 1 };
}

// У localStorage записуємо лише те, що потрібно для відображення кошика
function sanitizeProductForCart(product) {
  const { description, rating, category, ...cartProduct } = product;
  return cartProduct;
}

// Повертає новий масив, старий кошик і його товари залишаються без змін
function updateCartQuantityImmutable(currentCart, productId, delta) {
  return currentCart
    .map((item) => (item.id === productId ? { ...item, quantity: item.quantity + delta } : item))
    .filter((item) => item.quantity > 0);
}

function addToCart(productId) {
  const id = Number(productId);
  const product = globalStoreProducts.find((p) => p.id === id);

  if (!product) {
    showToast("Товар зараз недоступний. Спробуйте трохи пізніше.", "error");
    return;
  }

  const isInCart = cart.some((item) => item.id === id);
  cart = isInCart
    ? updateCartQuantityImmutable(cart, id, 1)
    : [...cart, toCartItemSnapshot(product)];

  saveCartToStorage();
  updateUI();
  showToast(`Додано в кошик: ${product.title}`, "success");
}

function changeCartQuantity(productId, delta) {
  cart = updateCartQuantityImmutable(cart, Number(productId), delta);

  saveCartToStorage();
  updateUI();
}

function clearCart() {
  cart = [];
  localStorage.removeItem(CART_STORAGE_KEY);
  updateUI();
}

function calculateTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartSummary() {
  const cartCountBadge = document.getElementById("cartCountBadge");
  const cartTotalPrice = document.getElementById("cartTotalPrice");
  const cartTotalSum = document.getElementById("cartTotalSum");

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = calculateTotal();

  if (cartCountBadge) cartCountBadge.textContent = totalItems;
  if (cartTotalPrice) cartTotalPrice.textContent = subtotal.toFixed(2);
  if (cartTotalSum) cartTotalSum.textContent = subtotal.toFixed(2);

  return subtotal;
}

function updateUI() {
  updateCartSummary();
  renderCartItems();
}

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");

  if (!cartItemsContainer) return;

  if (clearCartBtn) {
    clearCartBtn.classList.toggle("hidden", cart.length === 0);
  }

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Кошик порожній.</p>";
  } else {
    const html = cart
      .map(
        (item) => `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.title}" style="width: 60px; height: 40px; object-fit: cover; border-radius: 4px;">
            <div style="flex: 1; margin-left: 12px;">
              <strong>${item.title}</strong><br>
              <span>$${item.price} × ${item.quantity}</span>
              <div class="cart-item-controls">
                <button type="button" class="btn-qty" data-id="${item.id}" data-delta="-1" aria-label="Зменшити кількість">−</button>
                <span>${item.quantity}</span>
                <button type="button" class="btn-qty" data-id="${item.id}" data-delta="1" aria-label="Збільшити кількість">+</button>
              </div>
            </div>
            <div style="font-weight: 600;">$${(item.price * item.quantity).toFixed(2)}</div>
          </div>
        `
      )
      .join("");

    cartItemsContainer.innerHTML = html;
  }
}

const cartItemsList = document.getElementById("cartItemsContainer");
const clearCartBtn = document.getElementById("clearCartBtn");

if (cartItemsList) {
  cartItemsList.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-qty")) {
      changeCartQuantity(event.target.dataset.id, Number(event.target.dataset.delta));
    }
  });
}

if (clearCartBtn) {
  clearCartBtn.addEventListener("click", () => {
    clearCart();
    showToast("Кошик очищено", "info");
  });
}

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

function openCartModal() {
  if (!cartOverlay) return;
  cartOverlay.classList.remove("hidden");
  updateUI();
}

function closeCartModal() {
  if (!cartOverlay) return;
  cartOverlay.classList.add("hidden");
}

if (cartButton) {
  cartButton.addEventListener("click", (event) => {
    // Без цього браузер перейде на checkout.html і кошик у пам'яті очиститься
    event.preventDefault();
    openCartModal();
  });
}

if (closeBtn) {
  closeBtn.addEventListener("click", closeCartModal);
}

if (cartOverlay) {
  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
      closeCartModal();
    }
  });
}

// ===== Форма замовлення =====

const checkoutOrderForm = document.getElementById("checkoutOrderForm");
const draftFieldIds = [
  "clientName",
  "clientPhone",
  "clientEmail",
  "deliveryCity",
  "deliveryBranch",
  "paymentType",
  "orderComment",
  "orderPromo",
];

const orderService = new OrderProcessingService();
const dtoPreviewOutput = document.getElementById("dtoPreviewOutput");
const copyDtoBtn = document.getElementById("copyDtoBtn");

// Останній сформований DTO, щоб його можна було перевірити в консолі
let lastOrderDTO = null;

// Чернетка містить персональні дані, тому зберігаємо її лише в sessionStorage
function saveOrderFormDraft() {
  if (!checkoutOrderForm) return;

  const draft = {};
  draftFieldIds.forEach((id) => {
    draft[id] = document.getElementById(id)?.value || "";
  });

  try {
    sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draft));
  } catch (error) {
    console.error("Помилка збереження чернетки замовлення:", error);
  }
}

function restoreOrderFormDraft() {
  const savedDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!savedDraft || !checkoutOrderForm) return;

  try {
    const draft = JSON.parse(savedDraft);
    draftFieldIds.forEach((id) => {
      const field = document.getElementById(id);
      if (field && draft[id]) field.value = draft[id];
    });
  } catch (error) {
    console.error("Помилка відновлення чернетки замовлення:", error);
    sessionStorage.removeItem(DRAFT_ORDER_KEY);
  }
}

if (checkoutOrderForm) {
  checkoutOrderForm.addEventListener("input", saveOrderFormDraft);

  checkoutOrderForm.addEventListener("submit", handleOrderSubmit);
}

if (copyDtoBtn) {
  copyDtoBtn.addEventListener("click", () => {
    copyToClipboard(dtoPreviewOutput.textContent, "DTO скопійовано в буфер обміну");
  });
}

function setFieldError(inputId, errorId, message) {
  document.getElementById(errorId).textContent = message;
  document.getElementById(inputId).classList.toggle("input-error", message !== "");
}

function validateCheckoutForm({ client_name, client_phone, client_email, delivery_city }) {
  const name = client_name.trim().replace(/\s+/g, " ");
  const phone = client_phone.replace(/[\s()\-]/g, "");
  const email = client_email.trim();
  const phoneRegex = /^\+?380\d{9}$/;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  let isValid = true;

  setFieldError("clientName", "nameError", "");
  setFieldError("clientPhone", "phoneError", "");
  setFieldError("clientEmail", "emailError", "");
  setFieldError("deliveryCity", "cityError", "");

  if (name.split(" ").length < 2 || name.length < 5) {
    setFieldError("clientName", "nameError", "Введіть повне ім'я та прізвище (щонайменше 2 слова).");
    isValid = false;
  }

  if (!phoneRegex.test(phone)) {
    setFieldError("clientPhone", "phoneError", "Введіть коректний номер у форматі +380XXXXXXXXX.");
    isValid = false;
  }

  if (!emailRegex.test(email)) {
    setFieldError("clientEmail", "emailError", "Введіть дійсну поштову адресу (наприклад, user@mail.com).");
    isValid = false;
  }

  if (!delivery_city.trim()) {
    setFieldError("deliveryCity", "cityError", "Вкажіть місто доставки.");
    isValid = false;
  }

  return isValid;
}

// Знижка 10% за промокодом SALE10, округлена до копійок
function calculateFinalAmount(promoCode) {
  const subtotal = calculateTotal();
  const discount = promoCode === "SALE10" ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
  return Math.max(0, subtotal - discount);
}

function showDtoPreview(orderDTO) {
  if (!dtoPreviewOutput) return;

  dtoPreviewOutput.textContent = JSON.stringify(orderDTO, null, 2);
  dtoPreviewOutput.closest("details").open = true;
  if (copyDtoBtn) copyDtoBtn.disabled = false;
}

// Справжнього сервера немає, тому відповідь імітуємо
function createMockServerResponse() {
  return {
    success: true,
    status: 201,
    data: { order_id: `ORD-${Date.now()}`, created_at: new Date().toISOString() },
  };
}

function handleOrderSubmit(event) {
  event.preventDefault();

  const rawFormData = Object.fromEntries(new FormData(checkoutOrderForm));
  if (!validateCheckoutForm(rawFormData)) return;

  try {
    const orderDTO = orderService.buildOrderDTO(rawFormData, cart);
    const payload = orderService.prepareRequestPayload(orderDTO);

    lastOrderDTO = orderDTO;
    console.log("DTO замовлення:", orderDTO);
    console.log("Запит до сервера:", payload);
    showDtoPreview(orderDTO);

    const result = orderService.parseServerResponse(createMockServerResponse());
    if (!result.success) throw new Error(result.message);

    const finalAmount = calculateFinalAmount(orderDTO.promo_code).toFixed(2);
    showToast(`${result.message}\nДо сплати: ${finalAmount} грн`, "success");

    // Вікно не закриваємо, щоб можна було переглянути DTO
    clearCart();
    checkoutOrderForm.reset();
    sessionStorage.removeItem(DRAFT_ORDER_KEY);
  } catch (error) {
    console.error("Помилка оформлення замовлення:", error);
    showToast(error.message, "error");
  }
}

// ===== Улюблені товари =====

const favoritesZone = document.getElementById("favoritesZone");

function renderFavoritesZone() {
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = `<p class="empty-fav"><i data-lucide="heart" class="ui-icon"></i>Перетягніть сюди товари в Улюблене</p>`;
    refreshIcons();
    return;
  }

  // Назви беремо з каталогу, тому чекаємо, поки він завантажиться
  if (globalStoreProducts.length === 0) return;

  const favoriteProducts = globalStoreProducts.filter((p) => favoriteProductIds.includes(p.id));

  const chips = favoriteProducts
    .map((product) => {
      const shortTitle =
        product.title.length > 18 ? `${product.title.slice(0, 18)}...` : product.title;

      return `
        <div class="fav-chip" title="${product.title}">
          <span>${shortTitle}</span>
          <button type="button" class="btn-remove-fav" data-id="${product.id}" aria-label="Видалити з улюбленого"><i data-lucide="x" class="ui-icon">×</i></button>
        </div>
      `;
    })
    .join("");

  favoritesZone.innerHTML = `
    <h4><i data-lucide="heart" class="ui-icon"></i>Обрані товари (${favoriteProducts.length}):</h4>
    <div class="fav-chips">${chips}</div>
  `;
  refreshIcons();
}

if (favoritesZone) {
  favoritesZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    favoritesZone.classList.add("drag-over");
  });

  favoritesZone.addEventListener("dragleave", () => {
    favoritesZone.classList.remove("drag-over");
  });

  favoritesZone.addEventListener("drop", (event) => {
    event.preventDefault();
    favoritesZone.classList.remove("drag-over");

    const productId = Number(event.dataTransfer.getData("text/plain"));
    const product = globalStoreProducts.find((p) => p.id === productId);

    if (product && !favoriteProductIds.includes(productId)) {
      favoriteProductIds.push(productId);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });

  favoritesZone.addEventListener("click", (event) => {
    const button = event.target.closest(".btn-remove-fav");

    if (button) {
      const productId = Number(button.dataset.id);
      favoriteProductIds = favoriteProductIds.filter((id) => id !== productId);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });
}

// ===== Синхронізація вкладок =====

// Подія спрацьовує лише в інших вкладках, не в тій, що змінила сховище.
// event.key === null означає, що сховище очистили через localStorage.clear()
window.addEventListener("storage", (event) => {
  if (event.key === CART_STORAGE_KEY || event.key === null) {
    cart = loadCartFromStorage();
    updateUI();
  }

  if (event.key === THEME_STORAGE_KEY || event.key === null) {
    applyTheme(event.newValue || "light");
  }

  if (event.key === FAVORITES_STORAGE_KEY || event.key === null) {
    favoriteProductIds = loadFavoritesFromStorage();
    renderFavoritesZone();
  }
});

// ===== Запуск =====

document.addEventListener("DOMContentLoaded", () => {
  refreshIcons();
  initPromoSlider();
  initScrollAnimations();

  updateUI();
  restoreOrderFormDraft();

  catalogState = readStateFromURL();
  applyStateToControls();
  initShop();
});
