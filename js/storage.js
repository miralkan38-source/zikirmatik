/**
 * SEKÎNE — Tarih Bazlı (YYYY-MM-DD) Yerel Depolama & İstatistik Motoru
 */
window.SekineStorage = (function () {
  'use strict';

  const STORAGE_KEY = 'sekine_app_state_v1';
  const SCHEMA_VERSION = 1;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /**
   * Yerel saat dilimine göre YYYY-MM-DD anahtarı döndürür.
   */
  function toDateKey(date) {
    const d = date instanceof Date ? date : new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /**
   * YYYY-MM-DD anahtarını gün ortasına (12:00) sabitleyerek Date nesnesine çevirir.
   */
  function fromDateKey(key) {
    const parts = String(key).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) {
      return new Date();
    }
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }

  function shiftDateKey(dateKey, deltaDays) {
    const d = fromDateKey(dateKey);
    d.setDate(d.getDate() + deltaDays);
    return toDateKey(d);
  }

  function getTodayKey() {
    return toDateKey(new Date());
  }

  function getDayOfYear(date) {
    const d = date instanceof Date ? date : new Date();
    const start = new Date(d.getFullYear(), 0, 0);
    const diff = d - start + (start.getTimezoneOffset() - d.getTimezoneOffset()) * 60000;
    return Math.floor(diff / 86400000);
  }

  function cloneDefaults(arr) {
    return arr.map((item) => Object.assign({}, item));
  }

  function createDefaultState() {
    return {
      version: SCHEMA_VERSION,
      settings: {
        theme: 'light',
        vibrate: true,
        activeDhikrId: window.SekineData.DEFAULT_DHIKRS[0].id
      },
      customNafiles: [],
      customQuranDaily: [],
      quranHatim: {
        completedJuz: {},
        completedCount: 0
      },
      dhikrs: cloneDefaults(window.SekineData.DEFAULT_DHIKRS),
      prayersByDate: {},
      dhikrByDate: {},
      quranByDate: {},
      externalLogs: []
    };
  }

  let state = loadState();

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    // Settings
    if (raw.settings && typeof raw.settings === 'object') {
      base.settings.theme = raw.settings.theme === 'dark' ? 'dark' : 'light';
      base.settings.vibrate = raw.settings.vibrate !== false;
      if (typeof raw.settings.activeDhikrId === 'string' && raw.settings.activeDhikrId.trim()) {
        base.settings.activeDhikrId = raw.settings.activeDhikrId.trim();
      }
    }

    // Custom Nafiles
    if (Array.isArray(raw.customNafiles)) {
      base.customNafiles = raw.customNafiles
        .filter((n) => n && typeof n.id === 'string' && typeof n.name === 'string' && n.name.trim())
        .map((n) => ({
          id: n.id,
          name: n.name.trim().slice(0, 60),
          desc: typeof n.desc === 'string' ? n.desc.trim().slice(0, 90) : 'Özel nafile ibadet',
          isDefault: false
        }));
    }

    // Custom Quran Daily readings
    if (Array.isArray(raw.customQuranDaily)) {
      base.customQuranDaily = raw.customQuranDaily
        .filter((q) => q && typeof q.id === 'string' && typeof q.name === 'string' && q.name.trim())
        .map((q) => ({
          id: q.id,
          name: q.name.trim().slice(0, 60),
          desc: typeof q.desc === 'string' ? q.desc.trim().slice(0, 90) : 'Özel günlük okuma',
          surahNo: q.surahNo ? parseInt(q.surahNo, 10) || null : null,
          isDefault: false
        }));
    }

    // Quran Hatim progress
    if (raw.quranHatim && typeof raw.quranHatim === 'object') {
      base.quranHatim.completedCount = Math.max(0, parseInt(raw.quranHatim.completedCount, 10) || 0);
      if (raw.quranHatim.completedJuz && typeof raw.quranHatim.completedJuz === 'object') {
        Object.keys(raw.quranHatim.completedJuz).forEach((juzKey) => {
          const num = parseInt(juzKey, 10);
          if (num >= 1 && num <= 30 && raw.quranHatim.completedJuz[juzKey]) {
            base.quranHatim.completedJuz[String(num)] = String(raw.quranHatim.completedJuz[juzKey]);
          }
        });
      }
    }

    // Dhikrs
    if (Array.isArray(raw.dhikrs) && raw.dhikrs.length > 0) {
      base.dhikrs = raw.dhikrs
        .filter((d) => d && typeof d.id === 'string' && typeof d.name === 'string' && d.name.trim())
        .map((d) => ({
          id: d.id,
          name: d.name.trim().slice(0, 60),
          arabic: typeof d.arabic === 'string' ? d.arabic.trim().slice(0, 140) : '',
          reading: typeof d.reading === 'string' ? d.reading.trim().slice(0, 140) : '',
          target: Math.max(0, Math.min(1000000, parseInt(d.target, 10) || 0)),
          isDefault: Boolean(d.isDefault)
        }));
    }

    if (!base.dhikrs.some((d) => d.id === base.settings.activeDhikrId)) {
      base.settings.activeDhikrId = base.dhikrs[0].id;
    }

    // Prayers by date
    if (raw.prayersByDate && typeof raw.prayersByDate === 'object') {
      Object.keys(raw.prayersByDate).forEach((dateKey) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
        const entry = raw.prayersByDate[dateKey];
        if (!entry || typeof entry !== 'object') return;
        const cleanFard = {};
        const cleanNafile = {};
        if (entry.fard && typeof entry.fard === 'object') {
          Object.keys(entry.fard).forEach((k) => {
            if (entry.fard[k]) cleanFard[k] = true;
          });
        }
        if (entry.nafile && typeof entry.nafile === 'object') {
          Object.keys(entry.nafile).forEach((k) => {
            if (entry.nafile[k]) cleanNafile[k] = true;
          });
        }
        if (Object.keys(cleanFard).length || Object.keys(cleanNafile).length) {
          base.prayersByDate[dateKey] = { fard: cleanFard, nafile: cleanNafile };
        }
      });
    }

    // Dhikr counts by date
    if (raw.dhikrByDate && typeof raw.dhikrByDate === 'object') {
      Object.keys(raw.dhikrByDate).forEach((dateKey) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
        const entry = raw.dhikrByDate[dateKey];
        if (!entry || typeof entry !== 'object') return;
        const cleanDay = {};
        Object.keys(entry).forEach((id) => {
          const val = parseInt(entry[id], 10);
          if (val > 0) cleanDay[id] = val;
        });
        if (Object.keys(cleanDay).length) {
          base.dhikrByDate[dateKey] = cleanDay;
        }
      });
    }

    // Quran records by date
    if (raw.quranByDate && typeof raw.quranByDate === 'object') {
      Object.keys(raw.quranByDate).forEach((dateKey) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
        const entry = raw.quranByDate[dateKey];
        if (!entry || typeof entry !== 'object') return;
        const cleanDaily = {};
        const cleanJuz = {};
        const cleanSurahs = {};
        if (entry.daily && typeof entry.daily === 'object') {
          Object.keys(entry.daily).forEach((k) => {
            if (entry.daily[k]) cleanDaily[k] = true;
          });
        }
        if (entry.juz && typeof entry.juz === 'object') {
          Object.keys(entry.juz).forEach((k) => {
            const n = parseInt(k, 10);
            if (n >= 1 && n <= 30 && entry.juz[k]) cleanJuz[String(n)] = true;
          });
        }
        if (entry.surahs && typeof entry.surahs === 'object') {
          Object.keys(entry.surahs).forEach((k) => {
            const n = parseInt(k, 10);
            if (n >= 1 && n <= 114 && entry.surahs[k]) cleanSurahs[String(n)] = true;
          });
        }
        const pages = Math.max(0, Math.min(604, parseInt(entry.pages, 10) || 0));
        if (
          Object.keys(cleanDaily).length ||
          Object.keys(cleanJuz).length ||
          Object.keys(cleanSurahs).length ||
          pages > 0
        ) {
          base.quranByDate[dateKey] = {
            daily: cleanDaily,
            juz: cleanJuz,
            surahs: cleanSurahs,
            pages
          };
        }
      });
    }

    // External logs
    if (Array.isArray(raw.externalLogs)) {
      base.externalLogs = raw.externalLogs.slice(-200);
    }

    return base;
  }

  function loadState() {
    try {
      const rawStr = localStorage.getItem(STORAGE_KEY);
      if (!rawStr) return createDefaultState();
      return sanitizeState(JSON.parse(rawStr));
    } catch (err) {
      console.warn('SekineStorage: Yerel veri okunamadı, varsayılan başlatıldı.', err);
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('SekineStorage: Veri kaydedilemedi.', err);
    }
  }

  // ==================== Settings ====================
  function getSettings() {
    return Object.assign({}, state.settings);
  }

  function updateSettings(partial) {
    Object.assign(state.settings, partial);
    saveState();
    return getSettings();
  }

  // ==================== Prayers ====================
  function getAllNafiles() {
    return window.SekineData.DEFAULT_NAFILES.concat(state.customNafiles);
  }

  function addCustomNafile(name, desc) {
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!cleanName) return null;
    const item = {
      id: 'nafile_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      desc: String(desc || '').trim().slice(0, 90) || 'Özel nafile ibadet',
      isDefault: false
    };
    state.customNafiles.push(item);
    saveState();
    return item;
  }

  function deleteCustomNafile(id) {
    const prevLen = state.customNafiles.length;
    state.customNafiles = state.customNafiles.filter((n) => n.id !== id);
    if (state.customNafiles.length !== prevLen) {
      saveState();
      return true;
    }
    return false;
  }

  function getDayPrayers(dateKey) {
    const entry = state.prayersByDate[dateKey];
    return {
      fard: entry && entry.fard ? Object.assign({}, entry.fard) : {},
      nafile: entry && entry.nafile ? Object.assign({}, entry.nafile) : {}
    };
  }

  function togglePrayer(dateKey, category, prayerId) {
    if (!state.prayersByDate[dateKey]) {
      state.prayersByDate[dateKey] = { fard: {}, nafile: {} };
    }
    const bucket = category === 'nafile' ? state.prayersByDate[dateKey].nafile : state.prayersByDate[dateKey].fard;
    const nextVal = !bucket[prayerId];
    if (nextVal) {
      bucket[prayerId] = true;
    } else {
      delete bucket[prayerId];
    }
    saveState();
    return nextVal;
  }

  function getDayPrayerStats(dateKey) {
    const day = getDayPrayers(dateKey);
    const fardList = window.SekineData.FARD_PRAYERS; // 5 Farz + Vitir = 6
    const totalVakit = fardList.length;
    let completedVakit = 0;
    let completedFiveFard = 0;
    fardList.forEach((p) => {
      if (day.fard[p.id]) {
        completedVakit++;
        if (p.id !== 'vitir') completedFiveFard++;
      }
    });
    const completedNafile = Object.keys(day.nafile).filter((k) => day.nafile[k]).length;
    const percent = Math.round((completedVakit / totalVakit) * 100);
    return {
      completedVakit,
      totalVakit,
      completedFiveFard,
      hasVitir: Boolean(day.fard.vitir),
      completedNafile,
      percent
    };
  }

  // ==================== Dhikrs ====================
  function getDhikrs() {
    return state.dhikrs.map((d) => Object.assign({}, d));
  }

  function getDhikrById(id) {
    return state.dhikrs.find((d) => d.id === id) || state.dhikrs[0];
  }

  function getActiveDhikr() {
    return getDhikrById(state.settings.activeDhikrId);
  }

  function setActiveDhikrId(id) {
    if (state.dhikrs.some((d) => d.id === id)) {
      state.settings.activeDhikrId = id;
      saveState();
    }
    return getActiveDhikr();
  }

  function addDhikr({ name, arabic, reading, target }) {
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!cleanName) return null;
    const item = {
      id: 'dhikr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      arabic: String(arabic || '').trim().slice(0, 140),
      reading: String(reading || '').trim().slice(0, 140),
      target: Math.max(0, Math.min(1000000, parseInt(target, 10) || 0)),
      isDefault: false
    };
    state.dhikrs.push(item);
    state.settings.activeDhikrId = item.id;
    saveState();
    return item;
  }

  function updateDhikr(id, { name, arabic, reading, target }) {
    const idx = state.dhikrs.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!cleanName) return null;
    state.dhikrs[idx] = Object.assign({}, state.dhikrs[idx], {
      name: cleanName,
      arabic: String(arabic || '').trim().slice(0, 140),
      reading: String(reading || '').trim().slice(0, 140),
      target: Math.max(0, Math.min(1000000, parseInt(target, 10) || 0))
    });
    saveState();
    return state.dhikrs[idx];
  }

  function deleteDhikr(id) {
    const target = state.dhikrs.find((d) => d.id === id);
    if (!target || target.isDefault || state.dhikrs.length <= 1) return false;
    state.dhikrs = state.dhikrs.filter((d) => d.id !== id);
    if (state.settings.activeDhikrId === id) {
      state.settings.activeDhikrId = state.dhikrs[0].id;
    }
    saveState();
    return true;
  }

  function getDhikrCountForDate(dhikrId, dateKey) {
    const key = dateKey || getTodayKey();
    return (state.dhikrByDate[key] && state.dhikrByDate[key][dhikrId]) || 0;
  }

  function getDhikrGrandTotal(dhikrId) {
    let total = 0;
    Object.keys(state.dhikrByDate).forEach((dateKey) => {
      const val = state.dhikrByDate[dateKey][dhikrId];
      if (val > 0) total += val;
    });
    return total;
  }

  function adjustDhikrCount(dhikrId, delta, options) {
    const dateKey = (options && options.dateKey) || getTodayKey();
    if (!state.dhikrByDate[dateKey]) {
      state.dhikrByDate[dateKey] = {};
    }
    const prev = state.dhikrByDate[dateKey][dhikrId] || 0;
    const next = Math.max(0, prev + delta);
    if (next === 0) {
      delete state.dhikrByDate[dateKey][dhikrId];
      if (Object.keys(state.dhikrByDate[dateKey]).length === 0) {
        delete state.dhikrByDate[dateKey];
      }
    } else {
      state.dhikrByDate[dateKey][dhikrId] = next;
    }

    if (options && options.isExternal && delta > 0) {
      state.externalLogs.push({
        date: dateKey,
        dhikrId,
        amount: delta,
        ts: Date.now()
      });
      if (state.externalLogs.length > 200) {
        state.externalLogs = state.externalLogs.slice(-200);
      }
    }

    saveState();
    return {
      previous: prev,
      todayCount: next,
      grandTotal: getDhikrGrandTotal(dhikrId)
    };
  }

  function resetTodayDhikr(dhikrId) {
    const today = getTodayKey();
    if (state.dhikrByDate[today] && state.dhikrByDate[today][dhikrId]) {
      delete state.dhikrByDate[today][dhikrId];
      if (Object.keys(state.dhikrByDate[today]).length === 0) {
        delete state.dhikrByDate[today];
      }
      saveState();
    }
    return {
      todayCount: 0,
      grandTotal: getDhikrGrandTotal(dhikrId)
    };
  }

  function getDayTotalDhikr(dateKey) {
    const dayObj = state.dhikrByDate[dateKey];
    if (!dayObj) return 0;
    return Object.keys(dayObj).reduce((sum, id) => sum + (dayObj[id] || 0), 0);
  }

  function getAllTimeTotalDhikr() {
    let total = 0;
    Object.keys(state.dhikrByDate).forEach((dateKey) => {
      total += getDayTotalDhikr(dateKey);
    });
    return total;
  }

  // ==================== Quran (Cüz, Sure & Günlük Okuma) ====================
  function ensureQuranDay(dateKey) {
    if (!state.quranByDate[dateKey]) {
      state.quranByDate[dateKey] = { daily: {}, juz: {}, surahs: {}, pages: 0 };
    }
    return state.quranByDate[dateKey];
  }

  function cleanupQuranDay(dateKey) {
    const rec = state.quranByDate[dateKey];
    if (!rec) return;
    if (
      Object.keys(rec.daily).length === 0 &&
      Object.keys(rec.juz).length === 0 &&
      Object.keys(rec.surahs).length === 0 &&
      (rec.pages || 0) === 0
    ) {
      delete state.quranByDate[dateKey];
    }
  }

  function getAllQuranDailyItems() {
    return window.SekineData.DEFAULT_QURAN_DAILY.concat(state.customQuranDaily);
  }

  function addCustomQuranDaily(name, desc, surahNo) {
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!cleanName) return null;
    const item = {
      id: 'qdaily_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      desc: String(desc || '').trim().slice(0, 90) || 'Özel günlük okuma',
      surahNo: surahNo ? parseInt(surahNo, 10) || null : null,
      isDefault: false
    };
    state.customQuranDaily.push(item);
    saveState();
    return item;
  }

  function deleteCustomQuranDaily(id) {
    const prev = state.customQuranDaily.length;
    state.customQuranDaily = state.customQuranDaily.filter((q) => q.id !== id);
    if (state.customQuranDaily.length !== prev) {
      saveState();
      return true;
    }
    return false;
  }

  function getDayQuran(dateKey) {
    const rec = state.quranByDate[dateKey];
    return {
      daily: rec && rec.daily ? Object.assign({}, rec.daily) : {},
      juz: rec && rec.juz ? Object.assign({}, rec.juz) : {},
      surahs: rec && rec.surahs ? Object.assign({}, rec.surahs) : {},
      pages: rec && rec.pages ? rec.pages : 0
    };
  }

  function toggleQuranDaily(dateKey, itemId) {
    const rec = ensureQuranDay(dateKey);
    const next = !rec.daily[itemId];
    if (next) {
      rec.daily[itemId] = true;
    } else {
      delete rec.daily[itemId];
    }
    cleanupQuranDay(dateKey);
    saveState();
    return next;
  }

  function toggleQuranJuz(dateKey, juzNo) {
    const key = String(juzNo);
    const rec = ensureQuranDay(dateKey);
    const next = !rec.juz[key];
    if (next) {
      rec.juz[key] = true;
      state.quranHatim.completedJuz[key] = dateKey;
    } else {
      delete rec.juz[key];
      if (state.quranHatim.completedJuz[key] === dateKey) {
        delete state.quranHatim.completedJuz[key];
      }
    }
    cleanupQuranDay(dateKey);
    saveState();
    return next;
  }

  function toggleQuranSurah(dateKey, surahNo) {
    const key = String(surahNo);
    const rec = ensureQuranDay(dateKey);
    const next = !rec.surahs[key];
    if (next) {
      rec.surahs[key] = true;
    } else {
      delete rec.surahs[key];
    }
    cleanupQuranDay(dateKey);
    saveState();
    return next;
  }

  function adjustQuranPages(dateKey, delta) {
    const rec = ensureQuranDay(dateKey);
    rec.pages = Math.max(0, Math.min(604, (rec.pages || 0) + delta));
    const result = rec.pages;
    cleanupQuranDay(dateKey);
    saveState();
    return result;
  }

  function getQuranHatimStatus() {
    const completedJuz = Object.assign({}, state.quranHatim.completedJuz);
    const doneCount = Object.keys(completedJuz).length;
    return {
      completedJuz,
      doneCount,
      totalJuz: 30,
      percent: Math.round((doneCount / 30) * 100),
      completedHatims: state.quranHatim.completedCount || 0
    };
  }

  function startNewHatim(incrementCompleted) {
    if (incrementCompleted) {
      state.quranHatim.completedCount = (state.quranHatim.completedCount || 0) + 1;
    }
    state.quranHatim.completedJuz = {};
    saveState();
    return getQuranHatimStatus();
  }

  function getAllTimeReadSurahsMap() {
    const map = {};
    Object.keys(state.quranByDate).forEach((dateKey) => {
      const rec = state.quranByDate[dateKey];
      if (rec && rec.surahs) {
        Object.keys(rec.surahs).forEach((s) => {
          if (rec.surahs[s]) map[s] = true;
        });
      }
    });
    return map;
  }

  function getDayQuranStats(dateKey) {
    const day = getDayQuran(dateKey);
    const dailyList = getAllQuranDailyItems();
    const dailyCompleted = dailyList.filter((item) => Boolean(day.daily[item.id])).length;
    const dailyTotal = dailyList.length;
    const juzCount = Object.keys(day.juz).length;
    const surahCount = Object.keys(day.surahs).length;
    const pages = day.pages || 0;
    const dailyPercent = dailyTotal > 0 ? Math.round((dailyCompleted / dailyTotal) * 100) : 0;
    const totalActions = dailyCompleted + juzCount + surahCount + (pages > 0 ? 1 : 0);

    return {
      dailyCompleted,
      dailyTotal,
      dailyPercent,
      juzCount,
      surahCount,
      pages,
      totalActions,
      hasActivity: totalActions > 0
    };
  }

  // ==================== Analytics & Heatmap ====================
  function getWeeklyPrayerAverage() {
    const today = getTodayKey();
    let sumPct = 0;
    for (let i = 0; i < 7; i++) {
      const k = shiftDateKey(today, -i);
      sumPct += getDayPrayerStats(k).percent;
    }
    return Math.round(sumPct / 7);
  }

  function hasAnyActivityOnDate(dateKey) {
    const pStats = getDayPrayerStats(dateKey);
    if (pStats.completedVakit > 0 || pStats.completedNafile > 0) return true;
    if (getDayTotalDhikr(dateKey) > 0) return true;
    return getDayQuranStats(dateKey).hasActivity;
  }

  function getWorshipStreak() {
    const today = getTodayKey();
    let streak = 0;
    let cursor = today;

    // Eğer bugün henüz aktivite yoksa seriyi dünden başlatarak kontrol et
    if (!hasAnyActivityOnDate(cursor)) {
      cursor = shiftDateKey(today, -1);
    }

    for (let i = 0; i < 3650; i++) {
      if (hasAnyActivityOnDate(cursor)) {
        streak++;
        cursor = shiftDateKey(cursor, -1);
      } else {
        break;
      }
    }
    return streak;
  }

  /**
   * Isı haritası seviyesi (0..4): günlük namaz, Kur'an ve zikir düzenini birleştirir.
   */
  function getDayIntensityLevel(dateKey) {
    const p = getDayPrayerStats(dateKey);
    const d = getDayTotalDhikr(dateKey);
    const q = getDayQuranStats(dateKey);
    const qScore = q.hasActivity ? Math.min(18, q.dailyCompleted * 4 + q.juzCount * 10 + q.surahCount * 4 + (q.pages > 0 ? 6 : 0)) : 0;
    const score =
      p.completedVakit * 13 +
      Math.min(p.completedNafile, 3) * 4 +
      (d >= 100 ? 15 : d >= 33 ? 9 : d > 0 ? 5 : 0) +
      qScore;

    if (score === 0) return 0;
    if (score < 28) return 1;
    if (score < 56) return 2;
    if (score < 84) return 3;
    return 4;
  }

  // ==================== JSON Backup & Restore ====================
  function exportBackupObject() {
    return {
      app: 'Sekine',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: state
    };
  }

  function inspectBackupPayload(jsonText) {
    const parsed = JSON.parse(jsonText);
    const rawData = parsed && parsed.app === 'Sekine' && parsed.data ? parsed.data : parsed;
    if (!rawData || typeof rawData !== 'object') {
      throw new Error('Geçersiz yedek dosyası biçimi.');
    }
    const hasExpectedKeys =
      'prayersByDate' in rawData || 'dhikrByDate' in rawData || 'dhikrs' in rawData || 'quranByDate' in rawData;
    if (!hasExpectedKeys) {
      throw new Error('Bu JSON dosyası Sekîne yedek verisi içermiyor.');
    }

    const sanitized = sanitizeState(rawData);
    const prayerDays = Object.keys(sanitized.prayersByDate).length;
    const dhikrDays = Object.keys(sanitized.dhikrByDate).length;
    const quranDays = Object.keys(sanitized.quranByDate).length;
    let totalDhikrs = 0;
    Object.keys(sanitized.dhikrByDate).forEach((k) => {
      Object.values(sanitized.dhikrByDate[k]).forEach((v) => {
        totalDhikrs += v;
      });
    });

    return {
      sanitized,
      summary: {
        prayerDays,
        dhikrDays,
        quranDays,
        dhikrTypes: sanitized.dhikrs.length,
        totalDhikrs
      }
    };
  }

  function applyImportedState(sanitizedState) {
    state = sanitizeState(sanitizedState);
    saveState();
  }

  function clearAllData() {
    const keepTheme = state.settings.theme;
    const keepVibrate = state.settings.vibrate;
    state = createDefaultState();
    state.settings.theme = keepTheme;
    state.settings.vibrate = keepVibrate;
    saveState();
  }

  return {
    toDateKey,
    fromDateKey,
    shiftDateKey,
    getTodayKey,
    getDayOfYear,
    getSettings,
    updateSettings,
    getAllNafiles,
    addCustomNafile,
    deleteCustomNafile,
    getDayPrayers,
    togglePrayer,
    getDayPrayerStats,
    getDhikrs,
    getDhikrById,
    getActiveDhikr,
    setActiveDhikrId,
    addDhikr,
    updateDhikr,
    deleteDhikr,
    getDhikrCountForDate,
    getDhikrGrandTotal,
    adjustDhikrCount,
    resetTodayDhikr,
    getDayTotalDhikr,
    getAllTimeTotalDhikr,
    getAllQuranDailyItems,
    addCustomQuranDaily,
    deleteCustomQuranDaily,
    getDayQuran,
    toggleQuranDaily,
    toggleQuranJuz,
    toggleQuranSurah,
    adjustQuranPages,
    getQuranHatimStatus,
    startNewHatim,
    getAllTimeReadSurahsMap,
    getDayQuranStats,
    getWeeklyPrayerAverage,
    getWorshipStreak,
    getDayIntensityLevel,
    exportBackupObject,
    inspectBackupPayload,
    applyImportedState,
    clearAllData
  };
})();
