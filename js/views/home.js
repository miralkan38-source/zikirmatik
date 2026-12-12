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

  const HIJRI_MONTHS_TR = [
    'Muharrem',
    'Safer',
    'Rebîülevvel',
    'Rebîülâhir',
    'Cemâziyelevvel',
    'Cemâziyelâhir',
    'Recep',
    'Şaban',
    'Ramazan',
    'Şevval',
    'Zilkade',
    'Zilhicce'
  ];

  function computeHijriKuwaiti(date) {
    let day = date.getDate();
    let m = date.getMonth() + 1;
    let y = date.getFullYear();
    if (m < 3) {
      y -= 1;
      m += 12;
    }
    const a = Math.floor(y / 100);
    let b = 2 - a + Math.floor(a / 4);
    if (y < 1583) b = 0;
    if (y === 1582) {
      if (m > 10) b = -10;
      if (m === 10) {
        b = 0;
        if (day > 4) b = -10;
      }
    }
    const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
    const iyear = 10631 / 30;
    const epochastro = 1948084;
    const shift1 = 8.01 / 60;
    let z = jd - epochastro;
    const cyc = Math.floor(z / 10631);
    z -= 10631 * cyc;
    const j = Math.floor((z - shift1) / iyear);
    const iy = 30 * cyc + j;
    z -= Math.floor(j * iyear + shift1);
    let im = Math.floor((z + 28.5001) / 29.5);
    if (im === 13) im = 12;
    const id = z - Math.floor(29.5001 * im - 29);
    return { day: id, month: im, year: iy };
  }

  /**
   * Android Chrome / WebView ICU hatasını ("MÖ 3 Temmuz 1448") tamamen aşar:
   * Yalnızca Latin rakamlı sayısal gün/ay/yıl okur, matematiksel Hicrî yılla
   * doğrular ve Türkçe Hicrî ay isimlerini doğrudan kendi tablosundan eşler.
   */
  function getHijriDateLabel(date) {
    const targetDate = date instanceof Date ? date : new Date();
    const mathHijri = computeHijriKuwaiti(targetDate);
    const calendars = ['islamic-umalqura', 'islamic-civil', 'islamic-tbla'];

    for (let i = 0; i < calendars.length; i++) {
      try {
        const fmt = new Intl.DateTimeFormat('en-US-u-ca-' + calendars[i] + '-nu-latn', {
          day: 'numeric',
          month: 'numeric',
          year: 'numeric'
        });
        const resolvedCal = fmt.resolvedOptions && fmt.resolvedOptions().calendar;
        if (resolvedCal && !String(resolvedCal).startsWith('islamic')) continue;

        const parts = fmt.formatToParts(targetDate);
        let hDay = 0;
        let hMonth = 0;
        let hYear = 0;
        for (let p = 0; p < parts.length; p++) {
          if (parts[p].type === 'day') hDay = parseInt(parts[p].value, 10);
          if (parts[p].type === 'month') hMonth = parseInt(parts[p].value, 10);
          if (parts[p].type === 'year') hYear = parseInt(parts[p].value, 10);
        }

        const yearMatchesMath = Math.abs(hYear - mathHijri.year) <= 1;
        if (yearMatchesMath && hMonth >= 1 && hMonth <= 12 && hDay >= 1 && hDay <= 30) {
          return hDay + ' ' + HIJRI_MONTHS_TR[hMonth - 1] + ' ' + hYear;
        }
      } catch (_) {
        // Sonraki takvim veya matematiksel yedek
      }
    }

    if (mathHijri.month >= 1 && mathHijri.month <= 12) {
      return mathHijri.day + ' ' + HIJRI_MONTHS_TR[mathHijri.month - 1] + ' ' + mathHijri.year;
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
    const qStats = window.SekineStorage.getDayQuranStats(todayKey);
    const hatim = window.SekineStorage.getQuranHatimStatus();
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

    const qParts = [];
    const totalSurahsToday = qStats.dailyCompleted + qStats.surahCount;
    if (totalSurahsToday > 0) qParts.push(totalSurahsToday + ' Sure');
    if (qStats.juzCount > 0) qParts.push(qStats.juzCount + ' Cüz');
    if (qStats.pages > 0) qParts.push(qStats.pages + ' Sayfa');
    document.getElementById('home-quran-summary').textContent =
      qParts.length ? qParts.join(' • ') : '0 Sure';
    document.getElementById('home-quran-hatim').textContent =
      'Hatim: ' + hatim.doneCount + ' / 30 Cüz';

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

    document.getElementById('home-jump-quran').addEventListener('click', () => {
      window.SekineApp.vibrate(10);
      window.SekineApp.switchTab('quran');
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
