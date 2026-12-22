let globalStoreProducts = [];
let cart = [];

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
  } catch (error) {
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error" style="color: #ef4444; text-align: center; padding: 2rem;">Помилка: ${error.message}</p>`;
  }
}

const productsContainer = document.querySelector(".products-grid");

if (productsContainer) {
  productsContainer.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-buy")) {
      const productId = Number(event.target.dataset.id);
      const selectedProduct = globalStoreProducts.find((p) => p.id === productId);

      if (selectedProduct) {
        addToCart(selectedProduct);
      }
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

function addToCart(product) {
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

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
            </div>
            <div style="font-weight: 600;">$${(item.price * item.quantity).toFixed(2)}</div>
          </div>
        `
      )
      .join("");

    cartItemsContainer.innerHTML = html;
  }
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

const checkoutOrderForm = document.getElementById("checkoutOrderForm");

if (checkoutOrderForm) {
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

  cart = [];
  updateUI();
  checkoutOrderForm.reset();
  closeCartModal();
}

const favoritesZone = document.getElementById("favoritesZone");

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

    const productId = event.dataTransfer.getData("text/plain");
    const product = globalStoreProducts.find((p) => p.id === Number(productId));

    if (product) {
      favoritesZone.innerHTML += `<div class="fav-item">${product.title} — $${product.price}</div>`;
    }
  });
}

initShop();