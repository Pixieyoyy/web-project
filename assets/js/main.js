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

    const htmlString = data
      .map(
        (product) => `
          <article class="product-card">
            <img src="${product.image}" alt="${product.title}">
            <h3>${product.title}</h3>
            <p class="product-desc">${product.description}</p>
            <p class="product-price"><strong>$${product.price}</strong></p>
            <button type="button" class="btn btn-buy" data-id="${product.id}">Купити</button>
          </article>
        `
      )
      .join("");

    container.innerHTML = htmlString;
  } catch (error) {
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error" style="color: #ef4444; text-align: center; padding: 2rem;">Помилка: ${error.message}</p>`;
  }
}

const container = document.querySelector(".products-grid");
if (container) {
  container.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-buy")) {
      const productId = Number(event.target.dataset.id);
      const selectedProduct = globalStoreProducts.find((p) => p.id === productId);

      if (selectedProduct) {
        addToCart(selectedProduct);
      }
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

function updateUI() {
  const cartCounter = document.querySelector(".cart-counter");
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

  renderCartItems();
}

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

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

  if (cartTotalSum) {
    cartTotalSum.textContent = calculateTotal().toFixed(2);
  }
}

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

function openCartModal() {
  if (!cartOverlay) return;
  cartOverlay.classList.remove("hidden");
  renderCartItems();
}

function closeCartModal() {
  if (!cartOverlay) return;
  cartOverlay.classList.add("hidden");
}

if (cartButton) {
  cartButton.addEventListener("click", openCartModal);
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

initShop();