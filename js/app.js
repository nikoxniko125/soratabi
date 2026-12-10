// Main Application Controller for 空旅・SoraTabi

import { APP_CONFIG } from './config.js';
import { ICONS } from './icons.js';
import {
  getStopStickerKey,
  getStopStickerSvg,
  getTripStampSvg,
  KAWAII_CLOUD_SMILE,
  MASCOT_BUDGET,
  MASCOT_CHECKLIST,
  MASCOT_EMPTY_DAY,
  MASCOT_HERO_SCENE,
  MASCOT_NOTES,
  MASCOT_PEEK_MINI,
  STOP_STICKERS,
} from './illustrations.js';
import { MapManager } from './map-manager.js';
import { PACKING_TEMPLATE } from './sample-data.js';
import { store } from './store.js';
import {
  addMinutesToTime,
  buildFlightLookupLinks,
  buildGoogleMapsDayRouteUrl,
  buildGoogleMapsPlaceUrl,
  buildThirdPartyPlaceOptions,
  buildThirdPartyRouteOptions,
  CATEGORIES,
  convertCurrency,
  CURRENCIES,
  estimateTransit,
  escapeHtml,
  EXPENSE_CATEGORIES,
  extractFlightCode,
  FLIGHT_STATUS_META,
  formatConvertedBadge,
  formatDuration,
  formatMoney,
  formatTripDestinations,
  generateShareableText,
  getDayColor,
  getDayDateLabel,
  getTripDestinations,
  normalizeDestinations,
  normalizeTransportMode,
  TRANSPORT_MODES,
} from './utils.js';

// Cache for real Google Directions results when API Key is active
const googleRouteCache = new Map();

// DOM refs
const els = {
  btnBackHome: document.getElementById('btn-back-home'),
  btnBrandHome: document.getElementById('btn-brand-home'),
  brandLogo: document.getElementById('brand-logo'),
  tripMenuWrap: document.getElementById('trip-menu-wrap'),
  btnTripMenu: document.getElementById('btn-trip-menu'),
  tripMenuDropdown: document.getElementById('trip-menu-dropdown'),
  btnNewTrip: document.getElementById('btn-new-trip'),
  saveBadge: document.getElementById('save-badge'),
  btnThemeToggle: document.getElementById('btn-theme-toggle'),
  themeIcon: document.getElementById('theme-icon'),
  btnApiSettings: document.getElementById('btn-api-settings'),
  apiStatusText: document.getElementById('api-status-text'),
  btnExport: document.getElementById('btn-export'),
  homeView: document.getElementById('home-view'),
  workspace: document.getElementById('app-workspace'),
  tripHero: document.getElementById('trip-hero'),
  sectionTabs: document.getElementById('section-tabs'),
  paneContent: document.getElementById('pane-content'),
  btnViewInteractive: document.getElementById('btn-view-interactive'),
  btnViewEmbed: document.getElementById('btn-view-embed'),
  labelInteractiveMap: document.getElementById('label-interactive-map'),
  interactiveMapTools: document.getElementById('interactive-map-tools'),
  btnTileStyle: document.getElementById('btn-tile-style'),
  labelTileStyle: document.getElementById('label-tile-style'),
  btnToggleAllDays: document.getElementById('btn-toggle-all-days'),
  labelDayScope: document.getElementById('label-day-scope'),
  btnPickLocation: document.getElementById('btn-pick-location'),
  btnFitBounds: document.getElementById('btn-fit-bounds'),
  pickModeBanner: document.getElementById('pick-mode-banner'),
  btnCancelPick: document.getElementById('btn-cancel-pick'),
  mapSelectedCard: document.getElementById('map-selected-card'),
  mobileSwitch: document.getElementById('mobile-view-switch'),
  modalRoot: document.getElementById('modal-root'),
  toastContainer: document.getElementById('toast-container'),
  printSheet: document.getElementById('print-sheet'),
};

// Inject static inline SVG icons
function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const key = el.getAttribute('data-icon');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

hydrateIcons();

// Toast notification helper
function showToast(msg) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  els.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s';
    setTimeout(() => toast.remove(), 220);
  }, 2400);
}

let saveTimer = null;
function flashSaved() {
  if (!els.saveBadge) return;
  els.saveBadge.innerHTML = `<span class="save-dot"></span><span>儲存中...</span>`;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    els.saveBadge.innerHTML = `<span class="save-dot"></span><span>已自動儲存</span>`;
  }, 450);
}

// Initialize Dual-Mode Map Manager
const mapManager = new MapManager({
  leafletContainer: document.getElementById('leaflet-map'),
  gmapContainer: document.getElementById('google-map'),
  embedIframe: document.getElementById('google-embed-iframe'),
  embedBanner: document.getElementById('embed-banner'),
  onSelectStop: (stopId) => {
    store.selectStop(stopId, true);
    setTimeout(() => {
      const card = document.querySelector(`.stop-card[data-stop-id="${stopId}"]`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  },
  onPickLocation: (loc) => {
    setPickUi(false);
    openStopModal({
      mode: 'add',
      dayIndex: store.state.activeDayIndex,
      prefill: {
        name: loc.name,
        address: loc.address,
        lat: loc.lat,
        lng: loc.lng,
      },
    });
  },
  onGoogleMapsStatus: ({ mode, message }) => {
    els.btnApiSettings.classList.remove('active', 'error');
    if (mode === 'google') {
      els.btnApiSettings.classList.add('active');
      els.apiStatusText.textContent = 'Google Maps API 已啟用';
      els.labelInteractiveMap.textContent = 'Google Maps 互動地圖';
      els.btnTileStyle?.classList.add('hidden');
      showToast('已啟用原生 Google Maps 繁體互動模式！');
    } else if (mode === 'error') {
      els.btnApiSettings.classList.add('error');
      els.apiStatusText.textContent = 'API Key 異常 · 已切換免 Key 模式';
      els.labelInteractiveMap.textContent = '互動路線地圖';
      els.btnTileStyle?.classList.remove('hidden');
      showToast(message || 'Google Maps API 載入失敗，已自動切回免 Key 模式');
    } else if (mode === 'loading') {
      els.apiStatusText.textContent = '載入 Google Maps 中...';
    } else {
      els.apiStatusText.textContent = '免 Key 模式 · Google Maps 設定';
      els.labelInteractiveMap.textContent = '互動路線地圖';
      els.btnTileStyle?.classList.remove('hidden');
    }
    if (store.state.currentView === 'home') {
      renderHomeView();
    }
  },
  onRouteComputed: (cacheKey, info) => {
    googleRouteCache.set(cacheKey, info);
    if (store.state.activeTab === 'itinerary') {
      renderPaneContent();
    }
  },
});

function setPickUi(enabled) {
  mapManager.setPickMode(enabled);
  els.btnPickLocation.classList.toggle('active', enabled);
  els.pickModeBanner.classList.toggle('hidden', !enabled);
}

// ================= RENDERING =================

function closeTripMenu() {
  els.tripMenuDropdown.classList.add('hidden');
  els.btnTripMenu.setAttribute('aria-expanded', 'false');
}

function toggleTripMenu() {
  const willOpen = els.tripMenuDropdown.classList.contains('hidden');
  els.tripMenuDropdown.classList.toggle('hidden', !willOpen);
  els.btnTripMenu.setAttribute('aria-expanded', String(willOpen));
}

function renderHeader() {
  const { trips, activeTripId, currentView } = store.state;
  const isHome = currentView === 'home';

  els.btnBackHome.classList.toggle('hidden', isHome);
  els.tripMenuWrap.classList.toggle('hidden', isHome);

  const itemsHtml = trips
    .map((t) => {
      const isActive = t.id === activeTripId;
      const destText = formatTripDestinations(t);
      return `
        <button class="trip-menu-item ${isActive ? 'active' : ''}" type="button" data-trip-id="${escapeHtml(t.id)}" role="menuitem">
          <div style="min-width:0;">
            <div class="trip-menu-item-title">${escapeHtml(t.title)}</div>
            <div class="trip-menu-item-sub">${destText ? `${escapeHtml(destText)} · ` : ''}${t.days.length} 日</div>
          </div>
          ${isActive ? `<span class="icon icon-sm trip-menu-check">${ICONS.check}</span>` : ''}
        </button>
      `;
    })
    .join('');

  els.tripMenuDropdown.innerHTML = `
    <button class="trip-menu-item" type="button" id="btn-menu-go-home" role="menuitem">
      <div style="display:flex;align-items:center;gap:7px;font-weight:800;color:var(--brand);">
        <span class="icon icon-sm">${ICONS.home}</span>
        <span>返回首頁（所有旅程）</span>
      </div>
    </button>
    <hr class="trip-menu-divider" />
    <div class="trip-menu-header">切換我的行程（${trips.length}）</div>
    ${itemsHtml}
    <hr class="trip-menu-divider" />
    <button class="trip-menu-add" type="button" id="btn-menu-new-trip">＋ 建立全新旅程</button>
  `;

  document.getElementById('btn-menu-go-home')?.addEventListener('click', () => {
    closeTripMenu();
    store.setView('home');
  });

  els.tripMenuDropdown.querySelectorAll('[data-trip-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.openTrip(btn.dataset.tripId);
      closeTripMenu();
    });
  });

  document.getElementById('btn-menu-new-trip')?.addEventListener('click', () => {
    closeTripMenu();
    openTripModal('create');
  });
}

// ================= HOME VIEW RENDERING =================
function getTripCountdownInfo(trip) {
  if (!trip.startDate) return null;
  const start = new Date(`${trip.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((start.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  const endDays = diffDays + Math.max(1, trip.days.length) - 1;
  if (diffDays > 0) return { label: `還有 ${diffDays} 日出發`, status: 'upcoming', diffDays };
  if (endDays >= 0) return { label: '✈️ 旅程進行中', status: 'ongoing', diffDays: 0 };
  return { label: '已完成回憶', status: 'past', diffDays };
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return '早安 ☀️ 準備好規劃下一趟旅程未？';
  if (h < 18) return '午安 🌤️ 繼續整理你嘅心水行程吧！';
  return '晚安 🌙 慢慢排下一次出走嘅行程手帳～';
}

function renderHomeView() {
  const { trips } = store.state;
  const homeCurrency = store.settings.homeCurrency || 'MOP';
  const rates = store.settings.exchangeRates;

  const totalStopsAll = trips.reduce(
    (sum, t) => sum + t.days.reduce((ds, d) => ds + d.stops.length, 0),
    0
  );

  // Nearest upcoming trip countdown
  let nearestPill = '';
  const upcoming = trips
    .map((t) => ({ trip: t, info: getTripCountdownInfo(t) }))
    .filter((x) => x.info && (x.info.status === 'upcoming' || x.info.status === 'ongoing'))
    .sort((a, b) => a.info.diffDays - b.info.diffDays);

  if (upcoming.length > 0) {
    const first = upcoming[0];
    nearestPill = first.info.status === 'ongoing'
      ? `<span class="home-stat-pill">✈️ 「${escapeHtml(first.trip.title)}」進行中！</span>`
      : `<span class="home-stat-pill">⏳ 距離「${escapeHtml(first.trip.title)}」仲有 ${first.info.diffDays} 日</span>`;
  }

  const cardsHtml = trips
    .map((trip, idx) => {
      const accent = getDayColor(idx);
      const countdown = getTripCountdownInfo(trip);
      const startLabel = getDayDateLabel(trip.startDate, 0);
      const endLabel = getDayDateLabel(trip.startDate, Math.max(0, trip.days.length - 1));

      const stopCount = trip.days.reduce((sum, d) => sum + d.stops.length, 0);
      const stopCost = trip.days.reduce(
        (s, d) => s + d.stops.reduce((a, st) => a + convertCurrency(Number(st.cost) || 0, st.costCurrency || trip.currency, trip.currency, rates), 0),
        0
      );
      const extraCost = (trip.expenses || []).reduce(
        (s, e) => s + convertCurrency(Number(e.amount) || 0, e.currency || trip.currency, trip.currency, rates),
        0
      );
      const totalSpent = stopCost + extraCost;
      const converted = formatConvertedBadge(totalSpent, trip.currency, homeCurrency, rates);

      const chkTotal = (trip.checklist || []).length;
      const chkDone = (trip.checklist || []).filter((c) => c.done).length;

      const previewStops = trip.days.flatMap((d) => d.stops).slice(0, 3);
      const previewHtml = previewStops.length > 0
        ? `<div class="trip-card-preview">${previewStops.map((s) => `<span class="trip-preview-chip">📍 ${escapeHtml(s.name)}</span>`).join('')}${stopCount > 3 ? `<span class="trip-preview-chip">+${stopCount - 3}</span>` : ''}</div>`
        : `<div class="trip-card-preview"><span class="trip-preview-chip">暫未加入景點，點擊開始規劃 ✨</span></div>`;

      const destList = getTripDestinations(trip);
      const destPillsHtml = destList.length > 0
        ? destList.map((d) => `<span class="trip-dest-pill">📍 ${escapeHtml(d)}</span>`).join('')
        : `<span class="trip-dest-pill">📍 未設定目的地</span>`;

      return `
        <article class="trip-card" data-open-trip="${escapeHtml(trip.id)}" style="--card-accent:${accent}">
          <div class="trip-card-ribbon"></div>
          <div class="trip-card-body">
            <div class="trip-card-top-meta">
              <div class="trip-dest-group">${destPillsHtml}</div>
              ${countdown ? `<span class="trip-countdown-pill ${countdown.status}">${escapeHtml(countdown.label)}</span>` : ''}
            </div>
            <div class="trip-card-heading-row">
              <div style="min-width:0;">
                <h3 class="trip-card-title">${escapeHtml(trip.title)}</h3>
                <div class="trip-card-date">
                  <span class="icon icon-sm">${ICONS.calendar}</span>
                  <span>${startLabel ? `${startLabel}${trip.days.length > 1 ? ` – ${endLabel}` : ''}` : '未定日期'} · 共 ${trip.days.length} 日</span>
                </div>
              </div>
              ${getTripStampSvg(trip)}
            </div>
            <div class="trip-card-stats">
              <span>🗺️ ${stopCount} 個景點</span>
              <span>💰 ${formatMoney(totalSpent, trip.currency)}${converted ? ` <span class="converted-sub">(${converted})</span>` : ''}</span>
              ${chkTotal > 0 ? `<span>✅ 清單 ${chkDone}/${chkTotal}</span>` : ''}
            </div>
            ${previewHtml}
          </div>
          <div class="trip-card-footer">
            <span class="trip-card-open-hint">進入行程 →</span>
            <div class="stop-actions-group">
              <button class="stop-mini-btn" type="button" data-home-action="edit" data-trip-id="${escapeHtml(trip.id)}" title="編輯旅程設定">
                <span class="icon icon-sm">${ICONS.edit}</span>設定
              </button>
              <button class="stop-mini-btn" type="button" data-home-action="duplicate" data-trip-id="${escapeHtml(trip.id)}" title="複製此旅程">
                <span class="icon icon-sm">${ICONS.copy}</span>複製
              </button>
              ${trips.length > 1 ? `
                <button class="stop-mini-btn danger" type="button" data-home-action="delete" data-trip-id="${escapeHtml(trip.id)}" title="刪除旅程">
                  <span class="icon icon-sm">${ICONS.trash}</span>
                </button>` : ''}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  const apiBtnClass = els.btnApiSettings.className;
  const apiBtnText = els.apiStatusText.textContent;

  els.homeView.innerHTML = `
    <div class="home-container">
      <div class="home-hero">
        <div class="home-hero-brand">
          <div class="home-hero-icon">
            <img src="./assets/soratabi-icon.png?v=2" alt="空旅・SoraTabi" />
          </div>
          <div style="min-width:0;">
            <div class="home-greeting">${getTimeGreeting()}</div>
            <h1 class="home-title">
              <span>空旅・SoraTabi</span>
              <span class="brand-stamp" aria-hidden="true">旅</span>
            </h1>
            <p class="home-subtitle">そらたび · 你嘅專屬日系旅遊行程手帳</p>
            <div class="home-stats-row">
              <span class="home-stat-pill">🗂️ ${trips.length} 個旅程</span>
              <span class="home-stat-pill">📍 ${totalStopsAll} 個景點</span>
              ${nearestPill}
            </div>
          </div>
        </div>
        <div class="home-hero-right">
          <div class="home-hero-actions">
            <button class="btn btn-primary" type="button" id="btn-home-new-trip">＋ 建立全新旅程</button>
            <button class="btn" type="button" id="btn-home-import">
              <span class="icon icon-sm">${ICONS.upload}</span>匯入 / 備份
            </button>
          </div>
          ${MASCOT_HERO_SCENE}
        </div>
      </div>

      <div class="home-section-header">
        <h2 class="home-section-title">✈️ 我的旅程（${trips.length}）</h2>
        <span style="font-size:12px;font-weight:600;color:var(--text-muted);">點擊卡片即可進入編輯行程與地圖</span>
      </div>

      <div class="trips-grid">
        ${cardsHtml}
        <button class="trip-card-add" type="button" id="btn-home-card-add">
          ${KAWAII_CLOUD_SMILE}
          <div style="font-size:14.5px;font-weight:800;">＋ 規劃下一個新旅程</div>
          <div style="font-size:12px;opacity:0.8;">同旅仔一齊自訂目的地、日期同預算</div>
        </button>
      </div>

      <footer class="home-footer">
        <div class="home-footer-actions">
          <button class="${escapeHtml(apiBtnClass)}" type="button" id="btn-home-api-settings">${escapeHtml(apiBtnText)}</button>
          <button class="btn btn-sm" type="button" id="btn-home-export">
            <span class="icon icon-sm">${ICONS.share}</span>備份 / 匯出旅程
          </button>
        </div>
        <div class="save-badge">
          <span class="save-dot"></span>
          <span>所有行程均自動儲存在此裝置</span>
        </div>
      </footer>
    </div>
  `;

  // Bind Home events
  document.getElementById('btn-home-new-trip')?.addEventListener('click', () => openTripModal('create'));
  document.getElementById('btn-home-card-add')?.addEventListener('click', () => openTripModal('create'));
  document.getElementById('btn-home-import')?.addEventListener('click', () => openExportModal());
  document.getElementById('btn-home-export')?.addEventListener('click', () => openExportModal());
  document.getElementById('btn-home-api-settings')?.addEventListener('click', () => openApiSettingsModal());

  els.homeView.querySelectorAll('.trip-card[data-open-trip]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      store.openTrip(card.dataset.openTrip);
    });
  });

  els.homeView.querySelectorAll('[data-home-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = btn.dataset.homeAction;
      const tripId = btn.dataset.tripId;
      const target = store.state.trips.find((t) => t.id === tripId);
      if (!target) return;

      if (action === 'edit') {
        store.state.activeTripId = tripId;
        openTripModal('edit');
      } else if (action === 'duplicate') {
        store.duplicateTrip(tripId);
        showToast(`已複製「${target.title}」`);
      } else if (action === 'delete') {
        if (confirm(`確定要刪除「${target.title}」？刪除後無法還原。`)) {
          store.deleteTripById(tripId);
          showToast('已刪除旅程');
        }
      }
    });
  });
}

