// QR code rendering helper. Requires QRCode.js (loaded in index.html).
window.renderSafetyCardQR = function (container, text) {
  if (!container) return;
  container.innerHTML = "";
  const value = (text || "").trim();

  if (!value) {
    container.textContent = "QR\nPREVIEW";
    return;
  }

  if (typeof QRCode === "undefined") {
    container.textContent = "QR library unavailable";
    return;
  }

  new QRCode(container, {
    text: value,
    width: 66,
    height: 66,
    colorDark: "#111827",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.M
  });
};
