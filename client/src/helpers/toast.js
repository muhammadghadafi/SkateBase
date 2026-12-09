import Toastify from "toastify-js";
import "toastify-js/src/toastify.css";

const ACCENTS = {
  success: "#c8f53a",
  error: "#ff5a5f",
  info: "#eef0ea",
};

/** Small notification in the top-right corner. Text is rendered as plain text. */
export function toast({ text, type = "info", duration = 3200 }) {
  const accent = ACCENTS[type] || ACCENTS.info;

  const node = document.createElement("div");
  node.style.cssText = "display:flex;align-items:center;gap:10px;";
  const dot = document.createElement("span");
  dot.style.cssText = `width:8px;height:8px;border-radius:999px;flex-shrink:0;background:${accent};box-shadow:0 0 0 4px ${accent}22;`;
  const label = document.createElement("span");
  label.textContent = text;
  node.append(dot, label);

  Toastify({
    node,
    duration,
    gravity: "top",
    position: "right",
    stopOnFocus: true,
    style: {
      background: "#171a1c",
      color: "#eef0ea",
      border: "1px solid #222629",
      borderRadius: "10px",
      boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
      padding: "12px 16px",
      fontSize: "14px",
      fontWeight: "500",
      maxWidth: "360px",
    },
  }).showToast();
}