function renderTripHero() {
  const trip = store.getActiveTrip();
  if (!trip) return;

  const totalStops = trip.days.reduce((sum, d) => sum + d.stops.length, 0);
  const homeCurrency = store.settings.homeCurrency || 'MOP';
  const rates = store.settings.exchangeRates;
  const stopCost = trip.days.reduce(
    (s, d) => s + d.stops.reduce((a, st) => a + convertCurrency(Number(st.cost) || 0, st.costCurrency || trip.currency, trip.currency, rates), 0),
    0
  );
  const extraCost = (trip.expenses || []).reduce(
    (s, e) => s + convertCurrency(Number(e.amount) || 0, e.currency || trip.currency, trip.currency, rates),
    0
  );
  const totalSpent = stopCost + extraCost;
  const convertedTotal = formatConvertedBadge(totalSpent, trip.currency, homeCurrency, rates);
  const startLabel = getDayDateLabel(trip.startDate, 0);
  const endLabel = getDayDateLabel(trip.startDate, Math.max(0, trip.days.length - 1));
  const destList = getTripDestinations(trip);
  const heroDestHtml = destList
    .map((d) => `<span class="trip-meta-item"><span class="icon icon-sm">${ICONS.mapPin}</span>${escapeHtml(d)}</span>`)
    .join('');

  els.tripHero.innerHTML = `
    <div class="trip-hero-top">
      <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">
        ${MASCOT_PEEK_MINI}
        <div style="min-width:0;">
          <h1 class="trip-title">${escapeHtml(trip.title)}</h1>
          <div class="trip-meta">
            ${heroDestHtml}
            ${startLabel ? `<span class="trip-meta-item"><span class="icon icon-sm">${ICONS.calendar}</span>${startLabel}${trip.days.length > 1 ? ` – ${endLabel}` : ''}（${trip.days.length} 日）</span>` : ''}
            <span class="trip-meta-item">📍 ${totalStops} 個景點</span>
            <span class="trip-meta-item">💰 ${formatMoney(totalSpent, trip.currency)}${convertedTotal ? ` <span class="converted-sub">(${convertedTotal})</span>` : ''}</span>
          </div>
        </div>
      </div>
      <button class="btn btn-ghost btn-icon" id="btn-edit-trip" title="編輯旅程設定">
        <span class="icon icon-sm">${ICONS.edit}</span>
      </button>
    </div>
  `;

  document.getElementById('btn-edit-trip')?.addEventListener('click', () => openTripModal('edit'));
}

function renderTabs() {
  const active = store.state.activeTab;
  els.sectionTabs.querySelectorAll('.section-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === active);
  });
}

function renderMapControls() {
  const view = store.settings.preferredMapView;
  const isEmbed = view === 'embed';
  els.btnViewInteractive.classList.toggle('active', !isEmbed);
  els.btnViewEmbed.classList.toggle('active', isEmbed);
  els.interactiveMapTools.classList.toggle('hidden', isEmbed);

  const showAll = store.state.showAllDaysOnMap;
  els.btnToggleAllDays.classList.toggle('active', showAll);
  els.labelDayScope.textContent = showAll ? '顯示全部日子' : `只看 Day ${store.state.activeDayIndex + 1}`;
}

function renderSelectedStopOverlay() {
  const trip = store.getActiveTrip();
  const sel = store.getSelectedStop();
  if (!trip || !sel || store.settings.preferredMapView === 'embed') {
    els.mapSelectedCard.classList.add('hidden');
    return;
  }

  const { stop, dayIndex } = sel;
  const color = getDayColor(dayIndex);
  const cat = CATEGORIES[stop.category] || CATEGORIES.other;
  const endTime = stop.startTime ? addMinutesToTime(stop.startTime, stop.duration) : '';

  els.mapSelectedCard.classList.remove('hidden');
  els.mapSelectedCard.innerHTML = `
    <div class="map-selected-title">
      <span><span style="color:${color};font-weight:800;">Day ${dayIndex + 1}</span> · ${escapeHtml(stop.name)}</span>
      <button class="btn btn-ghost btn-icon" id="btn-close-selected-card" title="收起">
        <span class="icon icon-sm">${ICONS.close}</span>
      </button>
    </div>
    <div class="map-selected-sub">
      ${cat.emoji} ${cat.label}
      ${stop.startTime ? ` · ${stop.startTime}${endTime ? `–${endTime}` : ''}` : ''}
      ${stop.address ? ` · ${escapeHtml(stop.address)}` : ''}
    </div>
    <div class="map-selected-actions">
      <button class="btn btn-sm btn-primary" id="btn-preview-gmaps-embed">
        <span class="icon icon-sm">${ICONS.mapPin}</span>Google Maps 嵌入
      </button>
      <button class="btn btn-sm" id="btn-nav-selected-stop">
        <span class="icon icon-sm">${ICONS.navigation}</span>第三方地圖導航 ↗
      </button>
      <button class="btn btn-sm" id="btn-edit-selected-stop">
        <span class="icon icon-sm">${ICONS.edit}</span>編輯
      </button>
    </div>
  `;

  document.getElementById('btn-close-selected-card')?.addEventListener('click', () => {
    store.selectStop(null);
  });
  document.getElementById('btn-preview-gmaps-embed')?.addEventListener('click', () => {
    store.setPreferredMapView('embed');
    mapManager.setViewMode('embed');
  });
  document.getElementById('btn-nav-selected-stop')?.addEventListener('click', () => {
    openPlaceNavModal(stop);
  });
  document.getElementById('btn-edit-selected-stop')?.addEventListener('click', () => {
    openStopModal({ mode: 'edit', stop, dayIndex });
  });
}

function renderPaneContent() {
  const tab = store.state.activeTab;
  if (tab === 'itinerary') renderItineraryTab();
  else if (tab === 'budget') renderBudgetTab();
  else if (tab === 'checklist') renderChecklistTab();
  else if (tab === 'notes') renderNotesTab();
}

