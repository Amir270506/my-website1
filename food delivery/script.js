document.addEventListener("DOMContentLoaded", () => {
  // 1. Поиск ссылки корзины в шапке
  const cartLink =
    Array.from(document.querySelectorAll("header nav a")).find((a) =>
      a.textContent.includes("🛒")
    ) || null;

  let selectedMode = "Delivery";
  let cartItems = [
    { id: "salad", name: "Свежий салат, Il Pasifigio", price: 14, qty: 1 },
  ];

  // 2. Уведомления (toast)
  let toastTimer = null;
  const toastEl = document.createElement("div");
  toastEl.style.cssText = `
    position: fixed;
    right: 20px;
    bottom: 20px;
    max-width: 340px;
    padding: 12px 16px;
    border-radius: 6px;
    background: #3F4255;
    color: #fff;
    font-size: 13px;
    line-height: 1.4;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
    opacity: 0;
    transform: translateY(10px);
    pointer-events: none;
    transition: opacity 0.2s ease, transform 0.2s ease;
    z-index: 2000;
    border-left: 4px solid #FFE145;
  `;
  document.body.appendChild(toastEl);

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.style.opacity = "1";
    toastEl.style.transform = "translateY(0)";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.style.opacity = "0";
      toastEl.style.transform = "translateY(10px)";
    }, 2600);
  }

  // 3. Окно корзины
  const backdrop = document.createElement("div");
  backdrop.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    z-index: 1500;
  `;

  const drawer = document.createElement("aside");
  drawer.setAttribute("aria-label", "Корзина");
  drawer.style.cssText = `
    display: none;
    position: fixed;
    top: 0;
    right: 0;
    width: 360px;
    max-width: 92vw;
    height: 100vh;
    background: #fff;
    color: #3F4255;
    box-shadow: -8px 0 28px rgba(0, 0, 0, 0.14);
    z-index: 1600;
    padding: 24px;
    flex-direction: column;
    justify-content: space-between;
  `;

  drawer.innerHTML = `
    <div style="overflow-y: auto; padding-right: 4px;">
      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f1f1; padding-bottom: 14px; margin-bottom: 16px;">
        <div>
          <strong style="font-family: 'Poppins', sans-serif; font-size: 18px;">Корзина</strong>
          <div class="yk-cart-mode" style="font-size: 12px; color: #777C96; margin-top: 2px;">Режим: Delivery</div>
        </div>
        <button type="button" class="yk-cart-close" aria-label="Закрыть корзину" style="border: 0; background: #f3f4fa; color: #3F4255; width: 32px; height: 32px; border-radius: 4px; cursor: pointer; font-size: 16px;">✕</button>
      </div>

      <div class="yk-cart-list" style="display: flex; flex-direction: column; gap: 12px;"></div>

      <div style="margin-top: 20px; padding-top: 14px; border-top: 1px solid #f1f1f1;">
        <div style="font-size: 12px; color: #777C96; margin-bottom: 8px; font-weight: 600;">Быстро добавить блюдо:</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          <button type="button" class="yk-quick-add" data-id="bagel" data-name="Бейгл (Bagel)" data-price="9" style="border: 1px solid #FFE145; background: #fff; padding: 6px 10px; font-size: 12px; cursor: pointer;">+ Бейгл (€9)</button>
          <button type="button" class="yk-quick-add" data-id="burger" data-name="Бургер (Burger)" data-price="15" style="border: 1px solid #FFE145; background: #fff; padding: 6px 10px; font-size: 12px; cursor: pointer;">+ Бургер (€15)</button>
          <button type="button" class="yk-quick-add" data-id="pizza" data-name="Пицца (Pizza)" data-price="16" style="border: 1px solid #FFE145; background: #fff; padding: 6px 10px; font-size: 12px; cursor: pointer;">+ Пицца (€16)</button>
        </div>
      </div>
    </div>

    <div style="border-top: 1px solid #f1f1f1; padding-top: 16px;">
      <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 6px; color: #777C96;">
        <span>Доставка</span>
        <span class="yk-delivery-fee">€0</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; margin-bottom: 14px;">
        <span>Итого</span>
        <span class="yk-cart-total">€0</span>
      </div>
      <button type="button" class="yk-checkout-btn" style="width: 100%; border: 0; background: #FFE145; color: #3F4255; font-weight: 700; padding: 14px; cursor: pointer; font-size: 14px;">
        Оформить заказ
      </button>
    </div>
  `;

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  const cartListEl = drawer.querySelector(".yk-cart-list");
  const cartTotalEl = drawer.querySelector(".yk-cart-total");
  const deliveryFeeEl = drawer.querySelector(".yk-delivery-fee");
  const cartModeEl = drawer.querySelector(".yk-cart-mode");
  const closeCartBtn = drawer.querySelector(".yk-cart-close");
  const checkoutBtn = drawer.querySelector(".yk-checkout-btn");

  function openCart() {
    renderCart();
    backdrop.style.display = "block";
    drawer.style.display = "flex";
  }

  function closeCart() {
    backdrop.style.display = "none";
    drawer.style.display = "none";
  }

  function addToCart(item) {
    const existing = cartItems.find((i) => i.id === item.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cartItems.push({ ...item, qty: 1 });
    }
    renderCart();
  }

  function renderCart() {
    const totalCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
    if (cartLink) {
      cartLink.textContent = `🛒 ${totalCount}`;
    }

    if (cartModeEl) {
      cartModeEl.textContent = `Режим: ${selectedMode}`;
    }

    if (!cartItems.length) {
      cartListEl.innerHTML = `<p style="color: #777C96; font-size: 13px; margin: 12px 0;">Корзина пуста. Добавьте блюдо ниже или выберите Delivery / Takeout.</p>`;
      if (deliveryFeeEl) deliveryFeeEl.textContent = "€0";
      if (cartTotalEl) cartTotalEl.textContent = "€0";
      return;
    }

    const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const fee = selectedMode === "Takeout" || subtotal >= 29 ? 0 : 4;

    cartListEl.innerHTML = cartItems
      .map(
        (item) => `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; background: #F2F3F9; padding: 10px 12px; border-radius: 4px;">
          <div>
            <div style="font-size: 13px; font-weight: 600;">${item.name}</div>
            <div style="font-size: 12px; color: #777C96;">€${item.price} за шт.</div>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <button type="button" class="yk-qty-minus" data-id="${item.id}" style="width: 24px; height: 24px; border: 1px solid #D4D7E6; background: #fff; cursor: pointer;">−</button>
            <span style="min-width: 18px; text-align: center; font-size: 13px; font-weight: 600;">${item.qty}</span>
            <button type="button" class="yk-qty-plus" data-id="${item.id}" style="width: 24px; height: 24px; border: 1px solid #D4D7E6; background: #fff; cursor: pointer;">+</button>
          </div>
        </div>
      `
      )
      .join("");

    if (deliveryFeeEl) {
      deliveryFeeEl.textContent = fee === 0 ? "Бесплатно (€0)" : `€${fee}`;
    }
    if (cartTotalEl) {
      cartTotalEl.textContent = `€${subtotal + fee}`;
    }
  }

  if (cartLink) {
    cartLink.addEventListener("click", (e) => {
      e.preventDefault();
      openCart();
    });
  }

  if (closeCartBtn) closeCartBtn.addEventListener("click", closeCart);
  backdrop.addEventListener("click", closeCart);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.style.display === "flex") {
      closeCart();
    }
  });

  drawer.addEventListener("click", (e) => {
    const plusBtn = e.target.closest(".yk-qty-plus");
    if (plusBtn) {
      const item = cartItems.find((i) => i.id === plusBtn.dataset.id);
      if (item) {
        item.qty += 1;
        renderCart();
      }
      return;
    }

    const minusBtn = e.target.closest(".yk-qty-minus");
    if (minusBtn) {
      const item = cartItems.find((i) => i.id === minusBtn.dataset.id);
      if (item) {
        item.qty -= 1;
        cartItems = cartItems.filter((i) => i.qty > 0);
        renderCart();
      }
      return;
    }

    const quickAddBtn = e.target.closest(".yk-quick-add");
    if (quickAddBtn) {
      addToCart({
        id: quickAddBtn.dataset.id,
        name: quickAddBtn.dataset.name,
        price: Number(quickAddBtn.dataset.price) || 10,
      });
      showToast(`Добавлено в корзину: ${quickAddBtn.dataset.name}`);
    }
  });

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      if (!cartItems.length) {
        showToast("Корзина пуста");
        return;
      }
      const totalText = cartTotalEl ? cartTotalEl.textContent : "";
      cartItems = [];
      renderCart();
      closeCart();
      showToast(`Заказ оформлен (${selectedMode}, сумма: ${totalText})`);
    });
  }

  // 4. Кнопки Delivery / Takeout в hero
  const modeButtons = document.querySelectorAll(".hero .buttons a");
  modeButtons.forEach((btn) => {
    btn.style.cursor = "pointer";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const titleText = btn.childNodes[0]?.textContent?.trim() || "Delivery";
      selectedMode = titleText;

      modeButtons.forEach((item) => {
        item.style.backgroundColor = "#fff";
        item.style.fontWeight = "";
      });
      btn.style.backgroundColor = "#FFFBE6";
      btn.style.fontWeight = "600";

      addToCart({
        id: "salad",
        name: "Свежий салат, Il Pasifigio",
        price: 14,
      });
      showToast(`Выбран режим ${selectedMode} — блюдо добавлено в корзину`);
    });
  });

  // 5. Мобильное меню (☰)
  const menuBtn = document.querySelector("header .menu");
  const headerEl = document.querySelector("header.header");

  const mobileDrawer = document.createElement("div");
  mobileDrawer.style.cssText = `
    display: none;
    position: fixed;
    top: 72px;
    left: 0;
    right: 0;
    background: #fff;
    border-bottom: 1px solid #f1f1f1;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
    padding: 18px 6.4%;
    z-index: 1200;
    flex-direction: column;
    gap: 12px;
  `;

  [
    { label: "Рестораны", target: ".restaurants-section" },
    { label: "Ближайшие кухни", target: ".nearest" },
    { label: "Специалитеты", target: ".specialities-section" },
    { label: "#YellowKitchens in instagram", target: ".instagram" },
    { label: "Контакты", target: "footer" },
  ].forEach(({ label, target }) => {
    const link = document.createElement("a");
    link.href = target;
    link.textContent = label;
    link.style.cssText = "padding: 6px 0; font-size: 14px; color: #3F4255; font-weight: 600;";
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const el = document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: "smooth" });
      mobileDrawer.style.display = "none";
      if (menuBtn) menuBtn.textContent = "☰";
    });
    mobileDrawer.appendChild(link);
  });

  if (headerEl) {
    headerEl.insertAdjacentElement("afterend", mobileDrawer);
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = mobileDrawer.style.display === "flex";
      if (headerEl) {
        mobileDrawer.style.top = `${headerEl.getBoundingClientRect().height}px`;
      }
      mobileDrawer.style.display = isOpen ? "none" : "flex";
      menuBtn.textContent = isOpen ? "☰" : "✕";
    });
  }

  document.addEventListener("click", (e) => {
    if (
      mobileDrawer.style.display === "flex" &&
      !mobileDrawer.contains(e.target) &&
      e.target !== menuBtn
    ) {
      mobileDrawer.style.display = "none";
      if (menuBtn) menuBtn.textContent = "☰";
    }
  });

  // 6. Форма адреса ближайших ресторанов и категории
  const nearestForm = document.querySelector(".nearest form");
  const addressInput = document.querySelector('.nearest input[type="text"]');
  const sendBtn = document.querySelector(".nearest button");

  function handleAddressSubmit(e) {
    if (e) e.preventDefault();
    if (!addressInput) return;
    const address = addressInput.value.trim();
    if (!address) {
      addressInput.focus();
      showToast("Введите адрес доставки в Париже");
      return;
    }
    showToast(`Ищем ближайшие рестораны для адреса «${address}»`);
    document.querySelector(".restaurants-section")?.scrollIntoView({ behavior: "smooth" });
  }

  nearestForm?.addEventListener("submit", handleAddressSubmit);
  sendBtn?.addEventListener("click", handleAddressSubmit);

  const categoryItems = document.querySelectorAll(".categories > div");
  let activeCategory = null;

  categoryItems.forEach((card) => {
    card.style.cursor = "pointer";
    card.addEventListener("click", () => {
      const catName = card.textContent.trim();
      if (activeCategory === catName) {
        activeCategory = null;
        card.style.outline = "";
        card.style.backgroundColor = "";
        showToast("Фильтр категорий сброшен");
        return;
      }
      categoryItems.forEach((other) => {
        other.style.outline = "";
        other.style.backgroundColor = "";
      });
      activeCategory = catName;
      card.style.outline = "2px solid #FFE145";
      card.style.backgroundColor = "#FFFDF2";
      showToast(`Выбрана категория: ${catName}`);
    });
  });

  renderCart();
});
