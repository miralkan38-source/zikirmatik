/**
 * SEKÎNE — Gelişmiş Ergonomik Zikirmatik Ekranı
 * Alt-orta büyük başparmak (+) butonu, üst-güvenli (-1) düzeltme ve Harici Ekle
 */
window.SekineDhikrView = (function () {
  'use strict';

  const RING_CIRCUMFERENCE = 2 * Math.PI * 118; // 741.416
  let celebrateTimer = null;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function spawnRipple() {
    const layer = document.getElementById('tap-ripple-layer');
    if (!layer) return;
    const ripple = document.createElement('span');
    ripple.className = 'tap-ripple';
    layer.appendChild(ripple);
    setTimeout(() => {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    }, 500);
  }

  function triggerCelebration() {
    const ringContainer = document.querySelector('.dhikr-ring-container');
    if (!ringContainer) return;
    ringContainer.classList.add('celebrate');
    if (celebrateTimer) clearTimeout(celebrateTimer);
    celebrateTimer = setTimeout(() => {
      ringContainer.classList.remove('celebrate');
    }, 900);
  }

  function renderChips() {
    const listEl = document.getElementById('dhikr-chip-list');
    const dhikrs = window.SekineStorage.getDhikrs();
    const active = window.SekineStorage.getActiveDhikr();

    listEl.innerHTML = dhikrs
      .map((d) => {
        const isActive = d.id === active.id;
        return (
          '<button type="button" role="option" aria-selected="' + isActive + '" ' +
          'class="dhikr-chip' + (isActive ? ' active' : '') + '" data-dhikr-id="' + d.id + '">' +
          escapeHtml(d.name) +
          '</button>'
        );
      })
      .join('');

    const activeChip = listEl.querySelector('.dhikr-chip.active');
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  function renderCounter() {
    const active = window.SekineStorage.getActiveDhikr();
    const todayKey = window.SekineStorage.getTodayKey();
    const todayCount = window.SekineStorage.getDhikrCountForDate(active.id, todayKey);
    const grandTotal = window.SekineStorage.getDhikrGrandTotal(active.id);
    const target = active.target || 0;

    // Text info
    document.getElementById('dhikr-arabic').textContent = active.arabic || '';
    document.getElementById('dhikr-name').textContent = active.name;
    document.getElementById('dhikr-reading').textContent = active.reading || '';

    // Meta bar
    document.getElementById('dhikr-target-val').textContent =
      target > 0 ? window.SekineApp.formatNumber(target) : 'Limitsiz';
    document.getElementById('dhikr-rounds-val').textContent =
      target > 0 ? window.SekineApp.formatNumber(Math.floor(todayCount / target)) : '—';
    document.getElementById('dhikr-today-val').textContent = window.SekineApp.formatNumber(todayCount);
    document.getElementById('dhikr-total-val').textContent = window.SekineApp.formatNumber(grandTotal);

    // Main circular counter text
    const mainCountEl = document.getElementById('dhikr-main-count');
    mainCountEl.textContent = window.SekineApp.formatNumber(todayCount);
    mainCountEl.style.fontSize =
      todayCount >= 100000 ? '2.05rem' : todayCount >= 10000 ? '2.45rem' : '';

    // Progress Ring & Step Badge
    const ringEl = document.getElementById('dhikr-ring-progress');
    const stepBadge = document.getElementById('dhikr-step-badge');
    let progressFraction = 0;

    if (target > 0) {
      if (todayCount === 0) {
        progressFraction = 0;
        stepBadge.textContent = '0 / ' + window.SekineApp.formatNumber(target);
      } else {
        const mod = todayCount % target;
        if (mod === 0) {
          progressFraction = 1;
          stepBadge.textContent = window.SekineApp.formatNumber(target) + ' / ' + window.SekineApp.formatNumber(target) + ' ✓';
        } else {
          progressFraction = mod / target;
          stepBadge.textContent = window.SekineApp.formatNumber(mod) + ' / ' + window.SekineApp.formatNumber(target);
        }
      }
    } else {
      // Limitsiz mod: her 33 zikirde yumuşak halka döngüsü
      if (todayCount === 0) {
        progressFraction = 0;
      } else {
        const mod = todayCount % 33;
        progressFraction = mod === 0 ? 1 : mod / 33;
      }
      stepBadge.textContent = 'Limitsiz';
    }

    const offset = RING_CIRCUMFERENCE * (1 - progressFraction);
    ringEl.style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(3);
    ringEl.style.strokeDashoffset = offset.toFixed(3);
  }

  function handleIncrement() {
    const active = window.SekineStorage.getActiveDhikr();
    const res = window.SekineStorage.adjustDhikrCount(active.id, 1);

    spawnRipple();
    renderCounter();
    window.SekineApp.refreshCrossViews('dhikr');

    const target = active.target || 0;
    if (target > 0 && res.todayCount > 0 && res.todayCount % target === 0) {
      window.SekineApp.vibrate([28, 55, 42]);
      triggerCelebration();
      const round = Math.floor(res.todayCount / target);
      window.SekineApp.showToast(
        'Maşallah! ' + active.name + ' • ' + round + '. tur tamamlandı (' + window.SekineApp.formatNumber(res.todayCount) + ')'
      );
    } else {
      window.SekineApp.vibrate(15);
    }
  }

  function handleDecrement() {
    const active = window.SekineStorage.getActiveDhikr();
    const current = window.SekineStorage.getDhikrCountForDate(active.id);
    if (current <= 0) {
      window.SekineApp.showToast('Bugünkü sayaç zaten 0');
      return;
    }
    window.SekineStorage.adjustDhikrCount(active.id, -1);
    window.SekineApp.vibrate(10);
    renderCounter();
    window.SekineApp.refreshCrossViews('dhikr');
  }

  function openDhikrForm(editDhikr) {
    const form = document.getElementById('form-dhikr');
    form.reset();

    const idInput = document.getElementById('input-dhikr-id');
    const titleEl = document.getElementById('modal-dhikr-title');
    const delBtn = document.getElementById('btn-delete-dhikr');

    if (editDhikr) {
      titleEl.textContent = 'Zikri Düzenle';
      idInput.value = editDhikr.id;
      document.getElementById('input-dhikr-name').value = editDhikr.name;
      document.getElementById('input-dhikr-arabic').value = editDhikr.arabic || '';
      document.getElementById('input-dhikr-reading').value = editDhikr.reading || '';
      document.getElementById('input-dhikr-target').value = editDhikr.target || 0;
      delBtn.classList.toggle('hidden', Boolean(editDhikr.isDefault));
    } else {
      titleEl.textContent = 'Yeni Özel Zikir Ekle';
      idInput.value = '';
      document.getElementById('input-dhikr-target').value = 33;
      delBtn.classList.add('hidden');
    }

    window.SekineApp.openModal('modal-dhikr-form');
    setTimeout(() => document.getElementById('input-dhikr-name').focus(), 120);
  }

  function selectDhikrAndRender(id) {
    window.SekineStorage.setActiveDhikrId(id);
    render();
  }

  function render() {
    renderChips();
    renderCounter();
  }

  function init() {
    // Horizontal chip selection
    document.getElementById('dhikr-chip-list').addEventListener('click', (e) => {
      const chip = e.target.closest('.dhikr-chip');
      if (!chip) return;
      window.SekineStorage.setActiveDhikrId(chip.dataset.dhikrId);
      window.SekineApp.vibrate(8);
      render();
      window.SekineApp.refreshCrossViews('dhikr');
    });

    // Main bottom-center giant + button
    const tapBtn = document.getElementById('btn-dhikr-tap');
    tapBtn.addEventListener('pointerdown', () => tapBtn.classList.add('pressed'));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
      tapBtn.addEventListener(ev, () => tapBtn.classList.remove('pressed'));
    });
    tapBtn.addEventListener('click', handleIncrement);

    // Safe upper -1 correction button
    document.getElementById('btn-dhikr-minus').addEventListener('click', handleDecrement);

    // Harici Ekle Modal
    document.getElementById('btn-open-external').addEventListener('click', () => {
      const active = window.SekineStorage.getActiveDhikr();
      const todayCount = window.SekineStorage.getDhikrCountForDate(active.id);
      const grandTotal = window.SekineStorage.getDhikrGrandTotal(active.id);

      document.getElementById('form-external-add').reset();
      document.getElementById('external-modal-desc').textContent =
        '“' + active.name + '” için fiziki tesbihle çektiğiniz adedi ekleyin (Bugün: ' +
        window.SekineApp.formatNumber(todayCount) + ' • Genel: ' +
        window.SekineApp.formatNumber(grandTotal) + ').';

      window.SekineApp.openModal('modal-external');
      setTimeout(() => document.getElementById('input-external-amount').focus(), 120);
    });

    document.querySelectorAll('[data-ext-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.dataset.extPreset, 10);
        const input = document.getElementById('input-external-amount');
        input.value = val;
        window.SekineApp.vibrate(8);
      });
    });

    document.getElementById('form-external-add').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseInt(document.getElementById('input-external-amount').value, 10);
      if (!amount || amount <= 0) {
        window.SekineApp.showToast('Lütfen 1 veya daha büyük bir sayı girin');
        return;
      }

      const active = window.SekineStorage.getActiveDhikr();
      window.SekineStorage.adjustDhikrCount(active.id, amount, { isExternal: true });
      window.SekineApp.closeModal('modal-external');
      window.SekineApp.vibrate([18, 40, 26]);
      triggerCelebration();
      renderCounter();
      window.SekineApp.refreshCrossViews('dhikr');
      window.SekineApp.showToast(
        '+' + window.SekineApp.formatNumber(amount) + ' ' + active.name + ' (günlük ve genel toplama eklendi)'
      );
    });

    // Add New Dhikr button
    document.getElementById('btn-open-new-dhikr').addEventListener('click', () => {
      openDhikrForm(null);
    });

    // Edit Active Dhikr button
    document.getElementById('btn-edit-dhikr').addEventListener('click', () => {
      openDhikrForm(window.SekineStorage.getActiveDhikr());
    });

    // Target preset chips inside Add/Edit modal
    document.querySelectorAll('[data-target-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('input-dhikr-target').value = btn.dataset.targetPreset;
        window.SekineApp.vibrate(8);
      });
    });

    // Save Dhikr (Create or Update)
    document.getElementById('form-dhikr').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('input-dhikr-id').value.trim();
      const payload = {
        name: document.getElementById('input-dhikr-name').value.trim(),
        arabic: document.getElementById('input-dhikr-arabic').value.trim(),
        reading: document.getElementById('input-dhikr-reading').value.trim(),
        target: parseInt(document.getElementById('input-dhikr-target').value, 10) || 0
      };
      if (!payload.name) return;

      if (id) {
        window.SekineStorage.updateDhikr(id, payload);
        window.SekineApp.showToast('“' + payload.name + '” güncellendi');
      } else {
        window.SekineStorage.addDhikr(payload);
        window.SekineApp.showToast('“' + payload.name + '” eklendi');
      }

      window.SekineApp.closeModal('modal-dhikr-form');
      window.SekineApp.vibrate(14);
      render();
      window.SekineApp.refreshCrossViews('dhikr');
    });

    // Delete Custom Dhikr
    document.getElementById('btn-delete-dhikr').addEventListener('click', () => {
      const id = document.getElementById('input-dhikr-id').value.trim();
      const dhikr = window.SekineStorage.getDhikrById(id);
      if (!dhikr || dhikr.isDefault) return;

      window.SekineApp.closeModal('modal-dhikr-form');
      window.SekineApp.confirmAction({
        title: 'Özel Zikri Sil',
        message: '“' + dhikr.name + '” zikir listesinden kaldırılsın mı?',
        okText: 'Sil',
        danger: true,
        onConfirm: () => {
          window.SekineStorage.deleteDhikr(id);
          render();
          window.SekineApp.refreshCrossViews('dhikr');
          window.SekineApp.showToast('Zikir silindi');
        }
      });
    });

    // Reset Today Count
    document.getElementById('btn-reset-today-dhikr').addEventListener('click', () => {
      const active = window.SekineStorage.getActiveDhikr();
      const todayCount = window.SekineStorage.getDhikrCountForDate(active.id);
      if (todayCount === 0) {
        window.SekineApp.showToast('Bugünkü sayaç zaten 0');
        return;
      }
      window.SekineApp.confirmAction({
        title: 'Bugünkü Sayacı Sıfırla',
        message:
          '“' + active.name + '” için yalnızca bugünkü (' + window.SekineApp.formatNumber(todayCount) +
          ') sayaç sıfırlanacaktır. Geçmiş günlere ait kayıtlarınız korunur.',
        okText: 'Sıfırla',
        danger: true,
        onConfirm: () => {
          window.SekineStorage.resetTodayDhikr(active.id);
          renderCounter();
          window.SekineApp.refreshCrossViews('dhikr');
          window.SekineApp.showToast('Bugünkü sayaç sıfırlandı');
        }
      });
    });
  }

  return {
    init,
    render,
    selectDhikrAndRender
  };
})();