// ================= TAB 1: ITINERARY =================
function renderItineraryTab() {
  const trip = store.getActiveTrip();
  if (!trip) return;
  const activeDayIdx = Math.min(store.state.activeDayIndex, trip.days.length - 1);
  const day = trip.days[activeDayIdx];
  const dayColor = getDayColor(activeDayIdx);

  const dayPillsHtml = trip.days
    .map((d, idx) => {
      const color = getDayColor(idx);
      const dateStr = getDayDateLabel(trip.startDate, idx);
      return `
        <button class="day-pill ${idx === activeDayIdx ? 'active' : ''}" data-day-index="${idx}" style="--day-color:${color}">
          <span class="day-pill-num"><span class="day-pill-dot"></span>Day ${idx + 1}</span>
          <span class="day-pill-date">${dateStr || `${d.stops.length} 個地點`}</span>
        </button>
      `;
    })
    .join('');

  const stopsHtml = day.stops.length === 0
    ? `
      <div class="empty-state">
        ${MASCOT_EMPTY_DAY}
        <h4>Day ${activeDayIdx + 1} 仲係空白手帳呀 ✨</h4>
        <p>喺上面搜尋地點、點擊「新增景點」，或者喺地圖開啟「點地圖加景點」同旅仔一齊排行程！</p>
        <button class="btn btn-primary" id="btn-empty-add-stop">＋ 加入第一個景點</button>
      </div>
    `
    : day.stops
        .map((stop, idx) => {
          const cat = CATEGORIES[stop.category] || CATEGORIES.other;
          const isSelected = stop.id === store.state.selectedStopId;
          const endTime = stop.startTime ? addMinutesToTime(stop.startTime, stop.duration) : '';

          let connectorHtml = '';
          if (idx < day.stops.length - 1) {
            const nextStop = day.stops[idx + 1];
            const modeKey = normalizeTransportMode(stop.transportToNext);
            const hasCustomDur = Number(stop.customTransitMinutes) > 0;
            const cached = (modeKey !== 'flight' && !hasCustomDur)
              ? googleRouteCache.get(`${stop.id}_${nextStop.id}_${modeKey}`)
              : null;
            const baseEst = cached || estimateTransit(stop, nextStop, modeKey);
            const durationDisplay = hasCustomDur
              ? formatDuration(stop.customTransitMinutes)
              : `${baseEst.durationText}${cached ? ' ✓' : ''}`;
            const modeOptions = Object.entries(TRANSPORT_MODES)
              .map(([k, v]) => `<option value="${k}" ${k === modeKey ? 'selected' : ''}>${v.emoji} ${v.label}</option>`)
              .join('');

            const detectedCode = stop.flightInfo?.code || extractFlightCode(stop.customTransitNote);
            const isFlightLeg = modeKey === 'flight' || Boolean(detectedCode);
            let flightPillHtml = '';
            if (isFlightLeg) {
              const fi = stop.flightInfo || {};
              const stMeta = fi.status ? FLIGHT_STATUS_META[fi.status] : null;
              const gateHint = [fi.terminal ? `T${String(fi.terminal).replace(/^T/i, '')}` : '', fi.gate ? `閘口 ${fi.gate}` : ''].filter(Boolean).join(' ');
              const label = stMeta
                ? `${stMeta.emoji} ${detectedCode || '航班'}${fi.delayMinutes >= 15 ? ` +${fi.delayMinutes}分` : ''}${gateHint ? ` · ${gateHint}` : ''}`
                : `✈️ ${detectedCode ? `${detectedCode} 動態` : '查實時航班'}`;
              flightPillHtml = `
                <button class="transit-flight-btn" type="button" data-action="open-flight" data-from-id="${stop.id}" data-to-id="${nextStop.id}" title="查詢實時航班狀態、延誤／取消及登機口">
                  ${escapeHtml(label)}
                </button>
              `;
            }

            connectorHtml = `
              <div class="transit-connector">
                <div class="transit-line"></div>
                <div class="transit-pill">
                  <select class="transit-mode-select" data-mode-stop-id="${stop.id}" aria-label="選擇交通方式" title="選擇前往下一站的交通方式">
                    ${modeOptions}
                  </select>
                  <span data-action="edit-transit" data-from-id="${stop.id}" data-to-id="${nextStop.id}" style="cursor:pointer;" title="點擊自訂交通時間與班次備註">
                    ${escapeHtml(baseEst.distanceText)} · <strong>${escapeHtml(durationDisplay)}</strong>${stop.customTransitNote ? ` · ${escapeHtml(stop.customTransitNote)}` : ''}
                  </span>
                  <button class="stop-mini-btn" type="button" data-action="edit-transit" data-from-id="${stop.id}" data-to-id="${nextStop.id}" title="自訂交通時間與班次" style="padding:2px 6px;">
                    <span class="icon icon-sm">${ICONS.edit}</span>
                  </button>
                  ${flightPillHtml}
                  <button class="transit-nav-btn" type="button" data-action="open-leg-nav" data-from-id="${stop.id}" data-to-id="${nextStop.id}" title="選擇 Apple / Google / 高德 / 百度地圖開啟點對點導航">
                    導航 ↗
                  </button>
                </div>
              </div>
            `;
          }

          const stopCur = stop.costCurrency || trip.currency;
          const stopConverted = stop.cost > 0
            ? formatConvertedBadge(stop.cost, stopCur, store.settings.homeCurrency || 'MOP', store.settings.exchangeRates)
            : '';

          return `
            <div class="stop-card ${isSelected ? 'selected' : ''}"
                 draggable="true"
                 data-stop-id="${stop.id}"
                 data-stop-index="${idx}"
                 style="--day-color:${dayColor}">
              <div class="stop-card-top">
                <div class="stop-left-col">
                  <span class="drag-handle icon icon-sm" title="拖拉排序">${ICONS.grip}</span>
                  <div class="stop-badge-num">${idx + 1}</div>
                </div>
                <div class="stop-main">
                  <div class="stop-head-row">
                    <div style="min-width:0;flex:1;">
                      <div class="stop-header-meta">
                        ${stop.startTime ? `<span class="stop-time-pill"><span class="icon icon-sm">${ICONS.clock}</span>${escapeHtml(stop.startTime)}${endTime ? `–${endTime}` : ''} · ${formatDuration(stop.duration)}</span>` : ''}
                        <span class="stop-cat-pill" style="color:${cat.color};background:${cat.bg}">${cat.emoji} ${cat.label}</span>
                        ${stop.cost > 0 ? `<span class="stop-cost-pill">${formatMoney(stop.cost, stopCur)}${stopConverted ? ` · ${stopConverted}` : ''}</span>` : ''}
                      </div>
                      <h4 class="stop-name">${escapeHtml(stop.name)}</h4>
                      ${stop.address ? `<div class="stop-address"><span class="icon icon-sm">${ICONS.mapPin}</span>${escapeHtml(stop.address)}</div>` : ''}
                    </div>
                    <button
                      type="button"
                      class="stop-sticker-btn"
                      data-action="pick-sticker"
                      data-stop-id="${stop.id}"
                      title="點擊更換可愛圖案貼紙"
                      aria-label="更換景點可愛貼紙"
                    >
                      ${getStopStickerSvg(stop)}
                    </button>
                  </div>
                  ${stop.notes ? `<div class="stop-notes">${escapeHtml(stop.notes)}</div>` : ''}
                  <div class="stop-actions">
                    <div class="stop-actions-group">
                      <button class="stop-mini-btn" data-action="open-place-nav" data-stop-id="${stop.id}" title="選擇第三方地圖開啟地點">
                        <span class="icon icon-sm">${ICONS.navigation}</span>第三方地圖
                      </button>
                      <button class="stop-mini-btn" data-action="embed-stop" data-stop-id="${stop.id}">
                        <span class="icon icon-sm">${ICONS.map}</span>嵌入預覽
                      </button>
                      <button class="stop-mini-btn" data-action="edit-stop" data-stop-id="${stop.id}">
                        <span class="icon icon-sm">${ICONS.edit}</span>編輯
                      </button>
                    </div>
                    <div class="stop-actions-group">
                      ${idx > 0 ? `<button class="stop-mini-btn" data-action="move-up" data-index="${idx}" title="上移"><span class="icon icon-sm">${ICONS.arrowUp}</span></button>` : ''}
                      ${idx < day.stops.length - 1 ? `<button class="stop-mini-btn" data-action="move-down" data-index="${idx}" title="下移"><span class="icon icon-sm">${ICONS.arrowDown}</span></button>` : ''}
                      <button class="stop-mini-btn danger" data-action="delete-stop" data-stop-id="${stop.id}" title="刪除"><span class="icon icon-sm">${ICONS.trash}</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            ${connectorHtml}
          `;
        })
        .join('');

  els.paneContent.innerHTML = `
    <div class="days-bar">
      ${dayPillsHtml}
      <button class="day-add-btn" id="btn-add-day">＋ 新增日子</button>
    </div>

    <div class="day-header-row">
      <input
        type="text"
        id="day-title-input"
        class="day-title-input"
        value="${escapeHtml(day.title)}"
        placeholder="輸入 Day ${activeDayIdx + 1} 主題（例如：淺草下町散步）"
      />
      ${trip.days.length > 1 ? `<button class="btn btn-danger-ghost btn-sm" id="btn-delete-day" title="刪除此日">刪除此日</button>` : ''}
    </div>

    <div class="quick-search-box">
      <div class="quick-search-row">
        <div class="search-input-wrap">
          <span class="icon icon-sm search-icon">${ICONS.search}</span>
          <input
            type="text"
            id="quick-place-search"
            class="search-input"
            placeholder="搜尋地點快速加入（如：新宿御苑、清水寺、九份...）"
            autocomplete="off"
          />
        </div>
        <button class="btn btn-primary btn-sm" id="btn-add-stop-manual">＋ 新增</button>
      </div>
      <div class="search-dropdown hidden" id="quick-search-dropdown"></div>
    </div>

    <div class="day-actions-strip">
      <span style="font-size:12px;color:var(--text-muted);">
        共 ${day.stops.length} 個行程點 · 可拖拉卡片重新排序
      </span>
      ${day.stops.length >= 2
        ? `<a class="gmaps-day-link" href="${buildGoogleMapsDayRouteUrl(day.stops)}" target="_blank" rel="noopener">
             <span class="icon icon-sm">${ICONS.navigation}</span>Google Maps 今日完整路線 ↗
           </a>`
        : ''}
    </div>

    <div class="timeline-list" id="timeline-list">
      ${stopsHtml}
    </div>

    ${day.stops.length > 0 ? `
      <button type="button" class="bottom-add-stop-btn" id="btn-bottom-add-stop" style="--day-color:${dayColor}">
        <span class="icon icon-sm">${ICONS.plus}</span>
        <span>新增景點到 Day ${activeDayIdx + 1}</span>
      </button>
    ` : ''}
  `;

  bindItineraryEvents(activeDayIdx);
}

function bindItineraryEvents(activeDayIdx) {
  // Day switching
  els.paneContent.querySelectorAll('.day-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.setActiveDay(Number(btn.dataset.dayIndex));
    });
  });

  document.getElementById('btn-add-day')?.addEventListener('click', () => {
    store.addDay('');
    showToast('已新增行程日子');
  });

  document.getElementById('btn-delete-day')?.addEventListener('click', () => {
    if (confirm(`確定刪除 Day ${activeDayIdx + 1} 及該日所有景點？`)) {
      store.deleteDay(activeDayIdx);
      showToast('已刪除該日行程');
    }
  });

  const dayTitleInput = document.getElementById('day-title-input');
  dayTitleInput?.addEventListener('change', (e) => {
    store.updateDayTitle(activeDayIdx, e.target.value);
  });

  const openAddStopSmart = () => {
    const curDay = store.getActiveDay();
    const lastStop = curDay?.stops[curDay.stops.length - 1];
    const suggestedStart = lastStop?.startTime
      ? addMinutesToTime(lastStop.startTime, (lastStop.duration || 30) + 30)
      : '10:00';
    openStopModal({ mode: 'add', dayIndex: activeDayIdx, prefill: { startTime: suggestedStart, duration: 30 } });
  };

  document.getElementById('btn-add-stop-manual')?.addEventListener('click', openAddStopSmart);
  document.getElementById('btn-empty-add-stop')?.addEventListener('click', openAddStopSmart);
  document.getElementById('btn-bottom-add-stop')?.addEventListener('click', openAddStopSmart);

  // Quick Place Search
  const searchInput = document.getElementById('quick-place-search');
  const dropdown = document.getElementById('quick-search-dropdown');
  let searchDebounce = null;

  searchInput?.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    clearTimeout(searchDebounce);
    if (!q) {
      dropdown.classList.add('hidden');
      return;
    }
    searchDebounce = setTimeout(async () => {
      dropdown.classList.remove('hidden');
      dropdown.innerHTML = `<div style="padding:12px;font-size:12.5px;color:var(--text-muted);">搜尋中...</div>`;
      const results = await mapManager.searchPlaces(q);
      if (results.length === 0) {
        dropdown.innerHTML = `
          <div style="padding:12px;font-size:12.5px;color:var(--text-muted);">
            搵唔到「${escapeHtml(q)}」，可以按右邊「＋ 新增」手動加入。
          </div>`;
        return;
      }
      dropdown.innerHTML = results
        .map(
          (r, i) => `
          <button class="search-result-item" data-result-idx="${i}">
            <div>
              <div class="search-result-name">${escapeHtml(r.name)}</div>
              <div class="search-result-addr">${escapeHtml(r.address || '')}</div>
            </div>
            <span class="search-result-badge">${escapeHtml(r.source || '地點')}</span>
          </button>`
        )
        .join('') + (!mapManager.googleReady ? `
          <button type="button" class="search-result-item" id="btn-quick-enable-gmaps" style="background:var(--amber-soft);">
            <div style="font-size:12px;font-weight:700;color:var(--text-primary);">🗺️ 貼入 Google Maps API Key 解鎖全球繁體精準搜尋 →</div>
          </button>` : '');

      document.getElementById('btn-quick-enable-gmaps')?.addEventListener('click', () => {
        dropdown.classList.add('hidden');
        openApiSettingsModal();
      });

      dropdown.querySelectorAll('.search-result-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = results[Number(btn.dataset.resultIdx)];
          dropdown.classList.add('hidden');
          searchInput.value = '';
          const day = store.getActiveDay();
          const lastStop = day?.stops[day.stops.length - 1];
          const nextStart = lastStop?.startTime
            ? addMinutesToTime(lastStop.startTime, (lastStop.duration || 30) + 30)
            : '10:00';
          const added = store.addStop(activeDayIdx, {
            name: item.name,
            address: item.address,
            lat: item.lat,
            lng: item.lng,
            category: item.category || 'sightseeing',
            startTime: nextStart,
            duration: 30,
          });
          if (added) {
            mapManager.focusStop(added);
            showToast(`已加入「${added.name}」到 Day ${activeDayIdx + 1}`);
          }
        });
      });
    }, 260);
  });

  document.addEventListener('click', (e) => {
    if (dropdown && !dropdown.contains(e.target) && e.target !== searchInput) {
      dropdown.classList.add('hidden');
    }
  });

  // Stop card click, action buttons & drag-and-drop
  const timeline = document.getElementById('timeline-list');
  if (!timeline) return;

  let dragFromIndex = null;

  timeline.querySelectorAll('.stop-card').forEach((card) => {
    const stopId = card.dataset.stopId;
    const stopIdx = Number(card.dataset.stopIndex);

    card.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      store.selectStop(stopId, false);
      const sel = store.getSelectedStop();
      if (sel) mapManager.focusStop(sel.stop);
    });

    card.addEventListener('dragstart', (e) => {
      dragFromIndex = stopIdx;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      timeline.querySelectorAll('.drag-over').forEach((c) => c.classList.remove('drag-over'));
      dragFromIndex = null;
    });

    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (dragFromIndex !== null && dragFromIndex !== stopIdx) {
        card.classList.add('drag-over');
      }
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });

    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      if (dragFromIndex !== null && dragFromIndex !== stopIdx) {
        store.reorderStops(activeDayIdx, dragFromIndex, stopIdx);
        showToast('已更新行程順序');
      }
    });
  });

  timeline.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    e.stopPropagation();

    const action = btn.dataset.action;
    const stopId = btn.dataset.stopId;
    const day = store.getActiveDay();

    if (action === 'edit-stop') {
      const stop = day?.stops.find((s) => s.id === stopId);
      if (stop) openStopModal({ mode: 'edit', stop, dayIndex: activeDayIdx });
    } else if (action === 'pick-sticker') {
      const stop = day?.stops.find((s) => s.id === stopId);
      if (stop) openStickerPickerModal(stop);
    } else if (action === 'delete-stop') {
      const stop = day?.stops.find((s) => s.id === stopId);
      if (stop && confirm(`確定刪除「${stop.name}」？`)) {
        store.deleteStop(stopId);
        showToast('已刪除景點');
      }
    } else if (action === 'move-up') {
      const i = Number(btn.dataset.index);
      store.reorderStops(activeDayIdx, i, i - 1);
    } else if (action === 'move-down') {
      const i = Number(btn.dataset.index);
      store.reorderStops(activeDayIdx, i, i + 1);
    } else if (action === 'edit-transit') {
      const fromStop = day?.stops.find((s) => s.id === btn.dataset.fromId);
      const toStop = day?.stops.find((s) => s.id === btn.dataset.toId);
      if (fromStop && toStop) openEditTransitModal(fromStop, toStop);
    } else if (action === 'open-flight') {
      const fromStop = day?.stops.find((s) => s.id === btn.dataset.fromId);
      const toStop = day?.stops.find((s) => s.id === btn.dataset.toId);
      if (fromStop && toStop) openFlightStatusModal(fromStop, toStop);
    } else if (action === 'open-leg-nav') {
      const fromStop = day?.stops.find((s) => s.id === btn.dataset.fromId);
      const toStop = day?.stops.find((s) => s.id === btn.dataset.toId);
      if (fromStop && toStop) openRouteNavModal(fromStop, toStop);
    } else if (action === 'open-place-nav') {
      const stop = day?.stops.find((s) => s.id === stopId);
      if (stop) openPlaceNavModal(stop);
    } else if (action === 'embed-stop') {
      store.selectStop(stopId, false);
      store.setPreferredMapView('embed');
      mapManager.setViewMode('embed');
      // On mobile, switch to map tab too
      if (window.innerWidth <= 900) setMobileView('map');
    }
  });

  timeline.addEventListener('change', (e) => {
    const sel = e.target.closest('.transit-mode-select');
    if (!sel) return;
    store.setTransportMode(sel.dataset.modeStopId, sel.value);
  });
}

