# Звіт з лабораторної роботи №18

**Тема:** деструктуризація, поверхневе та глибоке копіювання, підготовка DTO замовлення.

**Мета:** розібратися, як JavaScript працює з посиланнями на об'єкти, і навчитися готувати чисті незмінні дані для відправлення на сервер.

## 1. Основні функції

### convertKeysToSnakeCase()

Перетворює ключі з camelCase у snake_case на всіх рівнях вкладеності. Спільна функція `convertKeys()` рекурсивно обходить масиви й об'єкти, а дати та примітиви повертає без змін.

```js
function toSnakeCase(str) {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
```

```js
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
```

```js
function convertKeysToSnakeCase(data) {
  return convertKeys(data, toSnakeCase);
}
```

### deepFreeze()

`Object.freeze()` захищає лише верхній рівень, тому функція рекурсивно заморожує всі вкладені об'єкти й масиви.

```js
function deepFreeze(targetObject) {
  Object.freeze(targetObject);

  Object.values(targetObject).forEach((value) => {
    if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  });

  return targetObject;
}
```

### buildOrderDTO()

Копіює кошик через `structuredClone()`, дістає поля форми деструктуризацією, очищує та перевіряє їх. Порожні поля прибираються, ключі переводяться у snake_case, результат заморожується.

```js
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
```

### Обробник submit

Збирає дані форми, перевіряє їх, формує DTO та запит, показує DTO в кошику й обробляє відповідь. Справжнього сервера немає, тому відповідь імітується.

```js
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
    alert(`${result.message}\nДо сплати: ${finalAmount} грн`);

    // Вікно не закриваємо, щоб можна було переглянути DTO
    clearCart();
    checkoutOrderForm.reset();
    sessionStorage.removeItem(DRAFT_ORDER_KEY);
  } catch (error) {
    console.error("Помилка оформлення замовлення:", error);
    alert(error.message);
  }
}
```

## 2. Результати перевірки

### Результат runCopyExperiment()

```text
--- 1. Поверхнева копія (spread) ---
Місто в оригіналі: Львів
Спільний вкладений об'єкт: true
--- 2. Копія через JSON ---
Місто в оригіналі: Київ
Тип createdAt: string
Поле comment збереглося: false
--- 3. Глибока копія (structuredClone) ---
Місто в оригіналі: Київ
createdAt є датою: true
Поле comment збереглося: true
```

Поверхнева копія змінила місто в оригіналі, бо вкладений об'єкт спільний. Копія через JSON перетворила дату на рядок і втратила поле `comment`. `structuredClone()` зберіг усе й не вплинув на оригінал.

### Попередній перегляд DTO

```json
{
  "customer": {
    "full_name": "Коваленко Олександр",
    "phone": "+380971234567",
    "email": "a@b.ua"
  },
  "delivery": {
    "city": "Київ",
    "branch_id": 12
  },
  "payment_method": "apple_pay",
  "comment": "дзвонити",
  "promo_code": "SALE10",
  "items": [
    { "product_id": 1, "quantity": 2, "client_unit_cost": 10 },
    { "product_id": 2, "quantity": 1, "client_unit_cost": 17.5 }
  ],
  "currency": "UAH",
  "client_timestamp": "2026-12-23T09:58:19.687Z"
}
```

Дані тестові.

### Перевірка Object.isFrozen()

```js
[lastOrderDTO, lastOrderDTO.customer, lastOrderDTO.items[0]].map(Object.isFrozen);
// [true, true, true]

lastOrderDTO.items[0].quantity = 99;
lastOrderDTO.items[0].quantity; // залишилося 2
```

## 3. Додаткові завдання

- **`convertKeysToCamelCase()`** перетворює відповідь сервера назад у camelCase. Використовується в `parseServerResponse()`.
- **`sanitizeProductForCart()`** через Rest прибирає зайві поля товару перед записом у `localStorage`.
- **Кнопка «Копіювати JSON DTO»** копіює DTO через Clipboard API.
- **`diffObjects()`** повертає лише змінені поля:

```js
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
```

Приклад:

```js
diffObjects({ theme: "light", city: "Київ" }, { theme: "dark", city: "Київ" });
// { theme: "dark" }
```

## 4. Відповіді на контрольні запитання

1. **Чим відрізняються стек і купа?** У стеку лежать примітиви та посилання, у купі самі об'єкти. Оператор `===` порівнює посилання, тому два об'єкти з однаковим вмістом не рівні: це різні місця в пам'яті.
2. **Чому властивості `const`-об'єкта можна змінювати?** `const` забороняє лише переприсвоїти змінну, а сам об'єкт залишається змінним. `Object.freeze()` заморожує тільки верхній рівень, `deepFreeze()` заморожує і всі вкладені об'єкти.
3. **Коли достатньо поверхневої копії?** Коли об'єкт плаский або змінюється тільки верхній рівень. Якщо потрібно змінювати вкладені дані, не чіпаючи оригінал, потрібна глибока копія.
4. **Які обмеження має `JSON.parse(JSON.stringify())`?** Дати стають рядками, `undefined` і функції зникають, `Map` і `Set` перетворюються на порожні об'єкти, циклічні посилання викликають помилку. `structuredClone()` усе це, крім функцій, копіює правильно. На функціях він кидає помилку.
5. **Навіщо поєднувати `Object.entries()` і `Object.fromEntries()`?** В об'єктів немає методів `map()` і `filter()`. Тому об'єкт перетворюють на масив пар, обробляють і збирають назад у новий об'єкт.
6. **Як працює Options Object?** Функція приймає один об'єкт із налаштуваннями замість довгого списку аргументів, тому порядок не важливий. Значення `= {}` дозволяє викликати її взагалі без аргументів, інакше деструктуризація `undefined` дала б помилку.
7. **Що таке DTO?** Це об'єкт лише для передавання даних. Поля інтерфейсу серверу не потрібні, типи очищують, щоб не надіслати некоректні дані, а snake_case є поширеним форматом для бекенду.
8. **Навіщо `Object.hasOwn()`, `?.` та `??`?** `Object.hasOwn()` перевіряє власний ключ об'єкта, навіть якщо його значення `null`, і не враховує успадковані. `?.` безпечно читає вкладене поле, якого може не бути, а `??` підставляє запасне значення лише для `null` та `undefined`, не чіпаючи `0` і порожній рядок.
