// Reactive local-first state store with automatic localStorage persistence

import { SAMPLE_TRIPS } from './sample-data.js';
import { DEFAULT_RATES_FROM_MOP, normalizeDestinations, normalizeTransportMode, uid } from './utils.js';

const STORAGE_KEY = 'tripmap_state_v1';
const SETTINGS_KEY = 'tripmap_settings_v1';
const RATES_CACHE_MS = 6 * 60 * 60 * 1000; // Refresh live rates every 6 hours

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

class TripStore {
  constructor() {
    this.listeners = new Set();
    this.state = this._loadState();
    this.settings = this._loadSettings();
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.trips) && parsed.trips.length > 0) {
          return {
            trips: parsed.trips,
            activeTripId: parsed.activeTripId || parsed.trips[0].id,
            activeDayIndex: Number(parsed.activeDayIndex) || 0,
            selectedStopId: parsed.selectedStopId || null,
            activeTab: parsed.activeTab || 'itinerary',
            showAllDaysOnMap: Boolean(parsed.showAllDaysOnMap),
            currentView: 'home', // Always open to Home screen on fresh launch
          };
        }
      }
    } catch (err) {
      console.warn('Failed to load stored trips, using sample data:', err);
    }

    const trips = deepClone(SAMPLE_TRIPS);
    return {
      trips,
      activeTripId: trips[0].id,
      activeDayIndex: 0,
      selectedStopId: trips[0].days[0]?.stops[0]?.id || null,
      activeTab: 'itinerary',
      showAllDaysOnMap: false,
      currentView: 'home',
    };
  }

  _loadSettings() {
    const defaults = {
      googleMapsApiKey: '',
      aviationStackApiKey: '',
      preferredMapView: 'interactive', // 'interactive' | 'embed'
      theme: 'light', // 'light' | 'dark'
      homeCurrency: 'MOP',
      exchangeRates: { ...DEFAULT_RATES_FROM_MOP },
      exchangeRatesUpdatedAt: null,
      exchangeRatesSource: '預設參考匯率',
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...defaults,
          ...parsed,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          homeCurrency: parsed.homeCurrency || 'MOP',
          exchangeRates: { ...DEFAULT_RATES_FROM_MOP, ...(parsed.exchangeRates || {}) },
        };
      }
    } catch (err) {
      console.warn('Failed to load settings:', err);
    }
    return defaults;
  }

  _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (err) {
      console.warn('localStorage save failed:', err);
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit(changeType = 'all') {
    this._persist();
    this.listeners.forEach((fn) => fn(this.state, this.settings, changeType));
  }

  getActiveTrip() {
    return this.state.trips.find((t) => t.id === this.state.activeTripId) || this.state.trips[0];
  }

  getActiveDay() {
    const trip = this.getActiveTrip();
    if (!trip) return null;
    const idx = Math.min(Math.max(0, this.state.activeDayIndex), Math.max(0, trip.days.length - 1));
    return trip.days[idx] || null;
  }

  getSelectedStop() {
    const trip = this.getActiveTrip();
    if (!trip || !this.state.selectedStopId) return null;
    for (let dIdx = 0; dIdx < trip.days.length; dIdx++) {
      const found = trip.days[dIdx].stops.find((s) => s.id === this.state.selectedStopId);
      if (found) return { stop: found, dayIndex: dIdx };
    }
    return null;
  }

  // --- Navigation & UI state ---
  setView(view) {
    this.state.currentView = view === 'trip' ? 'trip' : 'home';
    this._emit('view');
  }

  openTrip(tripId) {
    const trip = this.state.trips.find((t) => t.id === tripId);
    if (!trip) return;
    if (this.state.activeTripId !== trip.id) {
      this.state.activeTripId = trip.id;
      this.state.activeDayIndex = 0;
      this.state.selectedStopId = trip.days[0]?.stops[0]?.id || null;
    }
    this.state.currentView = 'trip';
    this._emit('trip');
  }

  setActiveTrip(tripId) {
    const trip = this.state.trips.find((t) => t.id === tripId);
    if (!trip) return;
    this.state.activeTripId = trip.id;
    this.state.activeDayIndex = 0;
    this.state.selectedStopId = trip.days[0]?.stops[0]?.id || null;
    this.state.currentView = 'trip';
    this._emit('trip');
  }

  setActiveDay(dayIndex) {
    const trip = this.getActiveTrip();
    if (!trip || dayIndex < 0 || dayIndex >= trip.days.length) return;
    this.state.activeDayIndex = dayIndex;
    const firstStop = trip.days[dayIndex].stops[0];
    this.state.selectedStopId = firstStop ? firstStop.id : null;
    this._emit('day');
  }

  setActiveTab(tab) {
    this.state.activeTab = tab;
    this._emit('tab');
  }

  selectStop(stopId, switchDay = true) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    if (stopId === null) {
      this.state.selectedStopId = null;
      this._emit('selection');
      return;
    }
    for (let dIdx = 0; dIdx < trip.days.length; dIdx++) {
      if (trip.days[dIdx].stops.some((s) => s.id === stopId)) {
        if (switchDay) this.state.activeDayIndex = dIdx;
        this.state.selectedStopId = stopId;
        this._emit('selection');
        return;
      }
    }
  }

  setShowAllDaysOnMap(val) {
    this.state.showAllDaysOnMap = Boolean(val);
    this._emit('map-filter');
  }

  // --- Settings ---
  setGoogleMapsApiKey(key) {
    this.settings.googleMapsApiKey = (key || '').trim();
    this._emit('settings');
  }

  setAviationStackApiKey(key) {
    this.settings.aviationStackApiKey = (key || '').trim();
    this._emit('settings');
  }

  setPreferredMapView(view) {
    this.settings.preferredMapView = view;
    this._emit('map-view');
  }

  setTheme(theme) {
    this.settings.theme = theme === 'dark' ? 'dark' : 'light';
    this._emit('theme');
  }

  toggleTheme() {
    this.setTheme(this.settings.theme === 'dark' ? 'light' : 'dark');
  }

  setHomeCurrency(currency) {
    this.settings.homeCurrency = currency || 'MOP';
    this._emit('rates');
  }

  async fetchLiveExchangeRates(force = false) {
    const lastTs = this.settings.exchangeRatesUpdatedAt ? new Date(this.settings.exchangeRatesUpdatedAt).getTime() : 0;
    if (!force && lastTs && Date.now() - lastTs < RATES_CACHE_MS) {
      return { ok: true, cached: true };
    }

    const endpoints = [
      'https://open.er-api.com/v6/latest/MOP',
      'https://api.exchangerate-api.com/v4/latest/MOP',
    ];

    for (const url of endpoints) {
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const data = await resp.json();
        const rates = data?.rates;
        if (rates && rates.HKD && rates.JPY) {
          this.settings.exchangeRates = {
            ...DEFAULT_RATES_FROM_MOP,
            ...rates,
            MOP: 1,
          };
          this.settings.exchangeRatesUpdatedAt = new Date().toISOString();
          this.settings.exchangeRatesSource = '即時市場匯率';
          this._emit('rates');
          return { ok: true, cached: false };
        }
      } catch (_) {}
    }
    return { ok: false, cached: false };
  }

  // --- Trip CRUD ---
  createTrip({ title, destination, destinations, startDate, numDays = 3, currency = 'MOP', budgetTarget = 10000 }) {
    const days = [];
    for (let i = 0; i < Math.max(1, Math.min(30, Number(numDays) || 3)); i++) {
      days.push({ id: uid('day'), title: '', stops: [] });
    }
    const destList = normalizeDestinations(destinations, destination);
    const newTrip = {
      id: uid('trip'),
      title: title.trim() || '我的新旅程',
      destinations: destList,
      destination: destList.join(' · '),
      startDate: startDate || new Date().toISOString().slice(0, 10),
      currency,
      budgetTarget: Number(budgetTarget) || 0,
      notes: '',
      days,
      expenses: [],
      checklist: [
        { id: uid('chk'), text: '護照與證件', category: '證件財務', done: false },
        { id: uid('chk'), text: '電話卡 / eSIM', category: '電子產品', done: false },
        { id: uid('chk'), text: '充電器及轉插', category: '電子產品', done: false },
      ],
    };
    this.state.trips.unshift(newTrip);
    this.state.activeTripId = newTrip.id;
    this.state.activeDayIndex = 0;
    this.state.selectedStopId = null;
    this.state.activeTab = 'itinerary';
    this.state.currentView = 'trip';
    this._emit('trip');
    return newTrip;
  }

  duplicateTrip(tripId) {
    const orig = this.state.trips.find((t) => t.id === tripId);
    if (!orig) return null;
    const copy = deepClone(orig);
    copy.id = uid('trip');
    copy.title = `${orig.title}（副本）`;
    copy.days = copy.days.map((d) => ({
      ...d,
      id: uid('day'),
      stops: d.stops.map((s) => ({ ...s, id: uid('stop') })),
    }));
    copy.expenses = (copy.expenses || []).map((e) => ({ ...e, id: uid('exp') }));
    copy.checklist = (copy.checklist || []).map((c) => ({ ...c, id: uid('chk') }));
    this.state.trips.unshift(copy);
    this._emit('trip');
    return copy;
  }

  deleteTripById(tripId) {
    if (this.state.trips.length <= 1) return false;
    const idx = this.state.trips.findIndex((t) => t.id === tripId);
    if (idx === -1) return false;
    this.state.trips.splice(idx, 1);
    if (this.state.activeTripId === tripId) {
      this.state.activeTripId = this.state.trips[0].id;
      this.state.activeDayIndex = 0;
      this.state.selectedStopId = this.state.trips[0].days[0]?.stops[0]?.id || null;
    }
    this._emit('trip');
    return true;
  }

  updateActiveTrip(updates) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    const next = { ...updates };
    if ('destinations' in next || 'destination' in next) {
      const destList = normalizeDestinations(next.destinations, next.destination);
      next.destinations = destList;
      next.destination = destList.join(' · ');
    }
    Object.assign(trip, next);
    this._emit('trip');
  }

  deleteActiveTrip() {
    if (this.state.trips.length <= 1) return false;
    const idx = this.state.trips.findIndex((t) => t.id === this.state.activeTripId);
    if (idx === -1) return false;
    this.state.trips.splice(idx, 1);
    this.state.activeTripId = this.state.trips[0].id;
    this.state.activeDayIndex = 0;
    this.state.selectedStopId = this.state.trips[0].days[0]?.stops[0]?.id || null;
    this._emit('trip');
    return true;
  }

  // --- Day CRUD ---
  addDay(title = '') {
    const trip = this.getActiveTrip();
    if (!trip) return;
    trip.days.push({ id: uid('day'), title, stops: [] });
    this.state.activeDayIndex = trip.days.length - 1;
    this.state.selectedStopId = null;
    this._emit('day');
  }

  updateDayTitle(dayIndex, title) {
    const trip = this.getActiveTrip();
    if (!trip || !trip.days[dayIndex]) return;
    trip.days[dayIndex].title = title;
    this._emit('day');
  }

  deleteDay(dayIndex) {
    const trip = this.getActiveTrip();
    if (!trip || trip.days.length <= 1 || !trip.days[dayIndex]) return false;
    trip.days.splice(dayIndex, 1);
    this.state.activeDayIndex = Math.min(this.state.activeDayIndex, trip.days.length - 1);
    this.state.selectedStopId = trip.days[this.state.activeDayIndex]?.stops[0]?.id || null;
    this._emit('day');
    return true;
  }

  // --- Stop CRUD ---
  addStop(dayIndex, stopData) {
    const trip = this.getActiveTrip();
    if (!trip || !trip.days[dayIndex]) return null;
    const stop = {
      id: uid('stop'),
      name: (stopData.name || '新景點').trim(),
      category: stopData.category || 'sightseeing',
      startTime: stopData.startTime || '',
      duration: Math.max(1, Number(stopData.duration) || 30),
      address: (stopData.address || '').trim(),
      lat: stopData.lat != null && stopData.lat !== '' ? Number(stopData.lat) : null,
      lng: stopData.lng != null && stopData.lng !== '' ? Number(stopData.lng) : null,
      cost: Number(stopData.cost) || 0,
      costCurrency: stopData.costCurrency || trip.currency || 'MOP',
      sticker: stopData.sticker || '',
      notes: (stopData.notes || '').trim(),
      transportToNext: normalizeTransportMode(stopData.transportToNext || 'subway'),
      customTransitMinutes: Number(stopData.customTransitMinutes) > 0 ? Number(stopData.customTransitMinutes) : null,
      customTransitNote: (stopData.customTransitNote || '').trim(),
      flightInfo: stopData.flightInfo || null,
      url: (stopData.url || '').trim(),
    };
    trip.days[dayIndex].stops.push(stop);
    this.state.activeDayIndex = dayIndex;
    this.state.selectedStopId = stop.id;
    this._emit('stops');
    return stop;
  }

  updateStop(stopId, updates, targetDayIndex = null) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    for (let dIdx = 0; dIdx < trip.days.length; dIdx++) {
      const sIdx = trip.days[dIdx].stops.findIndex((s) => s.id === stopId);
      if (sIdx !== -1) {
        const stop = trip.days[dIdx].stops[sIdx];
        Object.assign(stop, updates);
        if (targetDayIndex !== null && targetDayIndex !== dIdx && trip.days[targetDayIndex]) {
          trip.days[dIdx].stops.splice(sIdx, 1);
          trip.days[targetDayIndex].stops.push(stop);
          this.state.activeDayIndex = targetDayIndex;
        }
        this.state.selectedStopId = stop.id;
        this._emit('stops');
        return;
      }
    }
  }

  deleteStop(stopId) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    for (let dIdx = 0; dIdx < trip.days.length; dIdx++) {
      const sIdx = trip.days[dIdx].stops.findIndex((s) => s.id === stopId);
      if (sIdx !== -1) {
        trip.days[dIdx].stops.splice(sIdx, 1);
        if (this.state.selectedStopId === stopId) {
          this.state.selectedStopId = trip.days[dIdx].stops[Math.max(0, sIdx - 1)]?.id || null;
        }
        this._emit('stops');
        return;
      }
    }
  }

  reorderStops(dayIndex, fromIndex, toIndex) {
    const trip = this.getActiveTrip();
    if (!trip || !trip.days[dayIndex]) return;
    const stops = trip.days[dayIndex].stops;
    if (
      fromIndex < 0 || fromIndex >= stops.length ||
      toIndex < 0 || toIndex >= stops.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const [moved] = stops.splice(fromIndex, 1);
    stops.splice(toIndex, 0, moved);
    this._emit('stops');
  }

  setTransportMode(stopId, mode) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    for (const day of trip.days) {
      const stop = day.stops.find((s) => s.id === stopId);
      if (stop) {
        stop.transportToNext = normalizeTransportMode(mode);
        this._emit('stops');
        return;
      }
    }
  }

  updateStopTransit(stopId, { transportToNext, customTransitMinutes, customTransitNote }) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    for (const day of trip.days) {
      const stop = day.stops.find((s) => s.id === stopId);
      if (stop) {
        if (transportToNext) stop.transportToNext = normalizeTransportMode(transportToNext);
        stop.customTransitMinutes = Number(customTransitMinutes) > 0 ? Math.round(Number(customTransitMinutes)) : null;
        stop.customTransitNote = (customTransitNote || '').trim();
        this._emit('stops');
        return;
      }
    }
  }

  updateStopFlightInfo(stopId, flightInfo) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    for (const day of trip.days) {
      const stop = day.stops.find((s) => s.id === stopId);
      if (stop) {
        stop.flightInfo = flightInfo ? { ...flightInfo } : null;
        if (flightInfo?.code && !stop.customTransitNote) {
          stop.customTransitNote = flightInfo.code;
        }
        this._emit('stops');
        return;
      }
    }
  }

  cycleTransportMode(stopId) {
    const modes = ['subway', 'rail', 'bus', 'ferry', 'flight', 'walking', 'driving', 'cycling'];
    const trip = this.getActiveTrip();
    if (!trip) return;
    for (const day of trip.days) {
      const stop = day.stops.find((s) => s.id === stopId);
      if (stop) {
        const curIdx = modes.indexOf(normalizeTransportMode(stop.transportToNext));
        stop.transportToNext = modes[(curIdx + 1) % modes.length];
        this._emit('stops');
        return;
      }
    }
  }

  // --- Budget / Expenses ---
  addExpense({ title, category, amount, currency, note }) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    trip.expenses = trip.expenses || [];
    trip.expenses.push({
      id: uid('exp'),
      title: title.trim(),
      category: category || 'other',
      amount: Number(amount) || 0,
      currency: currency || trip.currency || 'MOP',
      note: (note || '').trim(),
    });
    this._emit('budget');
  }

  deleteExpense(expenseId) {
    const trip = this.getActiveTrip();
    if (!trip || !trip.expenses) return;
    trip.expenses = trip.expenses.filter((e) => e.id !== expenseId);
    this._emit('budget');
  }

  // --- Checklist ---
  addChecklistItem(text, category = '衣物用品') {
    const trip = this.getActiveTrip();
    if (!trip || !text.trim()) return;
    trip.checklist = trip.checklist || [];
    trip.checklist.push({
      id: uid('chk'),
      text: text.trim(),
      category,
      done: false,
    });
    this._emit('checklist');
  }

  toggleChecklistItem(itemId) {
    const trip = this.getActiveTrip();
    if (!trip || !trip.checklist) return;
    const item = trip.checklist.find((c) => c.id === itemId);
    if (item) {
      item.done = !item.done;
      this._emit('checklist');
    }
  }

  deleteChecklistItem(itemId) {
    const trip = this.getActiveTrip();
    if (!trip || !trip.checklist) return;
    trip.checklist = trip.checklist.filter((c) => c.id !== itemId);
    this._emit('checklist');
  }

  applyPackingTemplate(items) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    trip.checklist = trip.checklist || [];
    const existing = new Set(trip.checklist.map((c) => c.text));
    items.forEach((it) => {
      if (!existing.has(it.text)) {
        trip.checklist.push({ id: uid('chk'), text: it.text, category: it.category, done: false });
      }
    });
    this._emit('checklist');
  }

  // --- Notes ---
  updateNotes(notes) {
    const trip = this.getActiveTrip();
    if (!trip) return;
    trip.notes = notes;
    this._emit('notes');
  }

  // --- Backup / Restore ---
  exportJson() {
    return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), trips: this.state.trips }, null, 2);
  }

  importJson(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    let importedTrips = [];
    if (Array.isArray(parsed)) {
      importedTrips = parsed;
    } else if (parsed && Array.isArray(parsed.trips)) {
      importedTrips = parsed.trips;
    } else if (parsed && parsed.days && parsed.title) {
      importedTrips = [parsed];
    } else {
      throw new Error('JSON 格式無效，找不到旅程資料');
    }

    if (importedTrips.length === 0) throw new Error('檔案中沒有旅程');

    // Give fresh IDs if colliding
    const existingIds = new Set(this.state.trips.map((t) => t.id));
    importedTrips.forEach((t) => {
      if (!t.id || existingIds.has(t.id)) t.id = uid('trip');
      if (!Array.isArray(t.days) || t.days.length === 0) {
        t.days = [{ id: uid('day'), title: '', stops: [] }];
      }
      t.expenses = t.expenses || [];
      t.checklist = t.checklist || [];
      this.state.trips.unshift(t);
    });

    this.state.activeTripId = importedTrips[0].id;
    this.state.activeDayIndex = 0;
    this.state.selectedStopId = importedTrips[0].days[0]?.stops[0]?.id || null;
    this._emit('trip');
    return importedTrips.length;
  }
}

export const store = new TripStore();
