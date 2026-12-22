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
  themeToggleBtn.querySelector(".theme-icon").textContent = isDark ? "☀️" : "🌙";
  themeToggleBtn.querySelector(".theme-text").textContent = isDark ? "Світла тема" : "Темна тема";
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
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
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
    const response = await fetch("https://fakestoreapi.com/products?limit=8");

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

  if (productsToDisplay.length === 0) {
    container.innerHTML = `<p class="empty-message">Товарів не знайдено</p>`;
    return;
  }

  container.innerHTML = productsToDisplay
    .map(
      (product) => `
        <article class="product-card" draggable="true" data-id="${product.id}">
          <img src="${product.image}" alt="${product.title}">
          <h3>${product.title}</h3>
          <p class="product-desc">${product.description}</p>
          <p class="product-price"><strong>$${product.price}</strong></p>
          <button type="button" class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");
}

const searchInput = document.getElementById("searchInput");
const searchResultCount = document.getElementById("searchResultCount");

function applySearch() {
  // Поки товари не завантажені, фільтрувати нічого
  if (globalStoreProducts.length === 0) return;

  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const matchedProducts = globalStoreProducts.filter((product) =>
    product.title.toLowerCase().includes(query)
  );

  if (searchResultCount) {
    searchResultCount.textContent = query
      ? `Знайдено товарів: ${matchedProducts.length}`
      : "";
  }

  renderProducts(matchedProducts);
}

if (searchInput) {
  searchInput.addEventListener("input", applySearch);
}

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

    applySearch();
    renderFavoritesZone();
  } catch (error) {
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error" style="color: #ef4444; text-align: center; padding: 2rem;">Помилка: ${error.message}</p>`;
  }
}

const productsContainer = document.querySelector(".products-grid");

if (productsContainer) {
  productsContainer.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-buy")) {
      addToCart(event.target.dataset.id);
    }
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

// ===== Кошик =====

function addToCart(productId) {
  const id = Number(productId);
  const product = globalStoreProducts.find((p) => p.id === id);
  if (!product) return;

  const existingItem = cart.find((item) => item.id === id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
  }

  saveCartToStorage();
  updateUI();
}

function changeCartQuantity(productId, delta) {
  const id = Number(productId);
  const item = cart.find((cartItem) => cartItem.id === id);
  if (!item) return;

  item.quantity += delta;

  if (item.quantity <= 0) {
    cart = cart.filter((cartItem) => cartItem.id !== id);
  }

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
  clearCartBtn.addEventListener("click", clearCart);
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
    // Без цього браузер перейде на checkout.html замість відкриття кошика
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
const draftFieldIds = ["clientName", "clientPhone", "clientEmail", "orderPromo"];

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

  checkoutOrderForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(checkoutOrderForm);

    const name = formData.get("clientName").trim().replace(/\s+/g, " ");
    const phone = formData.get("clientPhone").replace(/[\s()\-]/g, "");
    const email = formData.get("clientEmail").trim().toLowerCase();
    const promo = formData.get("orderPromo").trim().toUpperCase();

    if (!validateCheckoutForm(name, phone, email)) return;

    completeCheckoutProcess(name, phone, email, promo);
  });
}

function setFieldError(inputId, errorId, message) {
  document.getElementById(errorId).textContent = message;
  document.getElementById(inputId).classList.toggle("input-error", message !== "");
}

function validateCheckoutForm(name, phone, email) {
  const phoneRegex = /^\+?380\d{9}$/;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  let isValid = true;

  setFieldError("clientName", "nameError", "");
  setFieldError("clientPhone", "phoneError", "");
  setFieldError("clientEmail", "emailError", "");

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

  return isValid;
}

function completeCheckoutProcess(name, phone, email, promo) {
  if (cart.length === 0) {
    alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
    return;
  }

  const subtotal = calculateTotal();
  // Знижка 10%, округлена до копійок
  const discountAmount = promo === "SALE10" ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
  const finalAmount = Math.max(0, subtotal - discountAmount).toFixed(2);

  const orderPayload = {
    customer: { name, phone, email },
    items: cart.map((item) => ({
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      price: item.price,
      lineCost: (item.price * item.quantity).toFixed(2),
    })),
    promoCode: promo || null,
    discountAmount,
    totalToPay: finalAmount,
    createdAt: new Date().toISOString(),
  };

  console.log("Нове замовлення:", orderPayload);
  alert(`Дякуємо, ${name}! Замовлення на суму ${finalAmount} грн успішно прийнято.`);

  clearCart();
  checkoutOrderForm.reset();
  sessionStorage.removeItem(DRAFT_ORDER_KEY);
  closeCartModal();
}

// ===== Улюблені товари =====

const favoritesZone = document.getElementById("favoritesZone");

function renderFavoritesZone() {
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = `<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>`;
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
          <button type="button" class="btn-remove-fav" data-id="${product.id}" aria-label="Видалити з улюбленого">×</button>
        </div>
      `;
    })
    .join("");

  favoritesZone.innerHTML = `
    <h4>Обрані товари (${favoriteProducts.length}):</h4>
    <div class="fav-chips">${chips}</div>
  `;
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
    if (event.target.classList.contains("btn-remove-fav")) {
      const productId = Number(event.target.dataset.id);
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
  updateUI();
  restoreOrderFormDraft();
  initShop();
});