// ================= TAB 2: BUDGET =================
function renderBudgetTab() {
  const trip = store.getActiveTrip();
  if (!trip) return;

  // Map stop categories to expense categories
  const stopToExpCat = {
    sightseeing: 'sightseeing',
    food: 'food',
    cafe: 'food',
    shopping: 'shopping',
    hotel: 'accommodation',
    transport: 'flight',
    other: 'other',
  };

  const homeCurrency = store.settings.homeCurrency || 'MOP';
  const rates = store.settings.exchangeRates;

  const totalsByCat = {};
  Object.keys(EXPENSE_CATEGORIES).forEach((k) => (totalsByCat[k] = 0));

  let stopsTotal = 0;
  trip.days.forEach((d) => {
    d.stops.forEach((s) => {
      const raw = Number(s.cost) || 0;
      if (raw > 0) {
        const inTripCur = convertCurrency(raw, s.costCurrency || trip.currency, trip.currency, rates);
        stopsTotal += inTripCur;
        const cat = stopToExpCat[s.category] || 'other';
        totalsByCat[cat] += inTripCur;
      }
    });
  });

  let extraTotal = 0;
  (trip.expenses || []).forEach((exp) => {
    const raw = Number(exp.amount) || 0;
    const inTripCur = convertCurrency(raw, exp.currency || trip.currency, trip.currency, rates);
    extraTotal += inTripCur;
    const cat = totalsByCat[exp.category] != null ? exp.category : 'other';
    totalsByCat[cat] += inTripCur;
  });

  const grandTotal = stopsTotal + extraTotal;
  const target = Number(trip.budgetTarget) || 0;
  const pct = target > 0 ? Math.min(100, Math.round((grandTotal / target) * 100)) : 0;
  const isOver = target > 0 && grandTotal > target;

  const needsConvert = trip.currency !== homeCurrency;
  const grandConverted = formatConvertedBadge(grandTotal, trip.currency, homeCurrency, rates);
  const targetConverted = target > 0 ? formatConvertedBadge(target, trip.currency, homeCurrency, rates) : '';
  const diffConverted = target > 0 ? formatConvertedBadge(Math.abs(grandTotal - target), trip.currency, homeCurrency, rates) : '';

  // Reference exchange rate line (e.g. 100 JPY ≈ MOP$5.24 or 1 HKD ≈ MOP$1.03)
  const sampleBase = (trip.currency === 'JPY' || trip.currency === 'KRW') ? 100 : 1;
  const calcSourceCur = needsConvert ? trip.currency : 'JPY';
  const calcSampleBase = (calcSourceCur === 'JPY' || calcSourceCur === 'KRW') ? 100 : 1;
  const rateSampleVal = convertCurrency(calcSampleBase, calcSourceCur, homeCurrency, rates);
  const updatedTimeStr = store.settings.exchangeRatesUpdatedAt
    ? new Date(store.settings.exchangeRatesUpdatedAt).toLocaleString('zh-HK', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '內建參考值';

  const homeCurOpts = Object.entries(CURRENCIES)
    .map(([k, v]) => `<option value="${k}" ${k === homeCurrency ? 'selected' : ''}>${v.label}</option>`)
    .join('');

  const calcFromOpts = Object.entries(CURRENCIES)
    .map(([k, v]) => `<option value="${k}" ${k === calcSourceCur ? 'selected' : ''}>${k}</option>`)
    .join('');

  const catBarsHtml = Object.entries(EXPENSE_CATEGORIES)
    .filter(([k]) => totalsByCat[k] > 0)
    .sort((a, b) => totalsByCat[b[0]] - totalsByCat[a[0]])
    .map(([k, meta]) => {
      const val = totalsByCat[k];
      const barPct = grandTotal > 0 ? Math.round((val / grandTotal) * 100) : 0;
      const conv = formatConvertedBadge(val, trip.currency, homeCurrency, rates);
      return `
        <div class="cat-bar-row">
          <div class="cat-bar-label">
            <span>${meta.emoji} ${meta.label}</span>
            <strong>${formatMoney(val, trip.currency)}${conv ? ` <span class="converted-sub">(${conv})</span>` : ''} · ${barPct}%</strong>
          </div>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${barPct}%;background:${meta.color}"></div>
          </div>
        </div>
      `;
    })
    .join('') || `<p style="font-size:12.5px;color:var(--text-muted);margin:0;">暫未記錄任何開支。</p>`;

  const expensesHtml = (trip.expenses || [])
    .map((e) => {
      const meta = EXPENSE_CATEGORIES[e.category] || EXPENSE_CATEGORIES.other;
      const expCur = e.currency || trip.currency;
      const conv = formatConvertedBadge(e.amount, expCur, homeCurrency, rates);
      return `
        <div class="expense-item">
          <div>
            <div style="font-weight:600;">${meta.emoji} ${escapeHtml(e.title)}</div>
            ${e.note ? `<div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(e.note)}</div>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;text-align:right;">
            <div>
              <strong>${formatMoney(e.amount, expCur)}</strong>
              ${conv ? `<div class="converted-sub" style="margin:0;">${conv}</div>` : ''}
            </div>
            <button class="stop-mini-btn danger" data-del-expense="${e.id}" title="刪除">
              <span class="icon icon-sm">${ICONS.trash}</span>
            </button>
          </div>
        </div>
      `;
    })
    .join('') || `<p style="font-size:12.5px;color:var(--text-muted);margin:0;">可新增機票、酒店、Wi-Fi 卡等固定開支。</p>`;

  const expCurOpts = Object.entries(CURRENCIES)
    .map(([k]) => `<option value="${k}" ${k === trip.currency ? 'selected' : ''}>${k}</option>`)
    .join('');

  els.paneContent.innerHTML = `
    <div class="budget-summary-card">
      <div class="kawaii-tab-banner">
        <div>
          <div class="budget-total-label">預計總開支（景點估算 + 固定開支）</div>
          <div class="budget-total-value">${formatMoney(grandTotal, trip.currency)}</div>
          ${grandConverted ? `<div style="font-size:14px;font-weight:650;opacity:0.95;margin-top:2px;">自動換算（${homeCurrency}）：${grandConverted}</div>` : ''}
        </div>
        ${MASCOT_BUDGET}
      </div>
      ${target > 0 ? `
        <div class="budget-progress-track">
          <div class="budget-progress-fill ${isOver ? 'over' : ''}" style="width:${pct}%"></div>
        </div>
        <div class="budget-progress-meta">
          <span>預算上限：${formatMoney(target, trip.currency)}${targetConverted ? ` (${targetConverted})` : ''}</span>
          <span>${isOver ? `超出 ${formatMoney(grandTotal - target, trip.currency)}` : `尚餘 ${formatMoney(target - grandTotal, trip.currency)}`}${diffConverted ? ` (${diffConverted})` : ''}</span>
        </div>
      ` : `<div style="font-size:12px;opacity:0.85;margin-top:6px;">點上方編輯按鈕可設定預算上限</div>`}
    </div>

    <div class="fx-card">
      <div class="card-box-title" style="margin-bottom:8px;">
        <span>💱 匯率自動換算</span>
        <span class="fx-rate-badge">${calcSampleBase} ${calcSourceCur} ≈ ${formatMoney(rateSampleVal, homeCurrency, 2)}</span>
      </div>

      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
        <label style="font-size:12px;color:var(--text-secondary);white-space:nowrap;">換算基準貨幣：</label>
        <select id="select-home-currency" class="form-select" style="padding:5px 8px;font-size:12.5px;">
          ${homeCurOpts}
        </select>
      </div>

      <div class="fx-calc-grid">
        <div class="fx-calc-box">
          <select id="fx-from-cur" class="form-select" style="padding:4px 6px;font-size:12px;">
            ${calcFromOpts}
          </select>
          <input id="fx-from-val" class="form-input" type="number" min="0" step="any" value="${calcSampleBase * 10}" placeholder="輸入金額" />
        </div>
        <span class="icon" style="color:var(--text-muted);margin-top:18px;">${ICONS.arrowLeftRight}</span>
        <div class="fx-calc-box">
          <div style="font-size:12px;font-weight:650;color:var(--text-secondary);padding:5px 2px;">${CURRENCIES[homeCurrency]?.label || homeCurrency}</div>
          <input id="fx-to-val" class="form-input" type="number" min="0" step="any" value="${Number(convertCurrency(calcSampleBase * 10, calcSourceCur, homeCurrency, rates).toFixed(2))}" />
        </div>
      </div>

      <div class="fx-meta-row">
        <span>來源：${escapeHtml(store.settings.exchangeRatesSource)}（${escapeHtml(updatedTimeStr)}）</span>
        <button class="btn btn-sm" id="btn-refresh-rates" type="button">
          <span class="icon icon-sm">${ICONS.refresh}</span>更新即時匯率
        </button>
      </div>
    </div>

    <div class="card-box">
      <h3 class="card-box-title">
        <span>開支分類統計</span>
        <span style="font-size:11.5px;font-weight:500;color:var(--text-muted);">行程景點佔 ${formatMoney(stopsTotal, trip.currency)}</span>
      </h3>
      ${catBarsHtml}
    </div>

    <div class="card-box">
      <h3 class="card-box-title"><span>固定 / 額外開支記錄（支援多幣別）</span></h3>
      <form id="form-add-expense" style="display:grid;grid-template-columns:1fr 82px 92px;gap:7px;margin-bottom:12px;">
        <input class="form-input" name="title" placeholder="項目（如：機票、酒店）" required />
        <select class="form-select" name="currency" aria-label="開支貨幣" style="padding:8px 6px;">${expCurOpts}</select>
        <input class="form-input" name="amount" type="number" min="0" step="any" placeholder="金額" required />
        <select class="form-select" name="category" style="grid-column:1 / 3;">
          ${Object.entries(EXPENSE_CATEGORIES).map(([k, v]) => `<option value="${k}">${v.emoji} ${v.label}</option>`).join('')}
        </select>
        <button class="btn btn-primary" type="submit">＋ 記一筆</button>
      </form>
      ${expensesHtml}
    </div>
  `;

  // Currency converter bindings
  document.getElementById('select-home-currency')?.addEventListener('change', (e) => {
    store.setHomeCurrency(e.target.value);
    showToast(`已切換自動換算貨幣為 ${e.target.value}`);
  });

  const fxFromCur = document.getElementById('fx-from-cur');
  const fxFromVal = document.getElementById('fx-from-val');
  const fxToVal = document.getElementById('fx-to-val');

  const syncFromTo = () => {
    const v = Number(fxFromVal.value) || 0;
    const out = convertCurrency(v, fxFromCur.value, homeCurrency, store.settings.exchangeRates);
    fxToVal.value = out ? Number(out.toFixed(2)) : '';
  };
  const syncToFrom = () => {
    const v = Number(fxToVal.value) || 0;
    const out = convertCurrency(v, homeCurrency, fxFromCur.value, store.settings.exchangeRates);
    fxFromVal.value = out ? Number(out.toFixed(2)) : '';
  };

  fxFromCur?.addEventListener('change', syncFromTo);
  fxFromVal?.addEventListener('input', syncFromTo);
  fxToVal?.addEventListener('input', syncToFrom);

  document.getElementById('btn-refresh-rates')?.addEventListener('click', async () => {
    showToast('正在更新即時市場匯率...');
    const res = await store.fetchLiveExchangeRates(true);
    if (res.ok) showToast('匯率已更新至最新市場報價！');
    else showToast('暫時無法連線匯率伺服器，目前繼續使用參考匯率');
  });

  document.getElementById('form-add-expense')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.addExpense({
      title: fd.get('title'),
      amount: fd.get('amount'),
      currency: fd.get('currency'),
      category: fd.get('category'),
      note: '',
    });
    showToast('已新增開支項目');
  });

  els.paneContent.querySelectorAll('[data-del-expense]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteExpense(btn.dataset.delExpense);
    });
  });
}

// ================= TAB 3: CHECKLIST =================
function renderChecklistTab() {
  const trip = store.getActiveTrip();
  if (!trip) return;
  const items = trip.checklist || [];
  const doneCount = items.filter((c) => c.done).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  // Group by category
  const groups = {};
  items.forEach((it) => {
    const cat = it.category || '其他';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(it);
  });

  const groupsHtml = Object.entries(groups)
    .map(
      ([cat, list]) => `
        <div class="checklist-group-title">${escapeHtml(cat)} (${list.filter((x) => x.done).length}/${list.length})</div>
        ${list
          .map(
            (it) => `
          <div class="checklist-item ${it.done ? 'done' : ''}">
            <label>
              <input type="checkbox" data-toggle-chk="${it.id}" ${it.done ? 'checked' : ''} />
              <span>${escapeHtml(it.text)}</span>
            </label>
            <button class="stop-mini-btn danger" data-del-chk="${it.id}" title="刪除">
              <span class="icon icon-sm">${ICONS.trash}</span>
            </button>
          </div>`
          )
          .join('')}
      `
    )
    .join('') || `<p style="font-size:13px;color:var(--text-muted);">暫無清單項目，可快速套用旅遊必備清單！</p>`;

  els.paneContent.innerHTML = `
    <div class="card-box">
      <div class="kawaii-tab-banner" style="margin-bottom:10px;">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <strong>出發準備進度：${doneCount} / ${items.length} (${pct}%)</strong>
            <button class="btn btn-sm" id="btn-apply-packing-tpl">＋ 套用常用清單</button>
          </div>
          <div class="checklist-progress" style="margin-bottom:0;">
            <div class="checklist-progress-bar">
              <div class="checklist-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </div>
        ${MASCOT_CHECKLIST}
      </div>

      <form id="form-add-chk" style="display:grid;grid-template-columns:1fr 110px auto;gap:6px;">
        <input class="form-input" name="text" placeholder="新增行前準備或行李項目..." required />
        <select class="form-select" name="category">
          <option value="證件財務">證件財務</option>
          <option value="預訂確認">預訂確認</option>
          <option value="電子產品">電子產品</option>
          <option value="衣物用品" selected>衣物用品</option>
        </select>
        <button class="btn btn-primary btn-sm" type="submit">加入</button>
      </form>
    </div>

    ${groupsHtml}
  `;

  document.getElementById('btn-apply-packing-tpl')?.addEventListener('click', () => {
    store.applyPackingTemplate(PACKING_TEMPLATE);
    showToast('已加入常用行前清單項目');
  });

  document.getElementById('form-add-chk')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.addChecklistItem(fd.get('text'), fd.get('category'));
  });

  els.paneContent.querySelectorAll('[data-toggle-chk]').forEach((cb) => {
    cb.addEventListener('change', () => store.toggleChecklistItem(cb.dataset.toggleChk));
  });

  els.paneContent.querySelectorAll('[data-del-chk]').forEach((btn) => {
    btn.addEventListener('click', () => store.deleteChecklistItem(btn.dataset.delChk));
  });
}

// ================= TAB 4: NOTES =================
function renderNotesTab() {
  const trip = store.getActiveTrip();
  if (!trip) return;

  els.paneContent.innerHTML = `
    <div class="card-box">
      <div class="kawaii-tab-banner" style="margin-bottom:10px;">
        <div>
          <h3 class="card-box-title" style="margin-bottom:3px;">旅程備忘錄與航班酒店資料</h3>
          <span style="font-size:11.5px;font-weight:500;color:var(--text-muted);">記低航班、訂位同手信清單 · 輸入即自動儲存</span>
        </div>
        ${MASCOT_NOTES}
      </div>
      <textarea
        id="trip-notes-textarea"
        class="notes-textarea"
        placeholder="記低航班編號、酒店 Check-in 資訊、餐廳訂位號碼、緊急聯絡電話或想買嘅手信清單..."
      >${escapeHtml(trip.notes || '')}</textarea>
    </div>
  `;

  let debounce = null;
  document.getElementById('trip-notes-textarea')?.addEventListener('input', (e) => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      store.updateNotes(e.target.value);
    }, 300);
  });
}

// ================= MODALS =================
function closeModal() {
  els.modalRoot.innerHTML = '';
}

function openModal(title, bodyHtml, footerHtml) {
  els.modalRoot.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-dialog" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button class="btn btn-ghost btn-icon" id="modal-close-btn">
            <span class="icon icon-sm">${ICONS.close}</span>
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;
  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
}

// 1. Add / Edit Stop Modal
function openStopModal({ mode = 'add', stop = null, dayIndex = 0, prefill = {} }) {
  const trip = store.getActiveTrip();
  if (!trip) return;

  const data = stop || {
    name: prefill.name || '',
    category: prefill.category || 'sightseeing',
    startTime: prefill.startTime || '10:00',
    duration: prefill.duration ?? 30,
    address: prefill.address || '',
    lat: prefill.lat ?? '',
    lng: prefill.lng ?? '',
    cost: prefill.cost || 0,
    notes: prefill.notes || '',
  };

  // Parse startTime for 30-min quick slot selector + double-click exact minute input
  const rawStart = (data.startTime || '10:00').trim();
  const [initHStr, initMStr] = rawStart.includes(':') ? rawStart.split(':') : ['10', '00'];
  let curHour = String(Math.min(23, Math.max(0, Number(initHStr) || 0))).padStart(2, '0');
  let curMin = String(Math.min(59, Math.max(0, Number(initMStr) || 0))).padStart(2, '0');
  const initialTimeVal = `${curHour}:${curMin}`;

  const halfHourSlots = [];
  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0');
    halfHourSlots.push(`${hh}:00`, `${hh}:30`);
  }
  const hasCustomMinute = curMin !== '00' && curMin !== '30';
  const timeSlotOptionsHtml =
    (hasCustomMinute ? `<option value="${initialTimeVal}" data-custom-time="1" selected>${initialTimeVal}（精準）</option>` : '') +
    halfHourSlots
      .map((slot) => `<option value="${slot}" ${!hasCustomMinute && slot === initialTimeVal ? 'selected' : ''}>${slot}</option>`)
      .join('');

  const dayOptions = trip.days
    .map((d, i) => `<option value="${i}" ${i === dayIndex ? 'selected' : ''}>Day ${i + 1}${d.title ? ` · ${escapeHtml(d.title)}` : ''}</option>`)
    .join('');

  const catOptions = Object.entries(CATEGORIES)
    .map(([k, v]) => `<option value="${k}" ${k === data.category ? 'selected' : ''}>${v.emoji} ${v.label}</option>`)
    .join('');

  const curTransport = normalizeTransportMode(data.transportToNext);
  const transportOptions = Object.entries(TRANSPORT_MODES)
    .map(([k, v]) => `<option value="${k}" ${k === curTransport ? 'selected' : ''}>${v.emoji} ${v.label}</option>`)
    .join('');

  const curCostCurrency = data.costCurrency || trip.currency || 'MOP';
  const costCurrencyOpts = Object.entries(CURRENCIES)
    .map(([k, v]) => `<option value="${k}" ${k === curCostCurrency ? 'selected' : ''}>${v.label}</option>`)
    .join('');

  const curSticker = data.sticker || '';
  const stickerSelectOpts = `<option value="" ${!curSticker ? 'selected' : ''}>✨ 自動按景點配對最可愛圖案</option>` +
    Object.entries(STOP_STICKERS)
      .map(([k, v]) => `<option value="${k}" ${k === curSticker ? 'selected' : ''}>${v.label}</option>`)
      .join('');

  openModal(
    mode === 'edit' ? '編輯景點行程' : '新增景點到行程',
    `
      <div class="form-field" style="position:relative;">
        <label class="form-label">搜尋地點（支援貼上 Google Maps 網址自動解析座標）</label>
        <input class="form-input" id="modal-place-search" placeholder="輸入景點／機場名稱，或直接貼上 Google Maps 連結..." autocomplete="off" />
        <div class="search-dropdown hidden" id="modal-search-dropdown"></div>
      </div>

      <form id="stop-form">
        <div class="form-grid">
          <div class="form-field full">
            <label class="form-label">景點 / 餐廳名稱 *</label>
            <input class="form-input" name="name" value="${escapeHtml(data.name)}" required placeholder="例如：淺草寺、築地市場" />
          </div>

          <div class="form-field">
            <label class="form-label">所屬日子</label>
            <select class="form-select" name="dayIndex">${dayOptions}</select>
          </div>

          <div class="form-field">
            <label class="form-label">分類</label>
            <select class="form-select" name="category">${catOptions}</select>
          </div>

          <div class="form-field">
            <label class="form-label">到達 / 開始時間</label>
            <div class="time-picker-row">
              <select class="form-select time-slot-select" id="stop-time-slot" aria-label="每 30 分鐘選擇到達時間">
                ${timeSlotOptionsHtml}
              </select>
              <div class="minute-fine-wrap" title="雙擊分鐘數可精準修改（例如改為 43）">
                <span class="minute-fine-colon">:</span>
                <button type="button" class="minute-fine-btn" id="btn-minute-fine" aria-label="雙擊精準修改分鐘">${curMin}</button>
                <input
                  type="number"
                  class="minute-fine-input hidden"
                  id="input-minute-fine"
                  min="0"
                  max="59"
                  step="1"
                  inputmode="numeric"
                  value="${Number(curMin)}"
                  aria-label="精準分鐘數"
                />
              </div>
              <input type="hidden" name="startTime" id="stop-start-time-hidden" value="${initialTimeVal}" />
            </div>
            <div class="field-hint">每 30 分鐘快選 · 雙擊分鐘數可精準改（如 43）</div>
          </div>

          <div class="form-field">
            <label class="form-label">預計停留（分鐘）</label>
            <input class="form-input" type="number" name="duration" min="1" step="1" value="${Math.max(1, Number(data.duration) || 30)}" />
            <div class="field-hint">預設 30 分鐘 · 可微調至每 1 分鐘</div>
          </div>

          <div class="form-field full">
            <label class="form-label">地址 / 位置描述</label>
            <input class="form-input" name="address" value="${escapeHtml(data.address || '')}" placeholder="輸入地址方便 Google Maps 導航" />
          </div>

          <div class="form-field">
            <label class="form-label">緯度 (Lat，地圖標記用)</label>
            <input class="form-input" name="lat" type="number" step="any" value="${data.lat ?? ''}" placeholder="如 35.7111" />
          </div>

          <div class="form-field">
            <label class="form-label">經度 (Lng，地圖標記用)</label>
            <input class="form-input" name="lng" type="number" step="any" value="${data.lng ?? ''}" placeholder="如 139.7963" />
          </div>

          <div class="form-field">
            <label class="form-label">預計花費</label>
            <input class="form-input" id="stop-cost-input" name="cost" type="number" min="0" step="any" value="${Number(data.cost) || 0}" />
          </div>

          <div class="form-field">
            <label class="form-label">花費貨幣</label>
            <select class="form-select" id="stop-currency-select" name="costCurrency">${costCurrencyOpts}</select>
          </div>

          <div class="form-field full" id="stop-cost-preview" style="margin-top:-6px;font-size:12px;font-weight:600;color:var(--brand);"></div>

          <div class="form-field">
            <label class="form-label">前往下一站交通方式</label>
            <select class="form-select" name="transportToNext">${transportOptions}</select>
          </div>

          <div class="form-field">
            <label class="form-label">景點可愛貼紙</label>
            <select class="form-select" name="sticker">${stickerSelectOpts}</select>
          </div>

          <div class="form-field full">
            <label class="form-label">備註（必食推介、訂位編號、貼士）</label>
            <textarea class="form-textarea" name="notes" rows="3" placeholder="寫低你嘅行程貼士...">${escapeHtml(data.notes || '')}</textarea>
          </div>
        </div>
      </form>
    `,
    `
      <button class="btn" id="btn-cancel-stop">取消</button>
      <button class="btn btn-primary" id="btn-save-stop">${mode === 'edit' ? '儲存變更' : '加入行程'}</button>
    `
  );

  // Modal search autocomplete
  const mSearch = document.getElementById('modal-place-search');
  const mDrop = document.getElementById('modal-search-dropdown');
  const form = document.getElementById('stop-form');

  // 30-min quick slot + double-click / double-tap exact minute logic
  const timeSlotSel = document.getElementById('stop-time-slot');
  const btnMinFine = document.getElementById('btn-minute-fine');
  const inputMinFine = document.getElementById('input-minute-fine');
  const hiddenStartTime = document.getElementById('stop-start-time-hidden');

  const syncStartTime = (hh, mm) => {
    curHour = String(Math.min(23, Math.max(0, Number(hh) || 0))).padStart(2, '0');
    curMin = String(Math.min(59, Math.max(0, Number(mm) || 0))).padStart(2, '0');
    const combined = `${curHour}:${curMin}`;
    if (hiddenStartTime) hiddenStartTime.value = combined;
    if (btnMinFine) btnMinFine.textContent = curMin;
    if (inputMinFine && document.activeElement !== inputMinFine) {
      inputMinFine.value = Number(curMin);
    }

    if (timeSlotSel) {
      const oldCustom = timeSlotSel.querySelector('option[data-custom-time="1"]');
      if (oldCustom) oldCustom.remove();
      if (curMin !== '00' && curMin !== '30') {
        const opt = document.createElement('option');
        opt.value = combined;
        opt.dataset.customTime = '1';
        opt.textContent = `${combined}（精準）`;
        timeSlotSel.insertBefore(opt, timeSlotSel.firstChild);
      }
      timeSlotSel.value = combined;
    }
  };

  timeSlotSel?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val && val.includes(':')) {
      const [h, m] = val.split(':');
      syncStartTime(h, m);
    }
  });

  const enterFineMinuteEdit = () => {
    if (!btnMinFine || !inputMinFine) return;
    btnMinFine.classList.add('hidden');
    inputMinFine.classList.remove('hidden');
    inputMinFine.value = curMin;
    inputMinFine.focus();
    inputMinFine.select();
  };

  const commitFineMinuteEdit = () => {
    if (!btnMinFine || !inputMinFine) return;
    const parsed = Math.min(59, Math.max(0, Math.floor(Number(inputMinFine.value) || 0)));
    syncStartTime(curHour, parsed);
    inputMinFine.classList.add('hidden');
    btnMinFine.classList.remove('hidden');
  };

  // Works reliably on BOTH desktop mouse double-click AND mobile/Duo double-tap!
  let lastMinTap = 0;
  btnMinFine?.addEventListener('dblclick', (e) => {
    e.preventDefault();
    enterFineMinuteEdit();
  });
  btnMinFine?.addEventListener('click', () => {
    const now = Date.now();
    if (now - lastMinTap < 420) {
      lastMinTap = 0;
      enterFineMinuteEdit();
    } else {
      lastMinTap = now;
    }
  });

  inputMinFine?.addEventListener('input', () => {
    const raw = inputMinFine.value.trim();
    if (raw === '') return;
    const clamped = Math.min(59, Math.max(0, Math.floor(Number(raw) || 0)));
    curMin = String(clamped).padStart(2, '0');
    if (hiddenStartTime) hiddenStartTime.value = `${curHour}:${curMin}`;
  });
  inputMinFine?.addEventListener('blur', commitFineMinuteEdit);
  inputMinFine?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitFineMinuteEdit();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      inputMinFine.value = curMin;
      commitFineMinuteEdit();
    }
  });

  const costInput = document.getElementById('stop-cost-input');
  const costCurSel = document.getElementById('stop-currency-select');
  const costPreview = document.getElementById('stop-cost-preview');

  const updateCostPreview = () => {
    if (!costPreview) return;
    const val = Number(costInput?.value) || 0;
    const cur = costCurSel?.value || trip.currency;
    const home = store.settings.homeCurrency || 'MOP';
    if (val > 0 && cur !== home) {
      const badge = formatConvertedBadge(val, cur, home, store.settings.exchangeRates);
      costPreview.textContent = `💱 自動換算（${home}）：${badge}`;
    } else {
      costPreview.textContent = '';
    }
  };
  costInput?.addEventListener('input', updateCostPreview);
  costCurSel?.addEventListener('change', updateCostPreview);
  updateCostPreview();

  let timer = null;

  mSearch?.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    clearTimeout(timer);
    if (!q) { mDrop.classList.add('hidden'); return; }
    timer = setTimeout(async () => {
      mDrop.classList.remove('hidden');
      mDrop.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--text-muted);">搜尋中...</div>`;
      const results = await mapManager.searchPlaces(q);
      if (!results.length) {
        mDrop.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--text-muted);">搵唔到結果，可直接手動填寫。</div>`;
        return;
      }
      mDrop.innerHTML = results
        .map((r, i) => `
          <button type="button" class="search-result-item" data-idx="${i}">
            <div>
              <div class="search-result-name">${escapeHtml(r.name)}</div>
              <div class="search-result-addr">${escapeHtml(r.address || '')}</div>
            </div>
            <span class="search-result-badge">${escapeHtml(r.source || '')}</span>
          </button>`)
        .join('') + (!mapManager.googleReady ? `
          <button type="button" class="search-result-item" id="btn-modal-enable-gmaps" style="background:var(--amber-soft);">
            <div style="font-size:12px;font-weight:700;color:var(--text-primary);">🗺️ 改用原生 Google Maps 繁體搜尋（設定 API Key）→</div>
          </button>` : '');
      document.getElementById('btn-modal-enable-gmaps')?.addEventListener('click', () => {
        openApiSettingsModal();
      });
      mDrop.querySelectorAll('.search-result-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = results[Number(btn.dataset.idx)];
          form.name.value = item.name;
          form.address.value = item.address || '';
          if (item.lat != null) form.lat.value = item.lat;
          if (item.lng != null) form.lng.value = item.lng;
          mDrop.classList.add('hidden');
          mSearch.value = '';
        });
      });
    }, 250);
  });

  document.getElementById('btn-cancel-stop')?.addEventListener('click', closeModal);
  document.getElementById('btn-save-stop')?.addEventListener('click', () => {
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const payload = {
      name: fd.get('name'),
      category: fd.get('category'),
      startTime: fd.get('startTime'),
      duration: Math.max(1, Number(fd.get('duration')) || 30),
      address: fd.get('address'),
      lat: fd.get('lat') !== '' ? Number(fd.get('lat')) : null,
      lng: fd.get('lng') !== '' ? Number(fd.get('lng')) : null,
      cost: Number(fd.get('cost')) || 0,
      costCurrency: fd.get('costCurrency') || trip.currency || 'MOP',
      sticker: fd.get('sticker') || '',
      transportToNext: normalizeTransportMode(fd.get('transportToNext')),
      notes: fd.get('notes'),
    };
    const targetDay = Number(fd.get('dayIndex'));

    if (mode === 'edit' && stop) {
      store.updateStop(stop.id, payload, targetDay);
      showToast('已更新景點資料');
    } else {
      const added = store.addStop(targetDay, payload);
      if (added) mapManager.focusStop(added);
      showToast(`已加入「${payload.name}」`);
    }
    closeModal();
  });
}

