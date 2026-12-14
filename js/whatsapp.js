window.SterneWhatsapp = (() => {
  function formatMoney(pence) {
    return new Intl.NumberFormat("en-GB", { style:"currency", currency:"GBP" }).format(pence / 100);
  }
  function buildMessage(details) {
    const lines = [
      "Hello 5 STERNE!",
      "",
      "I would like to place an order.",
      "",
      `Name: ${details.customerName}`,
      `Order type: ${details.fulfilment === "delivery" ? "Delivery" : "Collection"}`
    ];
    if (details.fulfilment === "collection") {
      lines.push(`Collection location: ${window.SterneConfig.collectionLocation}`);
    }
    lines.push("", ...details.items.map(item => `${item.quantity}x ${item.name} - ${formatMoney(item.price * item.quantity)}`));
    lines.push("", `Subtotal: ${formatMoney(details.subtotal)}`);
    if (details.fulfilment === "delivery") {
      lines.push("", `Delivery postcode: ${details.postcode}`);
      lines.push(`Delivery address: ${details.address}${details.addressDetails ? ", " + details.addressDetails : ""}`);
    }
    if (details.notes) lines.push("", `Order notes: ${details.notes}`);
    lines.push("", "Please confirm availability, delivery fee (if applicable) and payment instructions.", "", "Thank you!");
    return lines.join("\n");
  }
  function getUrl(details) {
    const number = String(window.SterneConfig.whatsappNumber || "").replace(/\D/g, "");
    if (!number) return null;
    return `https://wa.me/${number}?text=${encodeURIComponent(buildMessage(details))}`;
  }
  return { buildMessage, getUrl };
})();
