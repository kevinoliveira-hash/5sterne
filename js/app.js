(() => {
  const menu = window.SterneMenu;
  const cart = window.SterneCart;
  const config = window.SterneConfig;
  let language = "en";
  let activeCategory = "mains";

  const menuSections = document.getElementById("menuSections");
  const categoryTabs = document.getElementById("categoryTabs");
  const favouritesList = document.getElementById("favouritesList");
  const cartDrawer = document.getElementById("cartDrawer");
  const cartOverlay = document.getElementById("cartOverlay");
  const checkoutModal = document.getElementById("checkoutModal");
  const checkoutForm = document.getElementById("checkoutForm");

  function formatMoney(pence) {
    return new Intl.NumberFormat(config.locale || "en-GB", { style:"currency", currency:"GBP" }).format(pence / 100);
  }
  function t(key) { return window.SterneTranslations[language][key] || key; }
  function productName(product) { return language === "pt" ? product.namePt : product.name; }
  function productDescription(product) { return language === "pt" ? product.descriptionPt : product.description; }
  function applyTheme(theme, save = false) {
    document.documentElement.dataset.theme = theme;
    const themeToggle = document.getElementById("themeToggle");
    themeToggle.setAttribute("aria-label", t(theme === "dark" ? "switchThemeLight" : "switchThemeDark"));
    themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
    if (save) localStorage.setItem("5sterne-theme", theme);
  }

  function updateStoreStatus() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date()).reduce((values, part) => {
      values[part.type] = part.value;
      return values;
    }, {});
    const minutes = Number(parts.hour) * 60 + Number(parts.minute);
    const isOpen = ["Wed", "Thu", "Fri", "Sat", "Sun"].includes(parts.weekday)
      && minutes >= 690 && minutes < 1140;
    const label = isOpen ? "openNow" : "closed";
    document.getElementById("storeStatusText").textContent = t(label);
    document.getElementById("storeStatus").classList.toggle("is-open", isOpen);
  }

  function categoryLabel(category) {
    const key = category === "mains" ? "categoryMains" : category === "sobremesa" ? "categoryDesserts" : "categoryDrinks";
    return t(key);
  }

  function applyTranslations() {
    document.documentElement.lang = language;
    categoryTabs.setAttribute("aria-label", t("menuCategories"));
    document.querySelectorAll("[data-i18n]").forEach(node => {
      const key = node.dataset.i18n;
      const translation = window.SterneTranslations[language][key];
      if (!translation) return;
      if (node.tagName === "LABEL") {
        const labelText = Array.from(node.childNodes).find(child =>
          child.nodeType === Node.TEXT_NODE && child.nodeValue.trim()
        );
        if (labelText) labelText.nodeValue = ` ${translation} `;
        else node.prepend(document.createTextNode(`${translation} `));
      } else {
        node.textContent = translation;
      }
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(node => {
      node.setAttribute("aria-label", t(node.dataset.i18nAria));
    });
    document.getElementById("languageToggle").textContent = language === "en" ? "PT" : "EN";
    applyTheme(document.documentElement.dataset.theme || "light");
    updateStoreStatus();
  }

  function renderFavourites() {
    const favourites = ["xtudo-burger", "coxinha", "pudim"]
      .map(id => menu.find(product => product.id === id))
      .filter(product => product && String(product.image || "").trim());
    favouritesList.innerHTML = favourites.map(product => `
      <article class="favourite-card">
        <img src="${product.image}" alt="${productName(product)}" loading="lazy" width="64" height="64">
        <div class="favourite-copy">
          <h3>${productName(product)}</h3>
          <span>${formatMoney(product.price)}</span>
        </div>
        <button class="add-button favourite-add" type="button" data-add="${product.id}" aria-label="${t("add")} ${productName(product)}">+</button>
      </article>`).join("");
  }

  function renderMenu() {
    const categories = ["mains", "sobremesa", "drinks"].map(category => ({
      category,
      products: menu.filter(product => product.category === category && String(product.image || "").trim())
    })).filter(group => group.products.length);

    categoryTabs.querySelectorAll(".category-tab").forEach(tab => {
      const visible = categories.some(group => group.category === tab.dataset.category);
      tab.hidden = !visible;
      tab.classList.toggle("active", tab.dataset.category === activeCategory && visible);
      tab.setAttribute("aria-pressed", tab.dataset.category === activeCategory && visible ? "true" : "false");
    });

    if (!categories.some(group => group.category === activeCategory)) activeCategory = categories[0].category;
    menuSections.innerHTML = categories.map(group => `
      <section class="category-section" id="category-${group.category}" data-menu-category="${group.category}" aria-label="${categoryLabel(group.category)}">
        <h3 class="category-heading">${categoryLabel(group.category)}</h3>
        <div class="menu-grid">${group.products.map(product => {
          const description = productDescription(product);
          const imageShape = product.category === "drinks" ? "drink" : "food";
          return `<article class="product-card">
            <div class="product-info">
              <div class="product-title-row">
                <h4>${productName(product)}</h4>
                <span class="product-price">${formatMoney(product.price)}</span>
              </div>
              ${description ? `<p class="product-description">${description}</p>` : ""}
            </div>
            <div class="product-image ${imageShape}">
              <img src="${product.image}" alt="${productName(product)}" loading="lazy" width="${product.imageWidth}" height="${product.imageHeight}" decoding="async">
              <button class="add-button" type="button" data-add="${product.id}" aria-label="${t("add")} ${productName(product)}" ${product.available ? "" : "disabled"}>+</button>
            </div>
          </article>`;
        }).join("")}</div>
      </section>`).join("");
    updateActiveCategory();
  }

  function updateActiveCategory() {
    const sections = Array.from(menuSections.querySelectorAll("[data-menu-category]"));
    if (!sections.length) return;
    const tabTop = categoryTabs.getBoundingClientRect().bottom;
    const visibleSections = sections.map(section => {
      const bounds = section.getBoundingClientRect();
      return {
        section,
        visibleHeight: Math.max(0, Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, tabTop))
      };
    });
    const current = visibleSections.reduce((mostVisible, entry) =>
      entry.visibleHeight > mostVisible.visibleHeight ? entry : mostVisible
    ).section;
    activeCategory = current.dataset.menuCategory;
    categoryTabs.querySelectorAll(".category-tab").forEach(tab => {
      const active = tab.dataset.category === activeCategory;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
  }

  function openCart() {
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    cartOverlay.hidden = false;
    document.body.classList.add("drawer-open");
  }
  function closeCart() {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    cartOverlay.hidden = true;
    document.body.classList.remove("drawer-open");
  }

  function renderCart() {
    const items = cart.getItems();
    const count = cart.getCount();
    document.getElementById("cartCount").textContent = count;
    document.getElementById("mobileCartCount").textContent = count;
    document.getElementById("mobileCartTotal").textContent = formatMoney(cart.getSubtotal());
    document.getElementById("mobileCart").hidden = count === 0;

    if (!items.length) {
      document.getElementById("cartBody").innerHTML = `
        <div class="empty-cart">
          <p>${t("emptyCart")}</p>
          <button class="button button-secondary" id="continueShopping" type="button">${t("continueShopping")}</button>
        </div>`;
    } else {
      document.getElementById("cartBody").innerHTML = items.map(item => {
        const product = menu.find(entry => entry.id === item.id);
        const name = language === "pt" ? item.namePt : item.name;
        return `
        <article class="cart-item">
          <img class="cart-item-image" src="${product.image}" alt="" width="56" height="56">
          <div class="cart-item-details">
            <div class="cart-item-heading">
              <div><h3>${name}</h3><span class="cart-item-unit-price">${formatMoney(item.price)} ${t("each")}</span></div>
              <strong class="cart-item-price">${formatMoney(item.price * item.quantity)}</strong>
            </div>
            <div class="cart-item-actions">
              <div class="quantity-controls" aria-label="${t("quantity")}">
                <button type="button" data-quantity="${item.id}" data-change="-1" aria-label="${t("decrease")} ${name}">−</button>
                <output aria-live="polite">${item.quantity}</output>
                <button type="button" data-quantity="${item.id}" data-change="1" aria-label="${t("increase")} ${name}">+</button>
              </div>
              <button class="remove-item" type="button" data-remove="${item.id}" aria-label="${t("remove")} ${name}">${t("remove")}</button>
            </div>
          </div>
        </article>`;
      }).join("") + `
        <div class="cart-footer">
          <button class="button button-secondary continue-shopping" id="continueShopping" type="button">${t("continueShopping")}</button>
          <div class="subtotal"><span>${t("subtotal")}</span><strong>${formatMoney(cart.getSubtotal())}</strong></div>
          <button class="button button-primary" id="checkoutButton" type="button" ${config.ordersEnabled && config.menuConfirmed ? "" : "disabled"}>${t("checkout")}</button>
          ${config.ordersEnabled && config.menuConfirmed ? "" : `<p class="checkout-disabled-note">${t("ordersDisabled")}</p>`}
          <button class="clear-cart-button" id="clearCart" type="button">${t("clearCart")}</button>
        </div>`;
    }
  }

  function renderSummary() {
    const items = cart.getItems();
    document.getElementById("orderSummary").innerHTML = items.map(item =>
      `<div><span>${item.quantity} × ${language === "pt" ? item.namePt : item.name}</span><strong>${formatMoney(item.price * item.quantity)}</strong></div>`
    ).join("") + `<div class="summary-total"><span>${t("subtotal")}</span><strong>${formatMoney(cart.getSubtotal())}</strong></div>`;
  }

  function openCheckout() {
    if (!cart.getCount() || !config.ordersEnabled || !config.menuConfirmed) return;
    closeCart();
    renderSummary();
    checkoutModal.hidden = false;
  }
  function closeCheckout() { checkoutModal.hidden = true; }
  function editOrder() {
    closeCheckout();
    openCart();
  }

  categoryTabs.addEventListener("click", event => {
    const tab = event.target.closest(".category-tab");
    if (!tab || tab.hidden) return;
    document.getElementById(`category-${tab.dataset.category}`).scrollIntoView({ behavior:"smooth", block:"start" });
  });

  document.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add]");
    if (addButton) {
      const product = menu.find(entry => entry.id === addButton.dataset.add);
      cart.add(product);
      renderCart();
      [addButton, document.getElementById("cartCount"), document.getElementById("mobileCart")].forEach(element => {
        element.classList.remove("is-bumped");
        void element.offsetWidth;
        element.classList.add("is-bumped");
        window.setTimeout(() => element.classList.remove("is-bumped"), 260);
      });
      openCart();
    }
  });
  window.addEventListener("scroll", () => window.requestAnimationFrame(updateActiveCategory), { passive:true });

  document.getElementById("openCart").addEventListener("click", openCart);
  document.getElementById("mobileCart").addEventListener("click", openCart);
  document.getElementById("closeCart").addEventListener("click", closeCart);
  cartOverlay.addEventListener("click", closeCart);
  document.getElementById("closeCheckout").addEventListener("click", closeCheckout);
  document.getElementById("cartBody").addEventListener("click", event => {
    const quantityButton = event.target.closest("[data-quantity]");
    if (quantityButton) {
      const item = cart.getItems().find(entry => entry.id === quantityButton.dataset.quantity);
      if (item) {
        cart.setQuantity(item.id, item.quantity + Number(quantityButton.dataset.change));
        renderCart();
      }
    }
    const removeButton = event.target.closest("[data-remove]");
    if (removeButton) { cart.remove(removeButton.dataset.remove); renderCart(); }
    const continueButton = event.target.closest("#continueShopping");
    if (continueButton) {
      closeCart();
      document.getElementById("menu").scrollIntoView({ behavior:"smooth", block:"start" });
    }
    const clearButton = event.target.closest("#clearCart");
    if (clearButton) { cart.clear(); renderCart(); }
    const checkoutButton = event.target.closest("#checkoutButton");
    if (checkoutButton) openCheckout();
  });
  document.getElementById("editOrder").addEventListener("click", editOrder);

  document.querySelectorAll('input[name="fulfilment"]').forEach(input => input.addEventListener("change", () => {
    const delivery = input.value === "delivery";
    document.getElementById("deliveryFields").hidden = !delivery;
    document.getElementById("collectionNote").hidden = delivery;
    document.querySelectorAll('#deliveryFields input').forEach(field => field.required = delivery);
  }));

  checkoutForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!cart.getCount() || !config.ordersEnabled || !config.menuConfirmed) return;
    const data = new FormData(checkoutForm);
    const details = {
      customerName: String(data.get("customerName") || "").trim(),
      fulfilment: data.get("fulfilment"),
      postcode: String(data.get("postcode") || "").trim(),
      address: String(data.get("address") || "").trim(),
      addressDetails: String(data.get("addressDetails") || "").trim(),
      notes: String(data.get("notes") || "").trim(),
      items: cart.getItems().map(item => ({ ...item, name: language === "pt" ? item.namePt : item.name })),
      subtotal: cart.getSubtotal()
    };
    const url = window.SterneWhatsapp.getUrl(details);
    if (url) {
      window.location.href = url;
    }
  });

  document.getElementById("languageToggle").addEventListener("click", () => {
    language = language === "en" ? "pt" : "en";
    applyTranslations();
    renderFavourites();
    renderMenu();
    renderCart();
  });
  document.getElementById("themeToggle").addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
  });

  document.querySelectorAll(".whatsapp-quick").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    if (cart.getCount()) {
      openCheckout();
    } else {
      const number = String(config.whatsappNumber || "").replace(/\D/g, "");
      if (number) {
        window.location.href = `https://wa.me/${number}`;
      } else {
        openCart();
      }
    }
  }));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeCart();
      closeCheckout();
    }
  });

  applyTranslations();
  renderFavourites();
  renderMenu();
  renderCart();
  updateStoreStatus();
  window.setInterval(updateStoreStatus, 60_000);
})();