// 2. New / Edit Trip Modal (supports multiple destinations for cross-country trips!)
function openTripModal(mode = 'create') {
  const trip = mode === 'edit' ? store.getActiveTrip() : null;
  const curOpts = Object.entries(CURRENCIES)
    .map(([k, v]) => `<option value="${k}" ${(trip?.currency || 'MOP') === k ? 'selected' : ''}>${v.label}</option>`)
    .join('');

  let destTags = trip ? [...getTripDestinations(trip)] : [];

  openModal(
    mode === 'edit' ? '編輯旅程設定' : '建立全新旅程',
    `
      <form id="trip-form">
        <div class="form-grid">
          <div class="form-field full">
            <label class="form-label">旅程名稱 *</label>
            <input class="form-input" name="title" required value="${escapeHtml(trip?.title || '')}" placeholder="例如：芬蘭愛莎尼亞 9 日雪國遊" />
          </div>

          <div class="form-field full">
            <label class="form-label">目的地（支援加入多個國家或城市）</label>
            <div class="dest-tags-box" id="trip-dest-tags"></div>
            <div class="dest-add-row">
              <input class="form-input" id="trip-dest-input" type="text" placeholder="輸入國家或城市後按「＋ 加入」（如：芬蘭、愛莎尼亞）" />
              <button type="button" class="btn btn-sm" id="btn-add-dest-tag">＋ 加入</button>
            </div>
            <div class="field-hint">可逐個加入多個國家或城市，亦可用逗號一次輸入（例如：芬蘭、愛莎尼亞、瑞典）</div>
          </div>

          <div class="form-field">
            <label class="form-label">出發日期</label>
            <input class="form-input" type="date" name="startDate" value="${escapeHtml(trip?.startDate || new Date().toISOString().slice(0, 10))}" />
          </div>
          ${mode === 'create' ? `
          <div class="form-field">
            <label class="form-label">行程天數</label>
            <input class="form-input" type="number" name="numDays" min="1" max="30" value="4" />
          </div>` : ''}
          <div class="form-field">
            <label class="form-label">貨幣單位</label>
            <select class="form-select" name="currency">${curOpts}</select>
          </div>
          <div class="form-field ${mode === 'edit' ? 'full' : ''}">
            <label class="form-label">總預算上限</label>
            <input class="form-input" type="number" name="budgetTarget" min="0" value="${trip?.budgetTarget ?? 15000}" />
          </div>
        </div>
      </form>
    `,
    `
      ${mode === 'edit' && store.state.trips.length > 1 ? `<button class="btn btn-danger-ghost" id="btn-delete-trip" style="margin-right:auto;">刪除此旅程</button>` : ''}
      <button class="btn" id="btn-cancel-trip">取消</button>
      <button class="btn btn-primary" id="btn-save-trip">${mode === 'edit' ? '儲存設定' : '建立旅程'}</button>
    `
  );

  const tagsBox = document.getElementById('trip-dest-tags');
  const destInput = document.getElementById('trip-dest-input');

  const renderDestTags = () => {
    if (!tagsBox) return;
    if (destTags.length === 0) {
      tagsBox.innerHTML = `<span style="font-size:12px;color:var(--text-muted);">未加入目的地（可喺下面輸入並新增多個國家／城市）</span>`;
      return;
    }
    tagsBox.innerHTML = destTags
      .map(
        (d, idx) => `
          <span class="dest-tag-chip">
            <span>📍 ${escapeHtml(d)}</span>
            <button type="button" class="dest-tag-remove" data-remove-dest="${idx}" title="移除">×</button>
          </span>`
      )
      .join('');
    tagsBox.querySelectorAll('[data-remove-dest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        destTags.splice(Number(btn.dataset.removeDest), 1);
        renderDestTags();
      });
    });
  };

  const commitDestInput = () => {
    const raw = (destInput?.value || '').trim();
    if (!raw) return;
    const incoming = normalizeDestinations(raw);
    destTags = normalizeDestinations([...destTags, ...incoming]);
    if (destInput) destInput.value = '';
    renderDestTags();
  };

  renderDestTags();

  document.getElementById('btn-add-dest-tag')?.addEventListener('click', commitDestInput);
  destInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitDestInput();
    }
  });

  document.getElementById('btn-cancel-trip')?.addEventListener('click', closeModal);
  document.getElementById('btn-delete-trip')?.addEventListener('click', () => {
    if (confirm(`確定要刪除「${trip.title}」？刪除後無法還原。`)) {
      store.deleteActiveTrip();
      closeModal();
      showToast('已刪除旅程');
    }
  });

  document.getElementById('btn-save-trip')?.addEventListener('click', () => {
    const form = document.getElementById('trip-form');
    if (!form.reportValidity()) return;
    commitDestInput(); // Automatically capture any text left in the input box!
    const fd = new FormData(form);
    if (mode === 'edit') {
      store.updateActiveTrip({
        title: fd.get('title').trim(),
        destinations: destTags,
        startDate: fd.get('startDate'),
        currency: fd.get('currency'),
        budgetTarget: Number(fd.get('budgetTarget')) || 0,
      });
      showToast('已更新旅程設定');
    } else {
      store.createTrip({
        title: fd.get('title'),
        destinations: destTags,
        startDate: fd.get('startDate'),
        numDays: Number(fd.get('numDays')) || 3,
        currency: fd.get('currency'),
        budgetTarget: Number(fd.get('budgetTarget')) || 0,
      });
      showToast('已建立新旅程！');
    }
    closeModal();
  });
}

