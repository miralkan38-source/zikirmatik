/**
 * SEKÎNE — Ana Sayfa (Günün Ayeti, Günün Hadisi ve Günlük Özet)
 */
window.SekineHomeView = (function () {
  'use strict';

  let dayOffset = 0;

  function getGreetingByHour() {
    const h = new Date().getHours();
    if (h >= 4 && h < 12) return 'Sabahınız Hayırlı Olsun';
    if (h >= 12 && h < 17) return 'Hayırlı Günler';
    if (h >= 17 && h < 22) return 'Hayırlı Akşamlar';
    return 'Hayırlı Geceler';
  }

  function getHijriDateLabel(date) {
    try {
      const fmt = new Intl.DateTimeFormat('tr-TR-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const text = fmt.format(date);
      if (text && !/invalid/i.test(text)) {
        return text.replace(/\s*AH$/i, '').trim();
      }
    } catch (_) {
      // Fallback
    }
    return 'Hicrî Takvim';
  }

  function getWisdomEntry() {
    const list = window.SekineData.DAILY_WISDOM;
    const baseIdx = (window.SekineStorage.getDayOfYear(new Date()) - 1) % list.length;
    const idx = ((baseIdx + dayOffset) % list.length + list.length) % list.length;
    return { entry: list[idx], index: idx, total: list.length };
  }

  function formatAyahShare(entry) {
    return (
      '“' + entry.ayah.text + '”\n\n' +
      '— ' + entry.ayah.ref + '\n' +
      '(Diyanet İşleri Başkanlığı Meali • kuran.diyanet.gov.tr)'
    );
  }

  function formatHadithShare(entry) {
    return (
      '“' + entry.hadith.text + '”\n\n' +
      '— ' + entry.hadith.ref + '\n' +
      '(' + entry.hadith.book + ')'
    );
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => window.SekineApp.showToast(successMsg || 'Panoya kopyalandı'),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      window.SekineApp.showToast(successMsg || 'Panoya kopyalandı');
    } catch (_) {
      window.SekineApp.showToast('Kopyalama desteklenmiyor');
    }
  }

  function shareContent(title, text) {
    if (navigator.share) {
      navigator
        .share({ title, text })
        .catch((err) => {
          if (err && err.name !== 'AbortError') {
            copyToClipboard(text, 'Paylaşım metni kopyalandı');
          }
        });
    } else {
      copyToClipboard(text, 'Paylaşım metni panoya kopyalandı');
    }
  }

  function render() {
    const todayKey = window.SekineStorage.getTodayKey();
    const pStats = window.SekineStorage.getDayPrayerStats(todayKey);
    const todayDhikr = window.SekineStorage.getDayTotalDhikr(todayKey);
    const activeDhikr = window.SekineStorage.getActiveDhikr();

    document.getElementById('home-greeting').textContent = getGreetingByHour();
    document.getElementById('home-hijri-badge').textContent = getHijriDateLabel(new Date());

    document.getElementById('home-prayer-summary').textContent =
      pStats.completedVakit + ' / ' + pStats.totalVakit;
    document.getElementById('home-prayer-pct').textContent = '%' + pStats.percent;
    document.getElementById('home-prayer-bar').style.width = pStats.percent + '%';

    document.getElementById('home-dhikr-summary').textContent =
      window.SekineApp.formatNumber(todayDhikr);
    document.getElementById('home-active-dhikr-name').textContent =
      'Aktif: ' + activeDhikr.name;

    const { entry } = getWisdomEntry();
    const dayLabel = document.getElementById('wisdom-day-label');
    const todayBtn = document.getElementById('btn-wisdom-today');

    if (dayOffset === 0) {
      dayLabel.textContent = 'Günün Ayeti ve Hadisi';
      todayBtn.classList.add('hidden');
    } else {
      dayLabel.textContent = 'Gün ' + entry.day + ' / 31 • ' + entry.theme;
      todayBtn.classList.remove('hidden');
    }

    document.getElementById('ayah-theme').textContent = entry.theme;
    document.getElementById('ayah-text').textContent = '“' + entry.ayah.text + '”';
    document.getElementById('ayah-ref').textContent = entry.ayah.ref;

    document.getElementById('hadith-theme').textContent = entry.theme;
    document.getElementById('hadith-text').textContent = '“' + entry.hadith.text + '”';
    document.getElementById('hadith-ref').textContent = entry.hadith.ref;
    document.getElementById('hadith-book').textContent = entry.hadith.book;
  }

  function init() {
    document.getElementById('home-jump-prayers').addEventListener('click', () => {
      window.SekineApp.vibrate(10);
      window.SekineApp.switchTab('prayers');
    });

    document.getElementById('home-jump-dhikr').addEventListener('click', () => {
      window.SekineApp.vibrate(10);
      window.SekineApp.switchTab('dhikr');
    });

    document.getElementById('btn-wisdom-prev').addEventListener('click', () => {
      dayOffset -= 1;
      window.SekineApp.vibrate(8);
      render();
    });

    document.getElementById('btn-wisdom-next').addEventListener('click', () => {
      dayOffset += 1;
      window.SekineApp.vibrate(8);
      render();
    });

    document.getElementById('btn-wisdom-today').addEventListener('click', () => {
      dayOffset = 0;
      window.SekineApp.vibrate(8);
      render();
    });

    document.getElementById('btn-copy-ayah').addEventListener('click', () => {
      const { entry } = getWisdomEntry();
      window.SekineApp.vibrate(12);
      copyToClipboard(formatAyahShare(entry), 'Günün ayeti kopyalandı');
    });

    document.getElementById('btn-share-ayah').addEventListener('click', () => {
      const { entry } = getWisdomEntry();
      window.SekineApp.vibrate(12);
      shareContent('Günün Ayeti — ' + entry.ayah.ref, formatAyahShare(entry));
    });

    document.getElementById('btn-copy-hadith').addEventListener('click', () => {
      const { entry } = getWisdomEntry();
      window.SekineApp.vibrate(12);
      copyToClipboard(formatHadithShare(entry), 'Günün hadisi kopyalandı');
    });

    document.getElementById('btn-share-hadith').addEventListener('click', () => {
      const { entry } = getWisdomEntry();
      window.SekineApp.vibrate(12);
      shareContent('Günün Hadisi — ' + entry.hadith.ref, formatHadithShare(entry));
    });

    document.getElementById('btn-share-both').addEventListener('click', () => {
      const { entry } = getWisdomEntry();
      window.SekineApp.vibrate(12);
      const combined =
        'GÜNÜN AYETİ\n' +
        formatAyahShare(entry) +
        '\n\nGÜNÜN HADİSİ\n' +
        formatHadithShare(entry);
      shareContent('Günün Ayeti ve Hadisi — Sekîne', combined);
    });
  }

  return {
    init,
    render,
    getHijriDateLabel
  };
})();
