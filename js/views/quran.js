/**
 * SEKÎNE — Kur'an Takibi (Günlük Sureler, 30 Cüz Hatim & 114 Sure Seçimi)
 */
window.SekineQuranView = (function () {
  'use strict';

  const RING_CIRCUMFERENCE = 2 * Math.PI * 36; // 226.195
  let selectedDateKey = window.SekineStorage.getTodayKey();
  let trackMode = 'juz'; // 'juz' | 'surah'
  let surahFilter = 'all'; // 'all' | 'day' | 'read'
  let surahQuery = '';

  const BOOK_ICON =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v15a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 16V5.5z"/>' +
      '<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v15a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 16V5.5z"/>' +
    '</svg>';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeTr(str) {
    return String(str || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/[âáà]/g, 'a')
      .replace(/[îíìı]/g, 'i')
      .replace(/[ûúùü]/g, 'u')
      .replace(/[ö]/g, 'o')
      .replace(/[ç]/g, 'c')
      .replace(/[ğ]/g, 'g')
      .replace(/[ş]/g, 's')
      .replace(/[’‘'`\-]/g, '');
  }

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

  function setDate(dateKey) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    selectedDateKey = dateKey;
    render();
  }

  function renderDateBar() {
    const today = window.SekineStorage.getTodayKey();
    const yesterday = window.SekineStorage.shiftDateKey(today, -1);
    const tomorrow = window.SekineStorage.shiftDateKey(today, 1);

    document.getElementById('q-pill-yesterday').classList.toggle('active', selectedDateKey === yesterday);
    document.getElementById('q-pill-today').classList.toggle('active', selectedDateKey === today);
    document.getElementById('q-pill-tomorrow').classList.toggle('active', selectedDateKey === tomorrow);

    document.getElementById('quran-date-display').textContent = formatDisplayDate(selectedDateKey);
    document.getElementById('quran-date-input').value = selectedDateKey;
  }

  function renderSummary() {
    const stats = window.SekineStorage.getDayQuranStats(selectedDateKey);
    const hatim = window.SekineStorage.getQuranHatimStatus();

    // Günlük yüzde: günlük surelerin tamamlanması (veya cüz/sure okunduysa en azından ilerleme)
    const pct = stats.dailyPercent;
    const offset = RING_CIRCUMFERENCE * (1 - pct / 100);
    const ringEl = document.getElementById('quran-ring-circle');

    ringEl.style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(3);
    ringEl.style.strokeDashoffset = offset.toFixed(3);
    ringEl.classList.toggle('complete', pct === 100 || stats.juzCount > 0);

    document.getElementById('quran-pct-label').textContent = '%' + pct;
    document.getElementById('quran-hatim-badge').textContent =
      'Hatim: ' + hatim.doneCount + '/30 Cüz' +
      (hatim.completedHatims > 0 ? ' • ' + hatim.completedHatims + ' Hatim' : '');

    const parts = [];
    const totalSurahsToday = stats.dailyCompleted + stats.surahCount;
    if (totalSurahsToday > 0) parts.push(totalSurahsToday + ' Sure');
    if (stats.juzCount > 0) parts.push(stats.juzCount + ' Cüz');
    if (stats.pages > 0) parts.push(stats.pages + ' Sayfa');
    document.getElementById('quran-day-badge').textContent =
      parts.length ? 'Seçili Gün: ' + parts.join(' • ') : 'Henüz işaretlenmedi';

    const titleEl = document.getElementById('quran-status-title');
    const subEl = document.getElementById('quran-status-sub');

    if (pct === 100 && stats.dailyTotal > 0) {
      titleEl.textContent = 'Maşallah, Günlük Sureler Tamam!';
      subEl.textContent = 'Bu günün tüm günlük sure ve virdleri okundu.';
    } else if (stats.hasActivity) {
      titleEl.textContent = 'Bereketli Okumalar';
      subEl.textContent =
        'Günlük listeden ' + stats.dailyCompleted + '/' + stats.dailyTotal + ' tamamlandı.';
    } else {
      titleEl.textContent = 'Günlük Kur’an Takibi';
      subEl.textContent = 'Günlük surelerinizi, cüz veya 114 sureden okuduklarınızı işaretleyin.';
    }
  }

  function renderDailyList() {
    const container = document.getElementById('quran-daily-list');
    const dayData = window.SekineStorage.getDayQuran(selectedDateKey);
    const items = window.SekineStorage.getAllQuranDailyItems();

    container.innerHTML = items
      .map((item) => {
        const checked = Boolean(dayData.daily[item.id]);
        const delBtn = !item.isDefault
          ? '<button type="button" class="nafile-del-btn" data-delete-qdaily="' + item.id + '" aria-label="' + escapeHtml(item.name) + ' sil" title="Özel okumayı sil">' +
              '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>' +
              '</svg>' +
            '</button>'
          : '';

        return (
          '<div class="prayer-row' + (checked ? ' checked' : '') + '" role="button" tabindex="0" ' +
          'data-qdaily-id="' + item.id + '" aria-pressed="' + checked + '">' +
            '<span class="prayer-row-icon" aria-hidden="true">' + BOOK_ICON + '</span>' +
            '<span class="prayer-row-body">' +
              '<span class="prayer-row-top">' +
                '<span class="prayer-row-name">' + escapeHtml(item.name) + '</span>' +
                (!item.isDefault ? '<span class="prayer-row-tag">Özel</span>' : '') +
              '</span>' +
              '<span class="prayer-row-desc">' + escapeHtml(item.desc) + '</span>' +
            '</span>' +
            '<span class="prayer-row-right">' +
              delBtn +
              '<span class="check-box" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>' +
              '</span>' +
            '</span>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderJuzPanel() {
    const dayData = window.SekineStorage.getDayQuran(selectedDateKey);
    const hatim = window.SekineStorage.getQuranHatimStatus();

    document.getElementById('quran-hatim-progress-text').textContent =
      'Hatim: ' + hatim.doneCount + ' / 30 Cüz (%' + hatim.percent + ')';
    document.getElementById('quran-hatim-count-text').textContent =
      hatim.completedHatims > 0 ? 'Tamamlanan Hatim: ' + hatim.completedHatims : '';
    document.getElementById('quran-hatim-bar').style.width = hatim.percent + '%';

    const newHatimBtn = document.getElementById('btn-quran-new-hatim');
    newHatimBtn.classList.toggle('hidden', hatim.doneCount === 0);
    newHatimBtn.textContent = hatim.doneCount === 30 ? 'Hatmi Tamamla ✓' : 'Yeni Hatim';

    const grid = document.getElementById('quran-juz-grid');
    grid.innerHTML = window.SekineData.QURAN_JUZ_LIST.map((j) => {
      const key = String(j.no);
      const isDayDone = Boolean(dayData.juz[key]);
      const isInHatim = Boolean(hatim.completedJuz[key]);
      const cls = ['juz-cell'];
      if (isDayDone) cls.push('day-done');
      else if (isInHatim) cls.push('in-hatim');

      return (
        '<button type="button" class="' + cls.join(' ') + '" data-juz-no="' + j.no + '" ' +
        'title="' + j.no + '. Cüz (' + j.start + ' • ' + j.range + ')" aria-pressed="' + isDayDone + '">' +
          ((isDayDone || isInHatim) ? '<span class="juz-check-dot" aria-hidden="true">✓</span>' : '') +
          '<span class="juz-num">' + j.no + '. Cüz</span>' +
          '<span class="juz-range">' + j.range + '</span>' +
        '</button>'
      );
    }).join('');

    document.getElementById('quran-pages-val').textContent = (dayData.pages || 0) + ' sayfa';
  }

  function renderSurahPanel() {
    const dayData = window.SekineStorage.getDayQuran(selectedDateKey);
    const readMap = window.SekineStorage.getAllTimeReadSurahsMap();
    const dailyItems = window.SekineStorage.getAllQuranDailyItems();
    const pinnedSurahNos = new Set(dailyItems.map((i) => i.surahNo).filter(Boolean));

    const dayCount = Object.keys(dayData.surahs).length;
    const readCount = Object.keys(readMap).length;

    document.getElementById('filter-surah-all').textContent = 'Tümü (114)';
    document.getElementById('filter-surah-day').textContent = 'Seçili Gün (' + dayCount + ')';
    document.getElementById('filter-surah-read').textContent = 'Okunanlar (' + readCount + ')';

    document.querySelectorAll('.surah-filter-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.surahFilter === surahFilter);
    });

    const normQ = normalizeTr(surahQuery.trim());
    const filtered = window.SekineData.QURAN_SURAHS.filter((s) => {
      const key = String(s.no);
      if (surahFilter === 'day' && !dayData.surahs[key]) return false;
      if (surahFilter === 'read' && !readMap[key]) return false;
      if (normQ) {
        const hay = normalizeTr(s.name) + ' ' + s.no;
        if (!hay.includes(normQ)) return false;
      }
      return true;
    });

    const listEl = document.getElementById('quran-surah-list');
    if (filtered.length === 0) {
      listEl.innerHTML = '<p class="surah-empty">Aramanıza veya filtrenize uygun sure bulunamadı.</p>';
      return;
    }

    listEl.innerHTML = filtered
      .map((s) => {
        const key = String(s.no);
        const checkedToday = Boolean(dayData.surahs[key]);
        const readEver = Boolean(readMap[key]);
        const isPinned = pinnedSurahNos.has(s.no);

        return (
          '<div class="surah-row' + (checkedToday ? ' checked' : '') + '" role="button" tabindex="0" ' +
          'data-surah-no="' + s.no + '" aria-pressed="' + checkedToday + '">' +
            '<span class="surah-no-badge">' + s.no + '</span>' +
            '<span class="surah-row-body">' +
              '<span class="surah-row-name">' +
                '<span>' + escapeHtml(s.name) + '</span>' +
                (!checkedToday && readEver ? '<span class="surah-read-tag">Okundu</span>' : '') +
              '</span>' +
              '<span class="surah-row-meta">' + s.ayahs + ' Ayet • ' + s.juz + '. Cüz</span>' +
            '</span>' +
            '<span class="prayer-row-right">' +
              '<button type="button" class="surah-pin-btn' + (isPinned ? ' pinned' : '') + '" ' +
              'data-pin-surah="' + s.no + '" aria-label="' + escapeHtml(s.name) + ' suresini günlük listeye ekle" ' +
              'title="' + (isPinned ? 'Günlük listenizde' : 'Günlük listeye ekle') + '">' +
                '<svg viewBox="0 0 24 24" width="15" height="15" fill="' + (isPinned ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                  '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' +
                '</svg>' +
              '</button>' +
              '<span class="check-box" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>' +
              '</span>' +
            '</span>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderModeSection() {
    const isJuz = trackMode === 'juz';
    document.getElementById('quran-juz-panel').classList.toggle('hidden', !isJuz);
    document.getElementById('quran-surah-panel').classList.toggle('hidden', isJuz);

    const btnJuz = document.getElementById('btn-quran-mode-juz');
    const btnSurah = document.getElementById('btn-quran-mode-surah');
    btnJuz.classList.toggle('active', isJuz);
    btnSurah.classList.toggle('active', !isJuz);
    btnJuz.setAttribute('aria-selected', String(isJuz));
    btnSurah.setAttribute('aria-selected', String(!isJuz));

    if (isJuz) {
      renderJuzPanel();
    } else {
      renderSurahPanel();
    }
  }

  function populateSurahSelect() {
    const select = document.getElementById('select-quran-surah');
    if (!select) return;
    const opts = ['<option value="">— Kendim yazacağım —</option>'];
    window.SekineData.QURAN_SURAHS.forEach((s) => {
      opts.push(
        '<option value="' + s.no + '">' + s.no + '. ' + escapeHtml(s.name) + ' Suresi (' + s.ayahs + ' Ayet)</option>'
      );
    });
    select.innerHTML = opts.join('');
  }

  function render() {
    renderDateBar();
    renderSummary();
    renderDailyList();
    renderModeSection();
  }

  function init() {
    populateSurahSelect();

    // Quick date pills
    document.querySelectorAll('.quran-date-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const offset = parseInt(btn.dataset.qOffset, 10) || 0;
        selectedDateKey = window.SekineStorage.shiftDateKey(window.SekineStorage.getTodayKey(), offset);
        window.SekineApp.vibrate(8);
        render();
      });
    });

    // Prev / Next day buttons
    document.getElementById('btn-quran-date-prev').addEventListener('click', () => {
      selectedDateKey = window.SekineStorage.shiftDateKey(selectedDateKey, -1);
      window.SekineApp.vibrate(8);
      render();
    });

    document.getElementById('btn-quran-date-next').addEventListener('click', () => {
      selectedDateKey = window.SekineStorage.shiftDateKey(selectedDateKey, 1);
      window.SekineApp.vibrate(8);
      render();
    });

    document.getElementById('quran-date-input').addEventListener('change', (e) => {
      if (e.target.value) setDate(e.target.value);
    });

    // Toggle Daily Quran Surahs & Delete custom
    const dailyList = document.getElementById('quran-daily-list');
    dailyList.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-qdaily]');
      if (delBtn) {
        e.stopPropagation();
        const id = delBtn.dataset.deleteQdaily;
        const item = window.SekineStorage.getAllQuranDailyItems().find((q) => q.id === id);
        window.SekineApp.confirmAction({
          title: 'Günlük Okumayı Sil',
          message: '“' + (item ? item.name : 'Bu okuma') + '” günlük listenizden kaldırılsın mı?',
          okText: 'Sil',
          danger: true,
          onConfirm: () => {
            window.SekineStorage.deleteCustomQuranDaily(id);
            render();
            window.SekineApp.refreshCrossViews('quran');
            window.SekineApp.showToast('Günlük okuma silindi');
          }
        });
        return;
      }

      const row = e.target.closest('[data-qdaily-id]');
      if (!row) return;
      const checked = window.SekineStorage.toggleQuranDaily(selectedDateKey, row.dataset.qdailyId);
      window.SekineApp.vibrate(checked ? 16 : 9);
      render();
      window.SekineApp.refreshCrossViews('quran');

      if (checked) {
        const stats = window.SekineStorage.getDayQuranStats(selectedDateKey);
        if (stats.dailyPercent === 100 && stats.dailyTotal > 0) {
          window.SekineApp.vibrate([24, 50, 36]);
          window.SekineApp.showToast('Maşallah! Tüm günlük sureler tamamlandı.');
        }
      }
    });

    dailyList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const row = e.target.closest('[data-qdaily-id]');
        if (!row || e.target.closest('[data-delete-qdaily]')) return;
        e.preventDefault();
        window.SekineStorage.toggleQuranDaily(selectedDateKey, row.dataset.qdailyId);
        render();
        window.SekineApp.refreshCrossViews('quran');
      }
    });

    // Open Add Daily Quran Modal
    document.getElementById('btn-open-quran-daily-modal').addEventListener('click', () => {
      document.getElementById('form-quran-daily').reset();
      window.SekineApp.openModal('modal-quran-daily-form');
    });

    document.getElementById('select-quran-surah').addEventListener('change', (e) => {
      const no = parseInt(e.target.value, 10);
      if (!no) return;
      const surah = window.SekineData.QURAN_SURAHS.find((s) => s.no === no);
      if (!surah) return;
      document.getElementById('input-quran-daily-name').value = surah.name + ' Suresi';
      document.getElementById('input-quran-daily-desc').value =
        surah.no + '. Sure • ' + surah.ayahs + ' Ayet • ' + surah.juz + '. Cüz';
    });

    document.getElementById('form-quran-daily').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('input-quran-daily-name').value.trim();
      const desc = document.getElementById('input-quran-daily-desc').value.trim();
      const surahNo = parseInt(document.getElementById('select-quran-surah').value, 10) || null;
      if (!name) return;

      window.SekineStorage.addCustomQuranDaily(name, desc, surahNo);
      window.SekineApp.closeModal('modal-quran-daily-form');
      window.SekineApp.vibrate(14);
      render();
      window.SekineApp.refreshCrossViews('quran');
      window.SekineApp.showToast('“' + name + '” günlük listeye eklendi');
    });

    // Mode switch: Cüz (30) vs Sure (114)
    document.getElementById('btn-quran-mode-juz').addEventListener('click', () => {
      trackMode = 'juz';
      window.SekineApp.vibrate(8);
      renderModeSection();
    });

    document.getElementById('btn-quran-mode-surah').addEventListener('click', () => {
      trackMode = 'surah';
      window.SekineApp.vibrate(8);
      renderModeSection();
    });

    // Juz Grid clicks
    document.getElementById('quran-juz-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-juz-no]');
      if (!cell) return;
      const juzNo = parseInt(cell.dataset.juzNo, 10);
      const checked = window.SekineStorage.toggleQuranJuz(selectedDateKey, juzNo);
      window.SekineApp.vibrate(checked ? 16 : 9);
      render();
      window.SekineApp.refreshCrossViews('quran');

      if (checked) {
        const hatim = window.SekineStorage.getQuranHatimStatus();
        if (hatim.doneCount === 30) {
          window.SekineApp.vibrate([30, 60, 45]);
          window.SekineApp.showToast('Elhamdülillah! 30 cüz tamamlandı — Hatminiz mübarek olsun.');
        } else {
          window.SekineApp.showToast(juzNo + '. Cüz işaretlendi (' + hatim.doneCount + '/30)');
        }
      }
    });

    // New Hatim / Complete Hatim
    document.getElementById('btn-quran-new-hatim').addEventListener('click', () => {
      const hatim = window.SekineStorage.getQuranHatimStatus();
      const isFinished = hatim.doneCount === 30;
      window.SekineApp.confirmAction({
        title: isFinished ? 'Hatmi Tamamla ve Yeni Hatim Başlat' : 'Yeni Hatim Başlat',
        message: isFinished
          ? 'Tebrikler! Tamamlanan hatim sayınız 1 artırılacak ve 30 cüzlük yeni bir hatim takibi açılacaktır. Günlük okuma geçmişiniz korunur.'
          : 'Mevcut hatimdeki ' + hatim.doneCount + ' cüz işareti temizlenip yeni bir 30 cüzlük hatim başlatılsın mı? Günlük geçmişiniz silinmez.',
        okText: isFinished ? 'Tamamla' : 'Yeni Hatim',
        danger: false,
        onConfirm: () => {
          window.SekineStorage.startNewHatim(isFinished);
          render();
          window.SekineApp.refreshCrossViews('quran');
          window.SekineApp.showToast(isFinished ? 'Hatim kaydedildi, yeni hatim başladı!' : 'Yeni hatim başlatıldı');
        }
      });
    });

    // Daily Pages Stepper (-1, +1, +5, +20)
    document.querySelectorAll('[data-page-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = parseInt(btn.dataset.pageDelta, 10);
        const pages = window.SekineStorage.adjustQuranPages(selectedDateKey, delta);
        window.SekineApp.vibrate(10);
        renderSummary();
        document.getElementById('quran-pages-val').textContent = pages + ' sayfa';
        window.SekineApp.refreshCrossViews('quran');
      });
    });

    // 114 Surah search & filters
    document.getElementById('input-surah-search').addEventListener('input', (e) => {
      surahQuery = e.target.value || '';
      renderSurahPanel();
    });

    document.querySelectorAll('.surah-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        surahFilter = btn.dataset.surahFilter || 'all';
        window.SekineApp.vibrate(8);
        renderSurahPanel();
      });
    });

    // 114 Surah list clicks (toggle read on date OR pin to daily list)
    const surahListEl = document.getElementById('quran-surah-list');
    surahListEl.addEventListener('click', (e) => {
      const pinBtn = e.target.closest('[data-pin-surah]');
      if (pinBtn) {
        e.stopPropagation();
        const surahNo = parseInt(pinBtn.dataset.pinSurah, 10);
        const surah = window.SekineData.QURAN_SURAHS.find((s) => s.no === surahNo);
        if (!surah) return;

        const existing = window.SekineStorage.getAllQuranDailyItems().find((i) => i.surahNo === surahNo);
        if (existing) {
          window.SekineApp.showToast(surah.name + ' zaten günlük listenizde');
          return;
        }
        window.SekineStorage.addCustomQuranDaily(
          surah.name + ' Suresi',
          surah.no + '. Sure • ' + surah.ayahs + ' Ayet • ' + surah.juz + '. Cüz',
          surah.no
        );
        window.SekineApp.vibrate(14);
        render();
        window.SekineApp.refreshCrossViews('quran');
        window.SekineApp.showToast(surah.name + ' Suresi günlük listeye eklendi');
        return;
      }

      const row = e.target.closest('[data-surah-no]');
      if (!row) return;
      const surahNo = parseInt(row.dataset.surahNo, 10);
      const checked = window.SekineStorage.toggleQuranSurah(selectedDateKey, surahNo);
      window.SekineApp.vibrate(checked ? 16 : 9);
      render();
      window.SekineApp.refreshCrossViews('quran');
    });

    surahListEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const row = e.target.closest('[data-surah-no]');
        if (!row || e.target.closest('[data-pin-surah]')) return;
        e.preventDefault();
        const surahNo = parseInt(row.dataset.surahNo, 10);
        window.SekineStorage.toggleQuranSurah(selectedDateKey, surahNo);
        render();
        window.SekineApp.refreshCrossViews('quran');
      }
    });
  }

  return {
    init,
    render,
    setDate
  };
})();
