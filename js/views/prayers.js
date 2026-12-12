/**
 * SEKÎNE — Namaz Takip Sistemi (5 Vakit Farz, Vitir & Nafileler)
 */
window.SekinePrayersView = (function () {
  'use strict';

  const RING_CIRCUMFERENCE = 2 * Math.PI * 36; // 226.195
  let selectedDateKey = window.SekineStorage.getTodayKey();

  const PRAYER_ICONS = {
    dawn: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M4.93 7.93l2.12 2.12M19.07 7.93l-2.12 2.12M3 16h18M7 16a5 5 0 0 1 10 0M5 20h14"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>',
    afternoon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="11" r="4"/><path d="M12 3v2M5.6 6.6l1.4 1.4M18.4 6.6l-1.4 1.4M3 17h18M6 20h12"/></svg>',
    sunset: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 16a5 5 0 0 0-10 0M3 16h18M12 5v5M9.5 7.5L12 10l2.5-2.5M5 20h14"/></svg>',
    night: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.5 6.5 0 0 0 11 11z"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 14.8 8.8 21 9.7 16.5 14.1 17.6 20.3 12 17.3 6.4 20.3 7.5 14.1 3 9.7 9.2 8.8 12 3"/></svg>',
    nafile: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3C8.8 6 6.5 8.5 6.5 12.5V20h11v-7.5C17.5 8.5 15.2 6 12 3z"/><circle cx="12" cy="13" r="1.6"/></svg>'
  };

  function formatDisplayDate(dateKey) {
    const today = window.SekineStorage.getTodayKey();
    const yesterday = window.SekineStorage.shiftDateKey(today, -1);
    const tomorrow = window.SekineStorage.shiftDateKey(today, 1);

    const d = window.SekineStorage.fromDateKey(dateKey);
    const base = new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      weekday: 'short'
    }).format(d);

    if (dateKey === today) return base + ' • Bugün';
    if (dateKey === yesterday) return base + ' • Dün';
    if (dateKey === tomorrow) return base + ' • Yarın';
    return base;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setDate(dateKey) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    selectedDateKey = dateKey;
    render();
  }

  function renderDateBar() {
    const today = window.SekineStorage.getTodayKey();
    const yesterday = window.SekineStorage.shiftDateKey(today, -1);
    const tomorrow = window.SekineStorage.shiftDateKey(today, 1);

    document.getElementById('pill-yesterday').classList.toggle('active', selectedDateKey === yesterday);
    document.getElementById('pill-today').classList.toggle('active', selectedDateKey === today);
    document.getElementById('pill-tomorrow').classList.toggle('active', selectedDateKey === tomorrow);

    document.getElementById('prayer-date-display').textContent = formatDisplayDate(selectedDateKey);
    document.getElementById('prayer-date-input').value = selectedDateKey;
  }

  function renderSummary() {
    const stats = window.SekineStorage.getDayPrayerStats(selectedDateKey);
    const offset = RING_CIRCUMFERENCE * (1 - stats.percent / 100);
    const ringEl = document.getElementById('prayer-ring-circle');

    ringEl.style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(3);
    ringEl.style.strokeDashoffset = offset.toFixed(3);
    ringEl.classList.toggle('complete', stats.percent === 100);

    document.getElementById('prayer-pct-label').textContent = '%' + stats.percent;
    document.getElementById('prayer-fard-count').textContent = 'Farz: ' + stats.completedFiveFard + '/5';
    document.getElementById('prayer-nafile-count').textContent = 'Nafile: ' + stats.completedNafile;
    document.getElementById('fard-section-meta').textContent =
      stats.completedVakit + ' / ' + stats.totalVakit + ' tamamlandı';

    const titleEl = document.getElementById('prayer-status-title');
    const subEl = document.getElementById('prayer-status-sub');

    if (stats.percent === 100) {
      titleEl.textContent = 'Elhamdülillah, Tamamlandı!';
      subEl.textContent = 'Bu günün tüm farz vakitleri ve vitir namazı işaretlendi.';
    } else if (stats.completedFiveFard === 5) {
      titleEl.textContent = '5 Vakit Farz Tamamlandı';
      subEl.textContent = 'Yalnızca vitir namazı kaldı. Allah kabul etsin.';
    } else if (stats.completedVakit > 0) {
      titleEl.textContent = 'Güzel İlerliyorsunuz';
      subEl.textContent =
        (stats.totalVakit - stats.completedVakit) + ' vakit daha işaretlenmeyi bekliyor.';
    } else {
      titleEl.textContent = 'Günlük Vakit Takibi';
      subEl.textContent = 'Kıldığınız vakitlere dokunarak işaretleyin.';
    }
  }

  function renderFardList() {
    const container = document.getElementById('fard-prayer-list');
    const dayData = window.SekineStorage.getDayPrayers(selectedDateKey);

    container.innerHTML = window.SekineData.FARD_PRAYERS.map((p) => {
      const checked = Boolean(dayData.fard[p.id]);
      return (
        '<button type="button" class="prayer-row' + (checked ? ' checked' : '') + '" ' +
        'data-category="fard" data-prayer-id="' + p.id + '" aria-pressed="' + checked + '">' +
          '<span class="prayer-row-icon" aria-hidden="true">' + (PRAYER_ICONS[p.icon] || PRAYER_ICONS.star) + '</span>' +
          '<span class="prayer-row-body">' +
            '<span class="prayer-row-top">' +
              '<span class="prayer-row-name">' + escapeHtml(p.name) + '</span>' +
              '<span class="prayer-row-tag">' + escapeHtml(p.badge) + '</span>' +
            '</span>' +
            '<span class="prayer-row-desc">' + escapeHtml(p.desc) + '</span>' +
          '</span>' +
          '<span class="prayer-row-right">' +
            '<span class="check-box" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>' +
            '</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderNafileList() {
    const container = document.getElementById('nafile-prayer-list');
    const dayData = window.SekineStorage.getDayPrayers(selectedDateKey);
    const nafiles = window.SekineStorage.getAllNafiles();

    container.innerHTML = nafiles.map((n) => {
      const checked = Boolean(dayData.nafile[n.id]);
      const delBtn = !n.isDefault
        ? '<button type="button" class="nafile-del-btn" data-delete-nafile="' + n.id + '" aria-label="' + escapeHtml(n.name) + ' sil" title="Özel ibadeti sil">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>' +
            '</svg>' +
          '</button>'
        : '';

      return (
        '<div class="prayer-row' + (checked ? ' checked' : '') + '" role="button" tabindex="0" ' +
        'data-category="nafile" data-prayer-id="' + n.id + '" aria-pressed="' + checked + '">' +
          '<span class="prayer-row-icon" aria-hidden="true">' + PRAYER_ICONS.nafile + '</span>' +
          '<span class="prayer-row-body">' +
            '<span class="prayer-row-top">' +
              '<span class="prayer-row-name">' + escapeHtml(n.name) + '</span>' +
              (!n.isDefault ? '<span class="prayer-row-tag">Özel</span>' : '') +
            '</span>' +
            '<span class="prayer-row-desc">' + escapeHtml(n.desc) + '</span>' +
          '</span>' +
          '<span class="prayer-row-right">' +
            delBtn +
            '<span class="check-box" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>' +
            '</span>' +
          '</span>' +
        '</div>'
      );
    }).join('');
  }

  function handleToggle(category, prayerId) {
    const isNowChecked = window.SekineStorage.togglePrayer(selectedDateKey, category, prayerId);
    window.SekineApp.vibrate(isNowChecked ? 18 : 10);
    render();
    window.SekineApp.refreshCrossViews('prayers');

    if (category === 'fard' && isNowChecked) {
      const stats = window.SekineStorage.getDayPrayerStats(selectedDateKey);
      if (stats.percent === 100) {
        window.SekineApp.vibrate([24, 50, 36]);
        window.SekineApp.showToast('Maşallah! Günün tüm vakitleri tamamlandı.');
      }
    }
  }

  function render() {
    renderDateBar();
    renderSummary();
    renderFardList();
    renderNafileList();
  }

  function init() {
    // Quick date pills
    document.querySelectorAll('.date-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const offset = parseInt(btn.dataset.offset, 10) || 0;
        selectedDateKey = window.SekineStorage.shiftDateKey(window.SekineStorage.getTodayKey(), offset);
        window.SekineApp.vibrate(8);
        render();
      });
    });

    // Previous / Next day buttons
    document.getElementById('btn-date-prev').addEventListener('click', () => {
      selectedDateKey = window.SekineStorage.shiftDateKey(selectedDateKey, -1);
      window.SekineApp.vibrate(8);
      render();
    });

    document.getElementById('btn-date-next').addEventListener('click', () => {
      selectedDateKey = window.SekineStorage.shiftDateKey(selectedDateKey, 1);
      window.SekineApp.vibrate(8);
      render();
    });

    // Native date picker
    document.getElementById('prayer-date-input').addEventListener('change', (e) => {
      if (e.target.value) {
        setDate(e.target.value);
      }
    });

    // Delegate clicks on Fard prayer list
    document.getElementById('fard-prayer-list').addEventListener('click', (e) => {
      const row = e.target.closest('.prayer-row');
      if (!row) return;
      handleToggle('fard', row.dataset.prayerId);
    });

    // Delegate clicks & keyboard on Nafile prayer list
    const nafileList = document.getElementById('nafile-prayer-list');
    nafileList.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-nafile]');
      if (delBtn) {
        e.stopPropagation();
        const id = delBtn.dataset.deleteNafile;
        const item = window.SekineStorage.getAllNafiles().find((n) => n.id === id);
        window.SekineApp.confirmAction({
          title: 'Nafile İbadeti Sil',
          message: '“' + (item ? item.name : 'Bu ibadet') + '” listeden kaldırılsın mı?',
          okText: 'Sil',
          danger: true,
          onConfirm: () => {
            window.SekineStorage.deleteCustomNafile(id);
            render();
            window.SekineApp.showToast('Özel nafile ibadet silindi');
          }
        });
        return;
      }

      const row = e.target.closest('.prayer-row');
      if (!row) return;
      handleToggle('nafile', row.dataset.prayerId);
    });

    nafileList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const row = e.target.closest('.prayer-row');
        if (!row || e.target.closest('[data-delete-nafile]')) return;
        e.preventDefault();
        handleToggle('nafile', row.dataset.prayerId);
      }
    });

    // Add Custom Nafile Modal
    document.getElementById('btn-open-nafile-modal').addEventListener('click', () => {
      document.getElementById('form-nafile').reset();
      window.SekineApp.openModal('modal-nafile-form');
      setTimeout(() => document.getElementById('input-nafile-name').focus(), 120);
    });

    document.getElementById('form-nafile').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('input-nafile-name').value.trim();
      const desc = document.getElementById('input-nafile-desc').value.trim();
      if (!name) return;

      window.SekineStorage.addCustomNafile(name, desc);
      window.SekineApp.closeModal('modal-nafile-form');
      window.SekineApp.vibrate(14);
      render();
      window.SekineApp.showToast('“' + name + '” nafile listesine eklendi');
    });
  }

  return {
    init,
    render,
    setDate
  };
})();