// 3. Google Maps API Key Settings Modal (Dual Mode)
function openApiSettingsModal() {
  const currentKey = store.settings.googleMapsApiKey || '';

  openModal(
    'Google Maps 雙模式設定',
    `
      <div class="info-callout">
        <strong>目前支援雙模式切換：</strong><br/>
        • <strong>免 API Key 模式（預設）</strong>：開箱即用互動路線地圖（按日分色標記 + 路線連線）＋ 即時 Google Maps 嵌入預覽 ＋ 一鍵跳轉 Google Maps 導航。<br/>
        • <strong>Google Maps API 完整模式</strong>：貼入你的 API Key 後，即刻解鎖原生 Google Maps 互動底圖、Google Places 地點搜尋、同埋實時 Google Directions 車程計算！
      </div>

      <div class="form-field">
        <label class="form-label">Google Maps API Key（僅儲存在你的瀏覽器本地）</label>
        <input
          class="form-input"
          id="input-gmaps-key"
          type="password"
          value="${escapeHtml(currentKey)}"
          placeholder="AIzaSy..."
          autocomplete="off"
        />
        <label style="font-size:12px;color:var(--text-muted);margin-top:4px;display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="chk-show-key" /> 顯示 API Key
        </label>
      </div>

      <details open style="font-size:12.5px;color:var(--text-secondary);background:var(--bg-app);padding:11px 13px;border-radius:12px;border:1.5px solid var(--border);">
        <summary style="cursor:pointer;font-weight:700;color:var(--text-primary);">如何免費申請並啟用原生 Google Maps？（3 步教學）</summary>
        <ol style="margin:8px 0 0;padding-left:18px;line-height:1.7;">
          <li>前往 <a href="https://console.cloud.google.com/google/maps-apis/" target="_blank" rel="noopener">Google Cloud Console</a> 建立專案（Google Maps 每月提供免費額度，個人規劃行程一般唔會超額）。</li>
          <li>在「API &amp; Services → Library」搜尋並啟用以下 3 個 API：<strong>Maps JavaScript API</strong>、<strong>Places API (New)</strong>、<strong>Directions API</strong>。</li>
          <li>在「Credentials」建立 API Key，建議在「Website restrictions」加入 <code>https://soratabi-mu.vercel.app/*</code> 防止他人盜用，然後貼入上方輸入欄按「套用設定」即刻切換全站原生 Google Maps（繁體中文）！</li>
        </ol>
      </details>
    `,
    `
      ${currentKey ? `<button class="btn btn-danger-ghost" id="btn-clear-api-key" style="margin-right:auto;">清除並切回免 Key 模式</button>` : ''}
      <button class="btn" id="btn-cancel-api">關閉</button>
      <button class="btn btn-primary" id="btn-save-api-key">套用設定</button>
    `
  );

  const keyInput = document.getElementById('input-gmaps-key');
  document.getElementById('chk-show-key')?.addEventListener('change', (e) => {
    keyInput.type = e.target.checked ? 'text' : 'password';
  });
  document.getElementById('btn-cancel-api')?.addEventListener('click', closeModal);

  document.getElementById('btn-clear-api-key')?.addEventListener('click', () => {
    store.setGoogleMapsApiKey('');
    mapManager.setGoogleMapsApiKey('');
    closeModal();
    showToast('已切回免 Key 模式');
  });

  document.getElementById('btn-save-api-key')?.addEventListener('click', () => {
    const val = keyInput.value.trim();
    store.setGoogleMapsApiKey(val);
    mapManager.setGoogleMapsApiKey(val);
    closeModal();
  });
}

