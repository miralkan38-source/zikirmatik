/**
 * SEKÎNE — Ana Uygulama Kontrolcüsü (Navigasyon, Tema, Titreşim, Modallar, PWA SW)
 */
window.SekineApp = (function () {
  'use strict';

  const VALID_TABS = ['home', 'prayers', 'quran', 'dhikr', 'charts'];
  let activeTab = 'home';
  let toastTimer = null;
  let confirmCallback = null;

  function formatNumber(n) {
    try {
      return new Intl.NumberFormat('tr-TR').format(Number(n) || 0);
    } catch (_) {
      return String(n || 0);
    }
  }

  function vibrate(pattern) {
    const settings = window.SekineStorage.getSettings();
    if (!settings.vibrate) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern || 14);
      } catch (_) {
        // Ignore on unsupported environments
      }
    }
  }

  function showToast(message) {
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
  }

  function closeAllModals() {
    confirmCallback = null;
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
  }

  function confirmAction({ title, message, okText, danger, onConfirm }) {
    document.getElementById('confirm-title').textContent = title || 'Onaylıyor musunuz?';
    document.getElementById('confirm-message').textContent = message || '';
    const okBtn = document.getElementById('btn-confirm-ok');
    okBtn.textContent = okText || 'Onayla';
    okBtn.classList.toggle('btn-solid--danger', Boolean(danger));
    okBtn.classList.toggle('btn-solid--emerald', !danger);
    confirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
    openModal('modal-confirm');
  }

  function syncSettingsUI() {
    const settings = window.SekineStorage.getSettings();
    const isDark = settings.theme === 'dark';

    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#171F1D' : '#5B927D');
    }

    const themeBtn = document.getElementById('btn-toggle-theme');
    themeBtn.querySelector('.icon-moon').classList.toggle('hidden', isDark);
    themeBtn.querySelector('.icon-sun').classList.toggle('hidden', !isDark);
    themeBtn.classList.toggle('active', isDark);

    const vibBtn = document.getElementById('btn-toggle-vibrate');
    vibBtn.querySelector('.icon-vibrate-on').classList.toggle('hidden', !settings.vibrate);
    vibBtn.querySelector('.icon-vibrate-off').classList.toggle('hidden', settings.vibrate);
    vibBtn.classList.toggle('active', settings.vibrate);
  }

  function renderHeaderDate() {
    const now = new Date();
    const greg = new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      weekday: 'long'
    }).format(now);
    document.getElementById('header-date-text').textContent = greg;
  }

  function switchTab(tabName) {
    if (!VALID_TABS.includes(tabName)) tabName = 'home';
    activeTab = tabName;

    document.querySelectorAll('.tab-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === 'view-' + tabName);
    });

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isCurrent = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', String(isCurrent));
    });

    // Render active view fresh
    try {
      if (tabName === 'home' && window.SekineHomeView) window.SekineHomeView.render();
      if (tabName === 'prayers' && window.SekinePrayersView) window.SekinePrayersView.render();
      if (tabName === 'quran' && window.SekineQuranView) window.SekineQuranView.render();
      if (tabName === 'dhikr' && window.SekineDhikrView) window.SekineDhikrView.render();
      if (tabName === 'charts' && window.SekineChartsView) window.SekineChartsView.render();
    } catch (err) {
      console.error('SekineApp: Sekme render hatası:', tabName, err);
    }

    try {
      window.scrollTo(0, 0);
    } catch (_) {}
  }

  function refreshCrossViews(sourceView) {
    try {
      if (sourceView !== 'home' && window.SekineHomeView) window.SekineHomeView.render();
      if (sourceView !== 'charts' && activeTab === 'charts' && window.SekineChartsView) window.SekineChartsView.render();
    } catch (err) {
      console.error('SekineApp: Görünüm yenileme hatası:', err);
    }
  }

  function renderAllViews() {
    [
      window.SekineHomeView,
      window.SekinePrayersView,
      window.SekineQuranView,
      window.SekineDhikrView,
      window.SekineChartsView
    ].forEach((view) => {
      if (!view || typeof view.render !== 'function') return;
      try {
        view.render();
      } catch (err) {
        console.error('SekineApp: Görünüm render hatası:', err);
      }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const isLocalhost =
      location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol !== 'https:' && !isLocalhost) return;

    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          if (reg && typeof reg.update === 'function') {
            reg.update().catch(() => {});
          }
        })
        .catch((err) => {
          console.warn('Service Worker kaydı atlandı:', err);
        });
    });
  }

  function bindGlobalEvents() {
    // Bottom navigation tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        if (target === activeTab) return;
        vibrate(10);
        switchTab(target);
      });
    });

    // Theme toggle
    document.getElementById('btn-toggle-theme').addEventListener('click', () => {
      const current = window.SekineStorage.getSettings().theme;
      const next = current === 'dark' ? 'light' : 'dark';
      window.SekineStorage.updateSettings({ theme: next });
      syncSettingsUI();
      vibrate(12);
      showToast(next === 'dark' ? 'Gece modu açıldı' : 'Gündüz modu açıldı');
    });

    // Vibration toggle
    document.getElementById('btn-toggle-vibrate').addEventListener('click', () => {
      const next = !window.SekineStorage.getSettings().vibrate;
      window.SekineStorage.updateSettings({ vibrate: next });
      syncSettingsUI();
      if (next) vibrate(18);
      showToast(next ? 'Titreşim geri bildirimi açık' : 'Titreşim kapalı');
    });

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          if (backdrop.id === 'modal-confirm') confirmCallback = null;
          backdrop.classList.add('hidden');
        }
      });
    });

    // Confirm modal actions
    document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
      confirmCallback = null;
      closeModal('modal-confirm');
    });

    document.getElementById('btn-confirm-ok').addEventListener('click', () => {
      const cb = confirmCallback;
      confirmCallback = null;
      closeModal('modal-confirm');
      if (cb) cb();
    });

    // Escape key closes modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });
  }

  function bootstrap() {
    syncSettingsUI();
    renderHeaderDate();

    [
      window.SekineHomeView,
      window.SekinePrayersView,
      window.SekineQuranView,
      window.SekineDhikrView,
      window.SekineChartsView
    ].forEach((view) => {
      if (!view || typeof view.init !== 'function') return;
      try {
        view.init();
      } catch (err) {
        console.error('SekineApp: Modül başlatma hatası:', err);
      }
    });

    bindGlobalEvents();
    renderAllViews();

    // Handle PWA shortcut deep links (#dhikr, #prayers, #quran, #charts)
    const initialHash = (location.hash || '').replace('#', '').trim();
    if (VALID_TABS.includes(initialHash)) {
      switchTab(initialHash);
    }

    registerServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', bootstrap);

  return {
    formatNumber,
    vibrate,
    showToast,
    openModal,
    closeModal,
    confirmAction,
    syncSettingsUI,
    switchTab,
    refreshCrossViews,
    renderAllViews
  };
})();
