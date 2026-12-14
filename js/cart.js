window.SterneCart = (() => {
  const STORAGE_KEY = "5sterne-cart";
  let items = load();

  function load() {
    try {
      const savedItems = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      if (!Array.isArray(savedItems)) return [];
      return savedItems.reduce((validItems, item) => {
        const product = item && window.SterneMenu.find(entry => entry.id === item.id);
        const quantity = Number(item && item.quantity);
        if (!product || !String(product.image || "").trim() || !product.available || !Number.isSafeInteger(quantity) || quantity < 1) return validItems;
        validItems.push({
          id:product.id,
          name:product.name,
          namePt:product.namePt,
          price:product.price,
          quantity
        });
        return validItems;
      }, []);
    }
    catch (_) { return []; }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  function getItems() { return items.map(item => ({ ...item })); }
  function getCount() { return items.reduce((sum, item) => sum + item.quantity, 0); }
  function getSubtotal() { return items.reduce((sum, item) => sum + item.price * item.quantity, 0); }
  function add(product) {
    if (!product || !String(product.image || "").trim() || !product.available) return;
    const existing = items.find(item => item.id === product.id);
    if (existing) existing.quantity += 1;
    else items.push({ id:product.id, name:product.name, namePt:product.namePt, price:product.price, quantity:1 });
    save();
  }
  function setQuantity(id, quantity) {
    const item = items.find(entry => entry.id === id);
    if (!item) return;
    item.quantity = Math.max(0, quantity);
    if (item.quantity === 0) items = items.filter(entry => entry.id !== id);
    save();
  }
  function remove(id) {
    items = items.filter(item => item.id !== id);
    save();
  }
  function clear() { items = []; save(); }
  return { getItems, getCount, getSubtotal, add, setQuantity, remove, clear };
})();
