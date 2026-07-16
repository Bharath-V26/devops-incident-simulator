/* ════════════════════════════════════════════════
   OPSBREAKER — TOAST NOTIFICATIONS
   Ephemeral message notifications
   ════════════════════════════════════════════════ */

'use strict';

const Toast = {
  queue: [],
  active: [],

  show(message, type = 'info', duration = 3000) {
    const id = Math.random().toString(36);
    const toast = {
      id,
      message,
      type,
      element: null,
    };

    // Create element
    const div = document.createElement('div');
    div.className = `toast ${type} fade-in`;
    div.dataset.id = id;

    const icon = {
      success: '✓',
      error: '✗',
      warn: '⚠',
      info: 'ℹ',
      xp: '⭐',
    }[type] || '•';

    div.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-text">${message}</span>`;
    toast.element = div;

    const container = document.getElementById('toast-container');
    if (container) {
      container.appendChild(div);
      this.active.push(toast);

      // Auto remove
      setTimeout(() => {
        this.remove(id);
      }, duration);
    }

    return id;
  },

  remove(id) {
    const index = this.active.findIndex(t => t.id === id);
    if (index === -1) return;

    const toast = this.active[index];
    if (toast.element) {
      toast.element.classList.add('fadeout');
      setTimeout(() => {
        toast.element?.remove();
        this.active.splice(index, 1);
      }, 300);
    }
  },

  success(msg, duration) {
    return this.show(msg, 'success', duration || 2000);
  },

  error(msg, duration) {
    return this.show(msg, 'error', duration || 3000);
  },

  warn(msg, duration) {
    return this.show(msg, 'warn', duration || 2500);
  },

  info(msg, duration) {
    return this.show(msg, 'info', duration || 2000);
  },

  xp(amount, duration) {
    return this.show(`+${amount} XP`, 'xp', duration || 1500);
  },

  clear() {
    this.active.forEach(t => t.element?.remove());
    this.active = [];
  },
};
