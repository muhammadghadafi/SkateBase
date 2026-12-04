import Toastify from 'toastify-js';
import 'toastify-js/src/toastify.css';

const ICONS = {
  success: '✓',
  error: '✕',
  info: 'i',
  default: '•',
};

export function toast({ text, type = 'default', duration = 3000 }) {
  const isSuccess = type === 'success';
  const isError = type === 'error';
  const isInfo = type === 'info';
  const accent = isError ? '#ef4444' : isSuccess ? '#22c55e' : isInfo ? '#3b82f6' : '#FF6B1A';
  const icon = ICONS[type] || ICONS.default;

  Toastify({
    text: `<span style="display:inline-flex;align-items:center;gap:10px;"><span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:${accent};color:#fff;font-size:12px;font-weight:700;flex-shrink:0;">${icon}</span><span>${text}</span></span>`,
    duration,
    close: true,
    gravity: 'top',
    position: 'right',
    stopOnFocus: true,
    escapeMarkup: false,
    style: {
      background: '#1a1f22',
      color: '#f8fafc',
      border: `1px solid #2a3136`,
      borderLeft: `4px solid ${accent}`,
      borderRadius: '12px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
      padding: '12px 16px',
      fontSize: '14px',
      fontWeight: '500',
      maxWidth: '360px',
    },
  }).showToast();
}