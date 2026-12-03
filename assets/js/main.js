const products = [
  {
    id: 1,
    title: "Смартфон X-Pro",
    desc: "Потужний процесор та неймовірна камера.",
    price: 25000,
    category: "smartphones",
    image: "https://placehold.co/300x200",
  },
  {
    id: 2,
    title: "Навушники SoundWave",
    desc: "Кристально чистий звук та шумопоглинання.",
    price: 5000,
    category: "headphones",
    image: "https://placehold.co/300x200",
  },
  {
    id: 3,
    title: "SmartWatch Series 5",
    desc: "Ваш надійний помічник для здоров'я.",
    price: 12000,
    category: "smartwatches",
    image: "https://placehold.co/300x200",
  },
  {
    id: 4,
    title: "Ноутбук ProBook Air 15",
    desc: "Легкий корпус та автономність до 14 годин.",
    price: 42000,
    category: "laptops",
    image: "https://placehold.co/300x200",
  },
  {
    id: 5,
    title: "Ноутбук Gaming Legion 16",
    desc: "Висока продуктивність та екран 165 Гц.",
    price: 64000,
    category: "laptops",
    image: "https://placehold.co/300x200",
  },
  {
    id: 6,
    title: "Смартфон PixelNote 11",
    desc: "Яскравий дисплей та швидка зарядка.",
    price: 21500,
    category: "smartphones",
    image: "https://placehold.co/300x200",
  },
];

let cart = [];

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fetchProducts() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve(products);
    }, 1500);
  });
}

async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  if (!container || !loader) return;

  loader.classList.remove("hidden");
  container.innerHTML = "";

  try {
    const data = await fetchProducts();

    loader.classList.add("hidden");

    const htmlString = data
      .map(
        (product) => `
          <article class="product-card">
            <img src="${product.image}" alt="${product.title}">
            <h3>${product.title}</h3>
            <p class="product-desc">${product.desc}</p>
            <p class="product-price"><strong>${product.price} грн</strong></p>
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
      const selectedProduct = products.find((p) => p.id === productId);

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
              <span>${item.price} грн × ${item.quantity}</span>
            </div>
            <div style="font-weight: 600;">${item.price * item.quantity} грн</div>
          </div>
        `
      )
      .join("");

    cartItemsContainer.innerHTML = html;
  }

  if (cartTotalSum) {
    cartTotalSum.textContent = calculateTotal();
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