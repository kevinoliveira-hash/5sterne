(() => {
  const menu = window.SterneMenu;
  const cart = window.SterneCart;
  const config = window.SterneConfig;
  let language = "en";
  let activeCategory = "mains";

  const menuSections = document.getElementById("menuSections");
  const categoryTabs = document.getElementById("categoryTabs");
  const cartDrawer = document.getElementById("cartDrawer");
  const cartOverlay = document.getElementById("cartOverlay");
  const checkoutModal = document.getElementById("checkoutModal");
  const checkoutForm = document.getElementById("checkoutForm");
  const primaryNavigation = document.getElementById("primaryNavigation");
  const navToggle = document.getElementById("navToggle");

  function formatMoney(pence) {
    return new Intl.NumberFormat(config.locale || "en-GB", { style:"currency", currency:"GBP" }).format(pence / 100);
  }
  function t(key) { return window.SterneTranslations[language][key] || key; }
  function productName(product) { return language === "pt" ? product.namePt : product.name; }
  function productDescription(product) { return language === "pt" ? product.descriptionPt : product.description; }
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
    document.getElementById("languageToggle").textContent = language === "en" ? "PT" : "EN";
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
              <h4>${productName(product)}</h4>
              ${description ? `<p class="product-description">${description}</p>` : ""}
              <span class="product-price">${formatMoney(product.price)}</span>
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
      document.getElementById("cartBody").innerHTML = `<div class="empty-cart"><p>${t("emptyCart")}</p></div>`;
    } else {
      document.getElementById("cartBody").innerHTML = items.map(item => `
        <article class="cart-item">
          <div>
            <h3>${language === "pt" ? item.namePt : item.name}</h3>
            <div class="quantity-controls">
              <button type="button" data-quantity="${item.id}" data-change="-1" aria-label="Decrease">−</button>
              <strong>${item.quantity}</strong>
              <button type="button" data-quantity="${item.id}" data-change="1" aria-label="Increase">+</button>
            </div>
            <button class="remove-item" type="button" data-remove="${item.id}">${t("remove")}</button>
          </div>
          <span class="cart-item-price">${formatMoney(item.price * item.quantity)}</span>
        </article>`).join("") + `
        <div class="cart-footer">
          <div class="subtotal"><span>${t("subtotal")}</span><strong>${formatMoney(cart.getSubtotal())}</strong></div>
          <button class="button button-primary" id="checkoutButton" type="button">${t("checkout")}</button>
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
    if (!cart.getCount()) return;
    closeCart();
    renderSummary();
    checkoutModal.hidden = false;
  }
  function closeCheckout() { checkoutModal.hidden = true; }

  categoryTabs.addEventListener("click", event => {
    const tab = event.target.closest(".category-tab");
    if (!tab || tab.hidden) return;
    document.getElementById(`category-${tab.dataset.category}`).scrollIntoView({ behavior:"smooth", block:"start" });
  });

  menuSections.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add]");
    if (addButton) {
      const product = menu.find(entry => entry.id === addButton.dataset.add);
      cart.add(product);
      renderCart();
      openCart();
    }
  });
  window.addEventListener("scroll", () => window.requestAnimationFrame(updateActiveCategory), { passive:true });

  document.getElementById("openCart").addEventListener("click", openCart);
  document.getElementById("mobileCart").addEventListener("click", openCart);
  document.getElementById("closeCart").addEventListener("click", closeCart);
  cartOverlay.addEventListener("click", closeCart);
  document.getElementById("closeCheckout").addEventListener("click", closeCheckout);
  navToggle.addEventListener("click", () => {
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    navToggle.textContent = expanded ? t("navToggle") : t("navClose");
    navToggle.setAttribute("aria-label", expanded ? t("navOpenLabel") : t("navCloseLabel"));
    primaryNavigation.classList.toggle("open", !expanded);
  });
  primaryNavigation.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.textContent = t("navToggle");
    navToggle.setAttribute("aria-label", t("navOpenLabel"));
    primaryNavigation.classList.remove("open");
  }));

  document.getElementById("cartBody").addEventListener("click", event => {
    const quantityButton = event.target.closest("[data-quantity]");
    if (quantityButton) {
      const item = cart.getItems().find(entry => entry.id === quantityButton.dataset.quantity);
      cart.setQuantity(item.id, item.quantity + Number(quantityButton.dataset.change));
      renderCart();
    }
    const removeButton = event.target.closest("[data-remove]");
    if (removeButton) { cart.remove(removeButton.dataset.remove); renderCart(); }
    const checkoutButton = event.target.closest("#checkoutButton");
    if (checkoutButton) openCheckout();
  });

  document.querySelectorAll('input[name="fulfilment"]').forEach(input => input.addEventListener("change", () => {
    const delivery = input.value === "delivery";
    document.getElementById("deliveryFields").hidden = !delivery;
    document.getElementById("collectionNote").hidden = delivery;
    document.querySelectorAll('#deliveryFields input').forEach(field => field.required = delivery);
  }));

  checkoutForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!cart.getCount()) return;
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
    navToggle.setAttribute("aria-label", navToggle.getAttribute("aria-expanded") === "true" ? t("navCloseLabel") : t("navOpenLabel"));
    navToggle.textContent = navToggle.getAttribute("aria-expanded") === "true" ? t("navClose") : t("navToggle");
    renderMenu();
    renderCart();
  });
  const whatsappNumber = String(config.whatsappNumber || "").replace(/\D/g, "");
  document.querySelectorAll(".whatsapp-contact").forEach(link => {
    if (whatsappNumber) link.href = `https://wa.me/${whatsappNumber}`;
    else link.hidden = true;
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
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.textContent = t("navToggle");
      navToggle.setAttribute("aria-label", t("navOpenLabel"));
      primaryNavigation.classList.remove("open");
    }
  });

  applyTranslations();
  renderMenu();
  renderCart();
})();