// 4. Export / Share / Backup Modal
function openExportModal() {
  const trip = store.getActiveTrip();
  if (!trip) return;
  const textSummary = generateShareableText(trip, store.settings.homeCurrency || 'MOP', store.settings.exchangeRates);

  openModal(
    '匯出、列印與備份行程',
    `
      <div class="form-field">
        <label class="form-label">一鍵複製文字行程表（適合貼去 WhatsApp / Telegram / LINE）</label>
        <textarea id="export-text-box" class="export-textarea" readonly>${escapeHtml(textSummary)}</textarea>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="btn-copy-text">
            <span class="icon icon-sm">${ICONS.copy}</span>複製文字行程
          </button>
          <button class="btn btn-sm" id="btn-print-pdf">
            <span class="icon icon-sm">${ICONS.printer}</span>列印 / 儲存成 PDF
          </button>
        </div>
      </div>

      <hr style="border:none;border-top:1px solid var(--border);margin:16px 0;" />

      <div class="form-field">
        <label class="form-label">完整資料備份與還原（JSON 檔案）</label>
        <p style="margin:0 0 8px;font-size:12.5px;color:var(--text-muted);">
          你的所有旅程會自動儲存在瀏覽器本地。你可以匯出 JSON 檔案作永久備份，或傳送到另一部裝置匯入。
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm" id="btn-download-json">
            <span class="icon icon-sm">${ICONS.download}</span>下載 JSON 備份
          </button>
          <label class="btn btn-sm" style="cursor:pointer;">
            <span class="icon icon-sm">${ICONS.upload}</span>匯入 JSON 備份
            <input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />
          </label>
        </div>
      </div>
    `,
    `<button class="btn" id="btn-close-export">完成</button>`
  );

  document.getElementById('btn-close-export')?.addEventListener('click', closeModal);

  document.getElementById('btn-copy-text')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(textSummary);
      showToast('已複製文字行程表到剪貼簿！');
    } catch {
      const box = document.getElementById('export-text-box');
      box.select();
      document.execCommand('copy');
      showToast('已複製文字行程表！');
    }
  });

  document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
    buildPrintSheet(trip);
    closeModal();
    setTimeout(() => window.print(), 120);
  });

  document.getElementById('btn-download-json')?.addEventListener('click', () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `空旅-SoraTabi-備份-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已下載 JSON 備份檔');
  });

  document.getElementById('input-import-json')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = store.importJson(text);
      closeModal();
      showToast(`成功匯入 ${count} 個旅程！`);
    } catch (err) {
      alert(`匯入失敗：${err.message}`);
    }
  });
}

// 5. Third-Party Map Navigation Picker Modal (Point-to-Point)
function openRouteNavModal(stopA, stopB) {
  let modeKey = normalizeTransportMode(stopA.transportToNext);

  const renderModalContent = () => {
    const modeInfo = TRANSPORT_MODES[modeKey] || TRANSPORT_MODES.subway;
    const hasCustomDur = Number(stopA.customTransitMinutes) > 0;
    const cached = (modeKey !== 'flight' && !hasCustomDur)
      ? googleRouteCache.get(`${stopA.id}_${stopB.id}_${modeKey}`)
      : null;
    const est = cached || estimateTransit(stopA, stopB, modeKey);
    const durLabel = hasCustomDur ? formatDuration(stopA.customTransitMinutes) : est.durationText;
    const providers = buildThirdPartyRouteOptions(stopA, stopB, modeKey);
    const modeOpts = Object.entries(TRANSPORT_MODES)
      .map(([k, v]) => `<option value="${k}" ${k === modeKey ? 'selected' : ''}>${v.emoji} ${v.label}</option>`)
      .join('');

    openModal(
      '點對點第三方地圖導航',
      `
        <div class="route-preview-box">
          <div class="route-preview-row">
            <span class="route-dot start"></span>
            <span>起點：${escapeHtml(stopA.name)}</span>
          </div>
          <div style="border-left:2px dashed var(--border-strong);height:14px;margin:3px 0 3px 4px;"></div>
          <div class="route-preview-row">
            <span class="route-dot end"></span>
            <span>終點：${escapeHtml(stopB.name)}</span>
          </div>
          <div class="route-preview-meta">
            <select id="nav-modal-mode" class="transit-mode-select" aria-label="切換交通方式">
              ${modeOpts}
            </select>
            <span>${modeInfo.emoji} ${escapeHtml(est.distanceText)} · ${escapeHtml(durLabel)}</span>
          </div>
        </div>

        <p style="margin:0 0 10px;font-size:12.5px;font-weight:600;color:var(--text-secondary);">
          請選擇要開啟點對點路線嘅地圖 App：
        </p>

        <div class="map-picker-grid">
          ${providers
            .map(
              (p) => `
            <a class="map-provider-card"
               href="${p.url}"
               target="_blank"
               rel="noopener"
               style="--provider-color:${p.color}">
              <div class="map-provider-icon">${p.emoji}</div>
              <div>
                <div class="map-provider-name">${escapeHtml(p.name)} ↗</div>
                <div class="map-provider-sub">${escapeHtml(p.subtitle)}</div>
              </div>
            </a>`
            )
            .join('')}
        </div>
      `,
      `<button class="btn" id="btn-close-nav-modal">關閉</button>`
    );

    document.getElementById('btn-close-nav-modal')?.addEventListener('click', closeModal);
    document.getElementById('nav-modal-mode')?.addEventListener('change', (e) => {
      modeKey = e.target.value;
      store.setTransportMode(stopA.id, modeKey);
      renderModalContent();
    });
  };

  renderModalContent();
}

// 6. Edit Custom Transit Duration & Flight/Ferry Note Modal
function openEditTransitModal(stopA, stopB) {
  const modeKey = normalizeTransportMode(stopA.transportToNext);
  const modeOpts = Object.entries(TRANSPORT_MODES)
    .map(([k, v]) => `<option value="${k}" ${k === modeKey ? 'selected' : ''}>${v.emoji} ${v.label}</option>`)
    .join('');

  const curMin = Number(stopA.customTransitMinutes) || 0;
  const initH = curMin > 0 ? Math.floor(curMin / 60) : '';
  const initM = curMin > 0 ? (curMin % 60) : '';

  // Calculate exact time gap between Stop A end time and Stop B start time (if both set)
  let gapMin = null;
  if (stopA.startTime && stopB.startTime) {
    const endA = addMinutesToTime(stopA.startTime, stopA.duration || 0);
    if (endA) {
      const [h1, m1] = endA.split(':').map(Number);
      const [h2, m2] = stopB.startTime.split(':').map(Number);
      const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (diff > 0 && diff < 24 * 60) gapMin = diff;
    }
  }

  openModal(
    '自訂交通時間與班次備註',
    `
      <div class="route-preview-box">
        <div class="route-preview-row">
          <span class="route-dot start"></span>
          <span>${escapeHtml(stopA.name)}</span>
        </div>
        <div style="border-left:2px dashed var(--border-strong);height:12px;margin:3px 0 3px 4px;"></div>
        <div class="route-preview-row">
          <span class="route-dot end"></span>
          <span>${escapeHtml(stopB.name)}</span>
        </div>
      </div>

      <form id="transit-edit-form">
        <div class="form-field">
          <label class="form-label">交通工具</label>
          <select class="form-select" name="transportToNext">${modeOpts}</select>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label class="form-label">自訂需時（小時）</label>
            <input class="form-input" id="transit-hours" name="hours" type="number" min="0" max="72" value="${initH}" placeholder="例如：1" />
          </div>
          <div class="form-field">
            <label class="form-label">自訂需時（分鐘）</label>
            <input class="form-input" id="transit-mins" name="mins" type="number" min="0" max="59" value="${initM}" placeholder="例如：20" />
          </div>
        </div>

        ${gapMin ? `
          <div style="margin:-4px 0 12px;">
            <button type="button" class="btn btn-sm" id="btn-fill-time-gap">
              ✨ 按兩站時間差自動填入（${formatDuration(gapMin)}）
            </button>
          </div>
        ` : ''}

        <div class="form-field">
          <label class="form-label">航班／渡輪／車次備註（可選）</label>
          <input class="form-input" name="customTransitNote" value="${escapeHtml(stopA.customTransitNote || '')}" placeholder="例如：Finnair AY531、Tallink 渡輪、VR 火車" />
          <div class="field-hint">輸入航班編號（如 AY531、CX548）會自動出現「✈️ 航班動態」按鈕！</div>
        </div>
      </form>
    `,
    `
      ${curMin > 0 || stopA.customTransitNote ? `<button class="btn btn-danger-ghost" id="btn-reset-transit" style="margin-right:auto;">恢復自動計算</button>` : ''}
      ${modeKey === 'flight' || extractFlightCode(stopA.customTransitNote) ? `<button class="btn btn-sm" id="btn-jump-flight">✈️ 查實時航班</button>` : ''}
      <button class="btn" id="btn-cancel-transit">取消</button>
      <button class="btn btn-primary" id="btn-save-transit">儲存時間</button>
    `
  );

  document.getElementById('btn-jump-flight')?.addEventListener('click', () => {
    const form = document.getElementById('transit-edit-form');
    const h = Number(form.hours.value) || 0;
    const m = Number(form.mins.value) || 0;
    const totalMin = h * 60 + m;
    store.updateStopTransit(stopA.id, {
      transportToNext: form.transportToNext.value,
      customTransitMinutes: totalMin > 0 ? totalMin : null,
      customTransitNote: form.customTransitNote.value,
    });
    openFlightStatusModal(stopA, stopB);
  });

  document.getElementById('btn-fill-time-gap')?.addEventListener('click', () => {
    if (!gapMin) return;
    document.getElementById('transit-hours').value = Math.floor(gapMin / 60);
    document.getElementById('transit-mins').value = gapMin % 60;
  });

  document.getElementById('btn-cancel-transit')?.addEventListener('click', closeModal);

  document.getElementById('btn-reset-transit')?.addEventListener('click', () => {
    const form = document.getElementById('transit-edit-form');
    store.updateStopTransit(stopA.id, {
      transportToNext: form.transportToNext.value,
      customTransitMinutes: null,
      customTransitNote: '',
    });
    closeModal();
    showToast('已恢復自動估算時間');
  });

  document.getElementById('btn-save-transit')?.addEventListener('click', () => {
    const form = document.getElementById('transit-edit-form');
    const h = Number(form.hours.value) || 0;
    const m = Number(form.mins.value) || 0;
    const totalMin = h * 60 + m;
    store.updateStopTransit(stopA.id, {
      transportToNext: form.transportToNext.value,
      customTransitMinutes: totalMin > 0 ? totalMin : null,
      customTransitNote: form.customTransitNote.value,
    });
    closeModal();
    showToast(totalMin > 0 ? `已更新交通時間為 ${formatDuration(totalMin)}` : '已儲存交通設定');
  });
}

// 7. Free Dual-Mode Live Flight Status & Cute Japanese Boarding Pass Modal
function openFlightStatusModal(stopA, stopB) {
  const existing = stopA.flightInfo || {};
  let state = {
    code: existing.code || extractFlightCode(stopA.customTransitNote) || '',
    status: existing.status || 'scheduled',
    delayMinutes: Number(existing.delayMinutes) || 0,
    terminal: existing.terminal || '',
    gate: existing.gate || '',
    seat: existing.seat || '',
    baggage: existing.baggage || '',
    airline: existing.airline || '',
    depScheduled: existing.depScheduled || '',
    arrScheduled: existing.arrScheduled || '',
    updatedAt: existing.updatedAt || null,
    liveSource: Boolean(existing.liveSource),
  };

  let liveError = '';
  let isFetching = false;

  const renderModal = () => {
    const stMeta = FLIGHT_STATUS_META[state.status] || FLIGHT_STATUS_META.scheduled;
    const cleanCode = state.code.trim().toUpperCase().replace(/\s+/g, '');
    const freeLinks = buildFlightLookupLinks(cleanCode);
    const savedKey = store.settings.aviationStackApiKey || '';

    const statusLabel = `${stMeta.emoji} ${stMeta.label}${state.status === 'delayed' && state.delayMinutes > 0 ? ` (+${state.delayMinutes}分)` : ''}`;
    const updatedText = state.updatedAt
      ? new Date(state.updatedAt).toLocaleString('zh-HK', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : '';

    const statusOpts = Object.entries(FLIGHT_STATUS_META)
      .map(([k, v]) => `<option value="${k}" ${k === state.status ? 'selected' : ''}>${v.emoji} ${v.label}</option>`)
      .join('');

    openModal(
      '✈️ 實時航班動態與日系登機證',
      `
        <div class="boarding-pass">
          <div class="bp-header">
            <span class="bp-header-title">空旅・SoraTabi BOARDING PASS${state.airline ? ` · ${escapeHtml(state.airline)}` : ''}</span>
            <span class="bp-status-pill" style="color:${stMeta.color}">${escapeHtml(statusLabel)}</span>
          </div>
          <div class="bp-body">
            <div class="bp-route">
              <div class="bp-place">
                <div class="bp-place-label">出發起點</div>
                <div class="bp-place-name">${escapeHtml(stopA.name)}</div>
              </div>
              <div class="bp-plane-divider">✈️</div>
              <div class="bp-place" style="text-align:right;">
                <div class="bp-place-label">到達目的地</div>
                <div class="bp-place-name">${escapeHtml(stopB.name)}</div>
              </div>
            </div>

            <div class="bp-tear-line"></div>

            <div class="bp-info-grid">
              <div class="bp-info-cell">
                <div class="bp-info-label">航班編號</div>
                <div class="bp-info-val">${escapeHtml(cleanCode || '—')}</div>
              </div>
              <div class="bp-info-cell">
                <div class="bp-info-label">出發航廈</div>
                <div class="bp-info-val">${escapeHtml(state.terminal || '—')}</div>
              </div>
              <div class="bp-info-cell">
                <div class="bp-info-label">登機口 Gate</div>
                <div class="bp-info-val" style="color:var(--coral);">${escapeHtml(state.gate || '—')}</div>
              </div>
              <div class="bp-info-cell">
                <div class="bp-info-label">座位 / 行李</div>
                <div class="bp-info-val">${escapeHtml([state.seat, state.baggage ? `盤${state.baggage}` : ''].filter(Boolean).join('·') || '—')}</div>
              </div>
            </div>
            ${updatedText ? `<div style="margin-top:8px;font-size:11px;color:var(--text-muted);text-align:right;">${state.liveSource ? '實時更新' : '上次儲存'}：${escapeHtml(updatedText)}</div>` : ''}
          </div>
        </div>

        <div class="form-field">
          <label class="form-label">航班編號（輸入後即可一鍵查詢免費實時動態）</label>
          <div style="display:flex;gap:8px;">
            <input class="form-input" id="bp-flight-code" value="${escapeHtml(state.code)}" placeholder="例如：AY531、CX548、UO624" style="text-transform:uppercase;font-weight:800;" />
            <button type="button" class="btn btn-sky btn-sm" id="btn-fetch-live-flight" ${isFetching ? 'disabled' : ''}>
              <span class="icon icon-sm">${ICONS.refresh}</span>${isFetching ? '查詢中...' : 'App 內直查'}
            </button>
          </div>
          ${liveError ? `<div style="font-size:12px;color:var(--danger);font-weight:600;margin-top:5px;">⚠️ ${escapeHtml(liveError)}</div>` : ''}
        </div>

        ${freeLinks.length > 0 ? `
          <div style="margin-bottom:12px;">
            <div class="form-label" style="margin-bottom:6px;">免費即時查詢（免 Key · 一鍵睇延誤、取消、航廈、登機口）</div>
            <div class="flight-lookup-grid">
              ${freeLinks
                .map(
                  (lk) => `
                  <a class="flight-lookup-card" href="${lk.url}" target="_blank" rel="noopener" style="--provider-color:${lk.color}">
                    <span style="font-size:18px;">${lk.emoji}</span>
                    <span>${escapeHtml(lk.name)} ↗</span>
                    <span class="flight-lookup-sub">${escapeHtml(lk.subtitle)}</span>
                  </a>`
                )
                .join('')}
            </div>
          </div>
        ` : `<div class="info-callout">請先輸入上方航班編號（例如 <strong>AY531</strong> 或 <strong>CX548</strong>），即會出現免費一鍵實時航班查詢掣！</div>`}

        <details ${!savedKey && liveError ? 'open' : ''} style="margin-bottom:14px;font-size:12px;background:var(--bg-app);border:1.5px solid var(--border);border-radius:12px;padding:9px 12px;">
          <summary style="cursor:pointer;font-weight:700;color:var(--text-primary);">
            ⚙️ 選配：設定免費 AviationStack Key（免信用卡，每月 100 次 App 內直查登機口）
          </summary>
          <div style="margin-top:8px;color:var(--text-secondary);line-height:1.6;">
            前往 <a href="https://aviationstack.com/product" target="_blank" rel="noopener">aviationstack.com</a> 選擇 <strong>Free Plan（免費、無需信用卡）</strong> 註冊取得 API Access Key，貼入下方即可喺 Vercel 上線版直接按「App 內直查」自動拉取延誤／取消／登機口：
            <div style="display:flex;gap:6px;margin-top:7px;">
              <input class="form-input" id="input-aviation-key" type="password" value="${escapeHtml(savedKey)}" placeholder="貼入免費 AviationStack Access Key..." />
              <button type="button" class="btn btn-sm btn-primary" id="btn-save-aviation-key">儲存 Key</button>
            </div>
          </div>
        </details>

        <form id="bp-details-form">
          <div class="form-label" style="margin-bottom:7px;">登機證資料記錄（離線到機場一眼睇晒）</div>
          <div class="form-grid">
            <div class="form-field">
              <label class="form-label">航班狀態</label>
              <select class="form-select" name="status">${statusOpts}</select>
            </div>
            <div class="form-field">
              <label class="form-label">延誤分鐘（如有）</label>
              <input class="form-input" name="delayMinutes" type="number" min="0" step="1" value="${state.delayMinutes || ''}" placeholder="例如：20" />
            </div>
            <div class="form-field">
              <label class="form-label">出發航廈 (Terminal)</label>
              <input class="form-input" name="terminal" value="${escapeHtml(state.terminal)}" placeholder="例如：T2" />
            </div>
            <div class="form-field">
              <label class="form-label">登機口 (Gate)</label>
              <input class="form-input" name="gate" value="${escapeHtml(state.gate)}" placeholder="例如：29" />
            </div>
            <div class="form-field">
              <label class="form-label">座位編號 (Seat)</label>
              <input class="form-input" name="seat" value="${escapeHtml(state.seat)}" placeholder="例如：12A" />
            </div>
            <div class="form-field">
              <label class="form-label">到達行李轉盤</label>
              <input class="form-input" name="baggage" value="${escapeHtml(state.baggage)}" placeholder="例如：3" />
            </div>
          </div>
        </form>
      `,
      `
        <button class="btn" id="btn-cancel-bp">關閉</button>
        <button class="btn btn-primary" id="btn-save-bp">儲存登機證</button>
      `
    );

    const codeInput = document.getElementById('bp-flight-code');
    const form = document.getElementById('bp-details-form');

    const syncFormIntoState = () => {
      state.code = (codeInput?.value || '').trim().toUpperCase();
      if (form) {
        state.status = form.status.value;
        state.delayMinutes = Number(form.delayMinutes.value) || 0;
        state.terminal = form.terminal.value.trim();
        state.gate = form.gate.value.trim();
        state.seat = form.seat.value.trim();
        state.baggage = form.baggage.value.trim();
      }
    };

    codeInput?.addEventListener('change', () => {
      syncFormIntoState();
      renderModal();
    });

    document.getElementById('btn-save-aviation-key')?.addEventListener('click', () => {
      const k = document.getElementById('input-aviation-key')?.value.trim() || '';
      store.setAviationStackApiKey(k);
      liveError = '';
      showToast(k ? '已儲存免費 AviationStack Key！' : '已清除 AviationStack Key');
      renderModal();
    });

    document.getElementById('btn-fetch-live-flight')?.addEventListener('click', async () => {
      syncFormIntoState();
      const flightCode = state.code.replace(/\s+/g, '');
      if (!flightCode) {
        liveError = '請先輸入航班編號（例如 AY531、CX548）';
        renderModal();
        return;
      }
      const key = store.settings.aviationStackApiKey || '';
      if (!key) {
        liveError = '如要 App 內自動抓取，請先喺下面貼入免費 AviationStack Key；或者直接按上面「🔍 Google 實時航班」免 Key 查詢！';
        renderModal();
        return;
      }

      isFetching = true;
      liveError = '';
      renderModal();

      try {
        const resp = await fetch(`/api/flight?flight=${encodeURIComponent(flightCode)}&key=${encodeURIComponent(key)}`);
        const contentType = resp.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('App 內直查需要喺 Vercel 上線網址（soratabi-mu.vercel.app）使用；本地測試可直接按上面「🔍 Google 實時航班」查詢！');
        }
        const data = await resp.json();
        if (!resp.ok || data.error) {
          throw new Error(data.error || '查詢失敗');
        }

        state = {
          ...state,
          code: data.flightIata || flightCode,
          airline: data.airline || state.airline,
          status: data.status || 'scheduled',
          delayMinutes: Number(data.delayMinutes) || 0,
          terminal: data.departure?.terminal || state.terminal,
          gate: data.departure?.gate || state.gate,
          baggage: data.arrival?.baggage || state.baggage,
          depScheduled: data.departure?.scheduled || '',
          arrScheduled: data.arrival?.scheduled || '',
          updatedAt: data.fetchedAt || new Date().toISOString(),
          liveSource: true,
        };
        store.updateStopFlightInfo(stopA.id, state);
        showToast(`已更新 ${state.code} 實時航班狀態！`);
      } catch (err) {
        liveError = err.message || '暫時無法取得實時航班資料';
      } finally {
        isFetching = false;
        renderModal();
      }
    });

    document.getElementById('btn-cancel-bp')?.addEventListener('click', closeModal);
    document.getElementById('btn-save-bp')?.addEventListener('click', () => {
      syncFormIntoState();
      state.updatedAt = new Date().toISOString();
      store.updateStopFlightInfo(stopA.id, state);
      closeModal();
      showToast('已儲存登機證與航班資料 ✈️');
    });
  };

  renderModal();
}

// 8. Third-Party Map Picker Modal (Single Place)
function openPlaceNavModal(stop) {
  const providers = buildThirdPartyPlaceOptions(stop);
  openModal(
    '透過第三方地圖查看地點',
    `
      <div class="route-preview-box">
        <div class="route-preview-row">
          <span class="route-dot end"></span>
          <span>${escapeHtml(stop.name)}</span>
        </div>
        ${stop.address ? `<div style="font-size:12px;color:var(--text-muted);margin-top:5px;padding-left:18px;">📍 ${escapeHtml(stop.address)}</div>` : ''}
      </div>

      <p style="margin:0 0 10px;font-size:12.5px;font-weight:600;color:var(--text-secondary);">
        選擇地圖 App 開啟位置或開始導航：
      </p>

      <div class="map-picker-grid">
        ${providers
          .map(
            (p) => `
          <a class="map-provider-card"
             href="${p.url}"
             target="_blank"
             rel="noopener"
             style="--provider-color:${p.color}">
            <div class="map-provider-icon">${p.emoji}</div>
            <div>
              <div class="map-provider-name">${escapeHtml(p.name)} ↗</div>
              <div class="map-provider-sub">${escapeHtml(p.subtitle)}</div>
            </div>
          </a>`
          )
          .join('')}
      </div>
    `,
    `<button class="btn" id="btn-close-place-nav">關閉</button>`
  );

  document.getElementById('btn-close-place-nav')?.addEventListener('click', closeModal);
}

// 8. 1-Tap Kawaii Sticker Picker Modal for any Stop Card
function openStickerPickerModal(stop) {
  const activeKey = getStopStickerKey(stop);
  const isAuto = !stop.sticker;

  openModal(
    `更換「${stop.name}」可愛貼紙`,
    `
      <p style="margin:0 0 12px;font-size:12.5px;font-weight:600;color:var(--text-secondary);">
        揀一個你鍾意嘅可愛日系小圖案貼喺行程卡上面 ✨
      </p>
      <div class="sticker-picker-grid">
        ${Object.entries(STOP_STICKERS)
          .map(
            ([key, meta]) => `
            <button type="button" class="sticker-option-btn ${!isAuto && key === activeKey ? 'active' : ''}" data-choose-sticker="${key}">
              ${meta.svg}
              <span>${escapeHtml(meta.label)}</span>
            </button>`
          )
          .join('')}
      </div>
    `,
    `
      <button class="btn btn-sm" id="btn-sticker-auto" style="margin-right:auto;">✨ 恢復自動配對</button>
      <button class="btn" id="btn-close-sticker">關閉</button>
    `
  );

  document.getElementById('btn-close-sticker')?.addEventListener('click', closeModal);
  document.getElementById('btn-sticker-auto')?.addEventListener('click', () => {
    store.updateStop(stop.id, { sticker: '' });
    closeModal();
    showToast('已切換回自動配對可愛貼紙 ✨');
  });

  els.modalRoot.querySelectorAll('[data-choose-sticker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.chooseSticker;
      store.updateStop(stop.id, { sticker: key });
      closeModal();
      showToast(`已換上「${STOP_STICKERS[key]?.label || ''}」貼紙！`);
    });
  });
}

function buildPrintSheet(trip) {
  const daysHtml = trip.days
    .map((day, idx) => {
      const dateStr = getDayDateLabel(trip.startDate, idx);
      return `
        <div class="print-day">
          <h2 style="margin:0 0 8px;border-bottom:2px solid #0f766e;padding-bottom:4px;">
            Day ${idx + 1}${dateStr ? ` · ${dateStr}` : ''}${day.title ? ` — ${escapeHtml(day.title)}` : ''}
          </h2>
          ${day.stops
            .map((s, si) => {
              const end = s.startTime ? addMinutesToTime(s.startTime, s.duration) : '';
              return `
                <div class="print-stop">
                  <strong>${si + 1}. ${escapeHtml(s.name)}</strong>
                  ${s.startTime ? ` <span style="color:#475569;">(${s.startTime}${end ? `–${end}` : ''})</span>` : ''}
                  ${s.cost > 0 ? ` <span style="float:right;">${formatMoney(s.cost, s.costCurrency || trip.currency)}</span>` : ''}
                  ${s.address ? `<div style="font-size:12px;color:#475569;">📍 ${escapeHtml(s.address)}</div>` : ''}
                  ${s.notes ? `<div style="font-size:12.5px;margin-top:2px;">📝 ${escapeHtml(s.notes)}</div>` : ''}
                </div>`;
            })
            .join('')}
        </div>
      `;
    })
    .join('');

  const printDest = formatTripDestinations(trip);
  els.printSheet.innerHTML = `
    <h1 style="margin:0 0 4px;">${escapeHtml(trip.title)}</h1>
    <p style="margin:0 0 18px;color:#475569;">
      ${printDest ? `目的地：${escapeHtml(printDest)} · ` : ''}出發日期：${escapeHtml(trip.startDate || '')} · 共 ${trip.days.length} 日
    </p>
    ${daysHtml}
    ${trip.notes ? `<div style="margin-top:20px;"><h3>旅程備忘錄</h3><pre style="white-space:pre-wrap;font-family:inherit;">${escapeHtml(trip.notes)}</pre></div>` : ''}
  `;
}

// ================= GLOBAL UI LISTENERS =================
els.btnBackHome.addEventListener('click', () => {
  closeTripMenu();
  store.setView('home');
});

els.btnBrandHome.addEventListener('click', () => {
  closeTripMenu();
  if (store.state.currentView !== 'home') {
    store.setView('home');
  }
});

els.btnTripMenu.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleTripMenu();
});

document.addEventListener('click', (e) => {
  if (!els.tripMenuWrap.contains(e.target)) {
    closeTripMenu();
  }
});

els.btnNewTrip.addEventListener('click', () => openTripModal('create'));
els.btnThemeToggle.addEventListener('click', () => {
  store.toggleTheme();
  showToast(store.settings.theme === 'dark' ? '已切換至深色模式' : '已切換至淺色模式');
});
els.btnApiSettings.addEventListener('click', () => openApiSettingsModal());
els.btnExport.addEventListener('click', () => openExportModal());

els.sectionTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.section-tab');
  if (!btn) return;
  store.setActiveTab(btn.dataset.tab);
});

// Map mode switcher
[els.btnViewInteractive, els.btnViewEmbed].forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.mapView;
    store.setPreferredMapView(view);
    mapManager.setViewMode(view);
  });
});

const TILE_STYLE_LABELS = {
  osm: '標準地圖',
  esri: '清爽街道',
  satellite: '衛星地圖',
};

els.btnTileStyle.addEventListener('click', () => {
  const next = mapManager.cycleTileStyle();
  els.labelTileStyle.textContent = TILE_STYLE_LABELS[next] || '標準地圖';
  showToast(`已切換底圖：${TILE_STYLE_LABELS[next]}`);
});

els.btnToggleAllDays.addEventListener('click', () => {
  store.setShowAllDaysOnMap(!store.state.showAllDaysOnMap);
});

els.btnPickLocation.addEventListener('click', () => {
  setPickUi(!mapManager.pickMode);
});

els.btnCancelPick.addEventListener('click', () => {
  setPickUi(false);
});

els.btnFitBounds.addEventListener('click', () => {
  mapManager.fitBounds();
});

// Mobile view switcher
function setMobileView(view) {
  const showMap = view === 'map';
  els.workspace.classList.toggle('mobile-show-map', showMap);
  els.mobileSwitch.querySelectorAll('.mobile-switch-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mobileView === view);
  });
  if (showMap) mapManager.invalidateSize();
}

els.mobileSwitch.addEventListener('click', (e) => {
  const btn = e.target.closest('.mobile-switch-btn');
  if (!btn) return;
  setMobileView(btn.dataset.mobileView);
});

// Keyboard Escape closes modal, trip menu, or cancels pick mode
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!els.tripMenuDropdown.classList.contains('hidden')) closeTripMenu();
    else if (els.modalRoot.innerHTML) closeModal();
    else if (mapManager.pickMode) setPickUi(false);
  }
});

// ================= THEME & STORE SUBSCRIPTION & BOOT =================
function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', isDark ? '#131C2E' : '#FAF5EC');
  if (els.themeIcon) {
    els.themeIcon.innerHTML = isDark ? ICONS.sun : ICONS.moon;
  }
  if (els.btnThemeToggle) {
    els.btnThemeToggle.title = isDark ? '切換至淺色模式' : '切換至深色模式';
  }
  mapManager.setTheme(isDark ? 'dark' : 'light');
}

function renderAll(changeType = 'all') {
  if (changeType === 'notes') {
    flashSaved();
    return;
  }

  if (changeType === 'theme') {
    applyTheme(store.settings.theme);
    flashSaved();
    return;
  }

  applyTheme(store.settings.theme);
  renderHeader();

  const isHome = store.state.currentView === 'home';
  els.homeView.classList.toggle('hidden', !isHome);
  els.workspace.classList.toggle('hidden', isHome);
  els.mobileSwitch.classList.toggle('hidden', isHome);

  if (isHome) {
    renderHomeView();
    if (changeType !== 'init') flashSaved();
    return;
  }

  renderTripHero();
  renderTabs();
  renderMapControls();
  if (changeType !== 'map-view' && changeType !== 'map-filter') {
    renderPaneContent();
  }
  renderSelectedStopOverlay();

  const trip = store.getActiveTrip();
  mapManager.render(
    trip,
    store.state.activeDayIndex,
    store.state.selectedStopId,
    store.state.showAllDaysOnMap
  );
  if (changeType === 'trip' || changeType === 'view') {
    mapManager.invalidateSize();
    setTimeout(() => mapManager.fitBounds(), 180);
  }

  if (changeType !== 'init') flashSaved();
}

store.subscribe((_state, _settings, changeType) => {
  renderAll(changeType);
});

// Boot
applyTheme(store.settings.theme);
mapManager.setViewMode(store.settings.preferredMapView || 'interactive');
const effectiveApiKey = store.settings.googleMapsApiKey || APP_CONFIG.GOOGLE_MAPS_API_KEY || '';
if (effectiveApiKey) {
  mapManager.setGoogleMapsApiKey(effectiveApiKey);
}
renderAll('init');
setTimeout(() => mapManager.fitBounds(), 300);
// Auto-fetch live MOP exchange rates in background
store.fetchLiveExchangeRates(false);

// Register PWA Service Worker (enables Home Screen install on iOS/Android/Mac)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
