/**
 * SEKÎNE — Zikir & İbadet Çizelgeleri, Haftalık Matris, Aylık Isı Haritası ve JSON Yedekleme
 */
window.SekineChartsView = (function () {
  'use strict';

  const now = new Date();
  let matrixMode = 'weekly'; // 'weekly' | 'monthly'
  let heatmapYear = now.getFullYear();
  let heatmapMonth = now.getMonth(); // 0..11
  let selectedHeatmapDate = window.SekineStorage.getTodayKey();

  const MONTH_NAMES = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  const SHORT_DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function compactNum(n) {
    if (n >= 10000) return (n / 1000).toFixed(1).replace('.0', '') + 'b';
    return String(n);
  }

  function renderKpis() {
    const todayKey = window.SekineStorage.getTodayKey();
    const todayDhikr = window.SekineStorage.getDayTotalDhikr(todayKey);
    const allDhikr = window.SekineStorage.getAllTimeTotalDhikr();
    const weekPrayer = window.SekineStorage.getWeeklyPrayerAverage();
    const streak = window.SekineStorage.getWorshipStreak();

    document.getElementById('kpi-today-dhikr').textContent = window.SekineApp.formatNumber(todayDhikr);
    document.getElementById('kpi-all-dhikr').textContent = window.SekineApp.formatNumber(allDhikr);
    document.getElementById('kpi-week-prayer').textContent = '%' + weekPrayer;
    document.getElementById('kpi-streak').textContent = streak + ' gün';
  }

  function renderAllDhikrsTable() {
    const container = document.getElementById('charts-dhikr-list');
    const dhikrs = window.SekineStorage.getDhikrs();
    const todayKey = window.SekineStorage.getTodayKey();

    document.getElementById('charts-dhikr-count').textContent = dhikrs.length + ' zikir';

    container.innerHTML = dhikrs
      .map((d) => {
        const todayCount = window.SekineStorage.getDhikrCountForDate(d.id, todayKey);
        const totalCount = window.SekineStorage.getDhikrGrandTotal(d.id);
        const target = d.target || 0;
        const pct =
          target > 0
            ? Math.min(100, Math.round((todayCount / target) * 100))
            : todayCount > 0
              ? 100
              : 0;
        const targetLabel = target > 0 ? 'Hedef ' + window.SekineApp.formatNumber(target) : 'Limitsiz';

        return (
          '<button type="button" class="dhikr-summary-row" data-jump-dhikr="' + d.id + '">' +
            '<span class="dsr-main">' +
              '<span class="dsr-name-row">' +
                '<span class="dsr-name">' + escapeHtml(d.name) + '</span>' +
                '<span class="dsr-target">' + targetLabel + '</span>' +
              '</span>' +
              '<span class="dsr-bar-track">' +
                '<span class="dsr-bar-fill" style="width:' + pct + '%"></span>' +
              '</span>' +
            '</span>' +
            '<span class="dsr-num">' + window.SekineApp.formatNumber(todayCount) + '</span>' +
            '<span class="dsr-num dsr-num--total">' + window.SekineApp.formatNumber(totalCount) + '</span>' +
          '</button>'
        );
      })
      .join('');
  }

  function renderWeeklyMatrix() {
    const grid = document.getElementById('weekly-matrix-grid');
    const todayKey = window.SekineStorage.getTodayKey();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const key = window.SekineStorage.shiftDateKey(todayKey, -i);
      const dt = window.SekineStorage.fromDateKey(key);
      days.push({
        key,
        dayName: SHORT_DAYS[dt.getDay()],
        dayNum: dt.getDate(),
        isToday: key === todayKey
      });
    }

    let html = '<div class="wm-head"></div>';
    days.forEach((d) => {
      html +=
        '<div class="wm-head' + (d.isToday ? ' is-today' : '') + '">' +
          '<span class="wm-head-day">' + d.dayName + '</span>' +
          '<span>' + d.dayNum + '</span>' +
        '</div>';
    });

    // 5 Farz + Vitir rows
    window.SekineData.FARD_PRAYERS.forEach((p) => {
      html += '<div class="wm-row-label">' + escapeHtml(p.name) + '</div>';
      days.forEach((d) => {
        const rec = window.SekineStorage.getDayPrayers(d.key);
        const done = Boolean(rec.fard[p.id]);
        html +=
          '<div class="wm-cell">' +
            '<span class="wm-dot' + (done ? ' done' : '') + '" title="' + d.key + ' ' + p.name + '">' +
              (done ? '✓' : '') +
            '</span>' +
          '</div>';
      });
    });

    // Nafile row
    html += '<div class="wm-row-label">Nafile</div>';
    days.forEach((d) => {
      const stats = window.SekineStorage.getDayPrayerStats(d.key);
      const count = stats.completedNafile;
      html +=
        '<div class="wm-cell">' +
          '<span class="wm-dot' + (count > 0 ? ' done-gold' : '') + '" title="' + d.key + ' Nafile: ' + count + '">' +
            (count > 0 ? count : '') +
          '</span>' +
        '</div>';
    });

    // Kur'an row
    html += '<div class="wm-row-label">Kur’an</div>';
    days.forEach((d) => {
      const qStats = window.SekineStorage.getDayQuranStats(d.key);
      const hasQ = qStats.hasActivity;
      const badge = qStats.juzCount > 0 ? qStats.juzCount + 'C' : (qStats.dailyCompleted + qStats.surahCount > 0 ? '✓' : (qStats.pages > 0 ? '✓' : ''));
      html +=
        '<div class="wm-cell">' +
          '<span class="wm-dot' + (hasQ ? ' done' : '') + '" title="' + d.key + ' Kur’an">' +
            badge +
          '</span>' +
        '</div>';
    });

    // Dhikr row
    html += '<div class="wm-row-label">Zikir</div>';
    days.forEach((d) => {
      const total = window.SekineStorage.getDayTotalDhikr(d.key);
      html +=
        '<div class="wm-cell">' +
          '<span class="wm-dhikr-val' + (total > 0 ? ' has-val' : '') + '">' +
            (total > 0 ? compactNum(total) : '—') +
          '</span>' +
        '</div>';
    });

    grid.innerHTML = html;
  }

  function renderHeatmapDayDetail(dateKey) {
    const detailEl = document.getElementById('heatmap-day-detail');
    const d = window.SekineStorage.fromDateKey(dateKey);
    const label = new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long'
    }).format(d);

    const stats = window.SekineStorage.getDayPrayerStats(dateKey);
    const qStats = window.SekineStorage.getDayQuranStats(dateKey);
    const dhikrTotal = window.SekineStorage.getDayTotalDhikr(dateKey);
    const qSummaryParts = [];
    if (qStats.dailyCompleted + qStats.surahCount > 0) qSummaryParts.push((qStats.dailyCompleted + qStats.surahCount) + ' sure');
    if (qStats.juzCount > 0) qSummaryParts.push(qStats.juzCount + ' cüz');
    if (qStats.pages > 0) qSummaryParts.push(qStats.pages + ' sayfa');
    const qText = qSummaryParts.length ? qSummaryParts.join(', ') : '—';

    detailEl.innerHTML =
      '<div class="heatmap-detail-row">' +
        '<div>' +
          '<strong>' + escapeHtml(label) + '</strong><br>' +
          'Namaz: <strong>' + stats.completedVakit + '/' + stats.totalVakit + '</strong> (%' + stats.percent + ') • ' +
          'Nafile: <strong>' + stats.completedNafile + '</strong> • ' +
          'Kur’an: <strong>' + qText + '</strong> • ' +
          'Zikir: <strong>' + window.SekineApp.formatNumber(dhikrTotal) + '</strong>' +
        '</div>' +
        '<div class="quick-preset-row">' +
          '<button type="button" class="heatmap-jump-btn" data-open-prayer-date="' + dateKey + '">Namazlarda Aç ›</button>' +
          '<button type="button" class="heatmap-jump-btn" data-open-quran-date="' + dateKey + '">Kur’an’da Aç ›</button>' +
        '</div>' +
      '</div>';
  }

  function renderMonthlyHeatmap() {
    document.getElementById('heatmap-month-title').textContent =
      MONTH_NAMES[heatmapMonth] + ' ' + heatmapYear;

    const grid = document.getElementById('monthly-heatmap-grid');
    const firstDay = new Date(heatmapYear, heatmapMonth, 1);
    const daysInMonth = new Date(heatmapYear, heatmapMonth + 1, 0).getDate();
    // Pazartesi = 0 ... Pazar = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const todayKey = window.SekineStorage.getTodayKey();

    let html = '';
    for (let i = 0; i < startOffset; i++) {
      html += '<div class="heat-cell empty" aria-hidden="true"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(heatmapYear, heatmapMonth, day, 12, 0, 0);
      const key = window.SekineStorage.toDateKey(dt);
      const lvl = window.SekineStorage.getDayIntensityLevel(key);
      const classes = ['heat-cell', 'lvl-' + lvl];
      if (key === todayKey) classes.push('is-today');
      if (key === selectedHeatmapDate) classes.push('selected');

      html +=
        '<button type="button" class="' + classes.join(' ') + '" data-heat-date="' + key + '" ' +
        'aria-label="' + day + ' ' + MONTH_NAMES[heatmapMonth] + '">' +
          day +
        '</button>';
    }

    grid.innerHTML = html;
    renderHeatmapDayDetail(selectedHeatmapDate);
  }

  function renderMatrixSection() {
    const weeklyPanel = document.getElementById('matrix-weekly-panel');
    const monthlyPanel = document.getElementById('matrix-monthly-panel');
    const btnWeekly = document.getElementById('btn-matrix-weekly');
    const btnMonthly = document.getElementById('btn-matrix-monthly');

    const isWeekly = matrixMode === 'weekly';
    weeklyPanel.classList.toggle('hidden', !isWeekly);
    monthlyPanel.classList.toggle('hidden', isWeekly);
    btnWeekly.classList.toggle('active', isWeekly);
    btnMonthly.classList.toggle('active', !isWeekly);
    btnWeekly.setAttribute('aria-selected', String(isWeekly));
    btnMonthly.setAttribute('aria-selected', String(!isWeekly));

    if (isWeekly) {
      renderWeeklyMatrix();
    } else {
      renderMonthlyHeatmap();
    }
  }

  function render() {
    renderKpis();
    renderAllDhikrsTable();
    renderMatrixSection();
  }

  function exportJsonBackup() {
    const payload = window.SekineStorage.exportBackupObject();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sekine-yedek-' + window.SekineStorage.getTodayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    window.SekineApp.vibrate(14);
    window.SekineApp.showToast('JSON yedeği indirildi');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = window.SekineStorage.inspectBackupPayload(String(reader.result || ''));
        const s = result.summary;
        window.SekineApp.confirmAction({
          title: 'Yedeği Geri Yükle',
          message:
            'Bu yedekte ' + s.prayerDays + ' günlük namaz, ' + (s.quranDays || 0) +
            ' günlük Kur’an, ' + s.dhikrDays + ' günlük zikir kaydı ve toplam ' +
            window.SekineApp.formatNumber(s.totalDhikrs) +
            ' zikir bulunuyor. Mevcut verileriniz bu yedekle değiştirilsin mi?',
          okText: 'Geri Yükle',
          danger: false,
          onConfirm: () => {
            window.SekineStorage.applyImportedState(result.sanitized);
            window.SekineApp.syncSettingsUI();
            window.SekineApp.renderAllViews();
            window.SekineApp.showToast('Yedek başarıyla geri yüklendi');
          }
        });
      } catch (err) {
        window.SekineApp.showToast(err.message || 'Yedek dosyası okunamadı');
      }
    };
    reader.onerror = () => {
      window.SekineApp.showToast('Dosya okunurken bir hata oluştu');
    };
    reader.readAsText(file, 'utf-8');
  }

  function init() {
    // Jump to Dhikr from summary table
    document.getElementById('charts-dhikr-list').addEventListener('click', (e) => {
      const row = e.target.closest('[data-jump-dhikr]');
      if (!row) return;
      const id = row.dataset.jumpDhikr;
      window.SekineApp.vibrate(10);
      window.SekineDhikrView.selectDhikrAndRender(id);
      window.SekineApp.switchTab('dhikr');
    });

    // Weekly / Monthly matrix switch
    document.getElementById('btn-matrix-weekly').addEventListener('click', () => {
      matrixMode = 'weekly';
      window.SekineApp.vibrate(8);
      renderMatrixSection();
    });

    document.getElementById('btn-matrix-monthly').addEventListener('click', () => {
      matrixMode = 'monthly';
      window.SekineApp.vibrate(8);
      renderMatrixSection();
    });

    // Month navigation
    document.getElementById('btn-month-prev').addEventListener('click', () => {
      heatmapMonth -= 1;
      if (heatmapMonth < 0) {
        heatmapMonth = 11;
        heatmapYear -= 1;
      }
      window.SekineApp.vibrate(8);
      renderMonthlyHeatmap();
    });

    document.getElementById('btn-month-next').addEventListener('click', () => {
      heatmapMonth += 1;
      if (heatmapMonth > 11) {
        heatmapMonth = 0;
        heatmapYear += 1;
      }
      window.SekineApp.vibrate(8);
      renderMonthlyHeatmap();
    });

    // Day cell click in monthly heatmap
    document.getElementById('monthly-heatmap-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-heat-date]');
      if (!cell) return;
      selectedHeatmapDate = cell.dataset.heatDate;
      window.SekineApp.vibrate(8);
      renderMonthlyHeatmap();
    });

    // Jump from selected heatmap day to Prayers or Quran view for that date
    document.getElementById('heatmap-day-detail').addEventListener('click', (e) => {
      const pBtn = e.target.closest('[data-open-prayer-date]');
      if (pBtn) {
        window.SekineApp.vibrate(10);
        window.SekinePrayersView.setDate(pBtn.dataset.openPrayerDate);
        window.SekineApp.switchTab('prayers');
        return;
      }
      const qBtn = e.target.closest('[data-open-quran-date]');
      if (qBtn) {
        window.SekineApp.vibrate(10);
        window.SekineQuranView.setDate(qBtn.dataset.openQuranDate);
        window.SekineApp.switchTab('quran');
      }
    });

    // JSON Export
    document.getElementById('btn-export-json').addEventListener('click', exportJsonBackup);

    // JSON Import
    const importInput = document.getElementById('input-import-json');
    importInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportFile(file);
      importInput.value = '';
    });

    // Clear all data
    document.getElementById('btn-clear-all-data').addEventListener('click', () => {
      window.SekineApp.confirmAction({
        title: 'Tüm Verileri Sıfırla',
        message:
          'Tüm namaz kayıtlarınız, zikir sayılarınız ve özel eklediğiniz ibadetler kalıcı olarak silinecektir. Devam etmeden önce JSON yedeği almanız önerilir.',
        okText: 'Tümünü Sil',
        danger: true,
        onConfirm: () => {
          window.SekineStorage.clearAllData();
          window.SekineApp.renderAllViews();
          window.SekineApp.showToast('Tüm veriler sıfırlandı');
        }
      });
    });
  }

  return {
    init,
    render
  };
})();
