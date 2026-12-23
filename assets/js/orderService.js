"use strict";

// ===== Експеримент: поверхневе та глибоке копіювання =====

function runCopyExperiment() {
  const createOrder = () => ({
    id: 1,
    createdAt: new Date(),
    comment: undefined,
    customer: { name: "Олександр", address: { city: "Київ" } },
  });

  console.log("--- 1. Поверхнева копія (spread) ---");
  const spreadOriginal = createOrder();
  const spreadCopy = { ...spreadOriginal };
  spreadCopy.customer.address.city = "Львів";
  console.log("Місто в оригіналі:", spreadOriginal.customer.address.city);
  console.log("Спільний вкладений об'єкт:", spreadOriginal.customer === spreadCopy.customer);

  console.log("--- 2. Копія через JSON ---");
  const jsonOriginal = createOrder();
  const jsonCopy = JSON.parse(JSON.stringify(jsonOriginal));
  jsonCopy.customer.address.city = "Львів";
  console.log("Місто в оригіналі:", jsonOriginal.customer.address.city);
  console.log("Тип createdAt:", typeof jsonCopy.createdAt);
  console.log("Поле comment збереглося:", Object.hasOwn(jsonCopy, "comment"));

  console.log("--- 3. Глибока копія (structuredClone) ---");
  const cloneOriginal = createOrder();
  const deepCopy = structuredClone(cloneOriginal);
  deepCopy.customer.address.city = "Львів";
  console.log("Місто в оригіналі:", cloneOriginal.customer.address.city);
  console.log("createdAt є датою:", deepCopy.createdAt instanceof Date);
  console.log("Поле comment збереглося:", Object.hasOwn(deepCopy, "comment"));
}

// ===== Допоміжні функції =====

function toSnakeCase(str) {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function toCamelCase(str) {
  return str.replace(/_([a-z0-9])/g, (match, letter) => letter.toUpperCase());
}

// Рекурсивно перейменовує ключі. Дати та примітиви повертає без змін
function convertKeys(data, convertKey) {
  if (Array.isArray(data)) {
    return data.map((item) => convertKeys(item, convertKey));
  }

  if (data === null || typeof data !== "object" || data instanceof Date) {
    return data;
  }

  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [convertKey(key), convertKeys(value, convertKey)])
  );
}

function convertKeysToSnakeCase(data) {
  return convertKeys(data, toSnakeCase);
}

function convertKeysToCamelCase(data) {
  return convertKeys(data, toCamelCase);
}

// Object.freeze() захищає лише верхній рівень, тому проходимо по всіх вкладених об'єктах
function deepFreeze(targetObject) {
  Object.freeze(targetObject);

  Object.values(targetObject).forEach((value) => {
    if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  });

  return targetObject;
}

function removeNullFields(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== null));
}

// Повертає лише ті поля, які змінилися, додалися або зникли (зниклі мають значення undefined)
function diffObjects(prevObj, nextObj) {
  const changes = Object.fromEntries(
    Object.entries(nextObj).filter(
      ([key, value]) => !Object.hasOwn(prevObj, key) || !Object.is(prevObj[key], value)
    )
  );

  Object.keys(prevObj).forEach((key) => {
    if (!Object.hasOwn(nextObj, key)) changes[key] = undefined;
  });

  return changes;
}

// ===== Сервіс обробки замовлень =====

class OrderProcessingService {
  constructor({
    apiEndpoint = "https://api.techshop.ua/v1/orders",
    allowedPaymentMethods = ["card_online", "cash_on_delivery", "apple_pay"],
    currency = "UAH",
  } = {}) {
    this.apiEndpoint = apiEndpoint;
    this.allowedPaymentMethods = Object.freeze([...allowedPaymentMethods]);
    this.currency = currency;
  }

  buildOrderDTO(rawFormData, rawCartItems) {
    // Працюємо з копією, щоб випадково не змінити справжній кошик
    const cartItems = structuredClone(rawCartItems);

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      throw new Error("Неможливо оформити порожнє замовлення!");
    }

    const {
      client_name: rawName = "",
      client_phone: rawPhone = "",
      client_email: rawEmail = "",
      delivery_city: rawCity = "",
      delivery_branch: rawBranch = "",
      payment_type: rawPayment = "card_online",
      order_comment: rawComment = "",
      promo_code: rawPromo = "",
    } = rawFormData ?? {};

    const customer = {
      fullName: rawName.trim().replace(/\s+/g, " "),
      phone: rawPhone.replace(/[^\d+]/g, ""),
      email: rawEmail.trim().toLowerCase(),
    };

    if (!customer.fullName || customer.phone.length < 10) {
      throw new Error("Перевірте коректність імені та номера телефону!");
    }

    const branchId = parseInt(rawBranch, 10);

    const order = {
      customer,
      delivery: removeNullFields({
        city: rawCity.trim(),
        branchId: branchId > 0 ? branchId : null,
      }),
      paymentMethod: this.allowedPaymentMethods.includes(rawPayment) ? rawPayment : "card_online",
      comment: rawComment.trim() || null,
      promoCode: rawPromo.trim().toUpperCase() || null,
      items: cartItems.map((item) => this.normalizeItem(item)),
      currency: this.currency,
      clientTimestamp: new Date().toISOString(),
    };

    return deepFreeze(convertKeysToSnakeCase(removeNullFields(order)));
  }

  normalizeItem({ id, quantity: rawQuantity = 1, price: rawPrice }) {
    const quantity = parseInt(rawQuantity, 10);
    const price = parseFloat(rawPrice);

    if (Number.isNaN(quantity) || quantity <= 0) {
      throw new Error(`Некоректна кількість товару з ID ${id}`);
    }

    if (Number.isNaN(price) || price < 0) {
      throw new Error(`Некоректна ціна товару з ID ${id}`);
    }

    return { productId: id, quantity, clientUnitCost: Number(price.toFixed(2)) };
  }

  prepareRequestPayload(orderDTO) {
    return {
      url: this.apiEndpoint,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(orderDTO),
    };
  }

  parseServerResponse(rawJsonResponse) {
    const response = convertKeysToCamelCase(rawJsonResponse) ?? {};
    const status = response.status ?? 500;

    if (response.success !== true || Object.hasOwn(response, "error")) {
      return {
        success: false,
        status,
        message: response.error?.message ?? "Помилка обробки замовлення сервером",
      };
    }

    const orderId = response.data?.orderId ?? "UNKNOWN";

    return {
      success: true,
      status,
      orderId,
      message: `Дякуємо! Ваше замовлення #${orderId} успішно сформовано.`,
    };
  }
}
