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

const container = document.querySelector(".products-grid");

const htmlString = products
  .map((product) => {
    return `
      <article class="product-card">
        <img src="${product.image}" alt="${product.title}">
        <h3>${product.title}</h3>
        <p class="product-desc">${product.desc}</p>
        <p class="product-price"><strong>${product.price} грн</strong></p>
        <button type="button" class="btn btn-buy" data-id="${product.id}">Купити</button>
      </article>
    `;
  })
  .join("");

container.innerHTML = htmlString;