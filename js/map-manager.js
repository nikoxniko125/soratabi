// Dual-Mode Map Engine:
// 1. Google Maps JavaScript API (when user provides an API Key)
// 2. Interactive Route Map (Leaflet + Carto Voyager tiles, works out-of-the-box with no API key)
// 3. Embedded Google Maps iframe (real Google Maps place preview with zero API key)

import { POPULAR_PLACES } from './sample-data.js';
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsPlaceUrl,
  escapeHtml,
  getDayColor,
  normalizeTransportMode,
  CATEGORIES,
} from './utils.js';

const GOOGLE_DARK_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2c6675' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
  { featureType: 'poi.business', elementType: 'labels.icon', stylers: [{ visibility: 'simplified' }] },
];

const GOOGLE_LIGHT_STYLES = [
  { featureType: 'poi.business', elementType: 'labels.icon', stylers: [{ visibility: 'simplified' }] },
];

function createSvgPinDataUrl(number, color, isSelected) {
  const size = isSelected ? 40 : 32;
  const strokeW = isSelected ? 3 : 2;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size + 8}" viewBox="0 0 36 44">
      <filter id="s" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.28"/>
      </filter>
      <path d="M18 2C9.7 2 3 8.7 3 17c0 10.5 15 24 15 24s15-13.5 15-24C33 8.7 26.3 2 18 2z"
            fill="${color}" stroke="#ffffff" stroke-width="${strokeW}" filter="url(#s)"/>
      <text x="18" y="21" text-anchor="middle" fill="#ffffff" font-family="-apple-system,sans-serif"
            font-size="13" font-weight="700">${number}</text>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export class MapManager {
  constructor({
    leafletContainer,
    gmapContainer,
    embedIframe,
    embedBanner,
    onSelectStop,
    onPickLocation,
    onGoogleMapsStatus,
    onRouteComputed,
  }) {
    this.leafletContainer = leafletContainer;
    this.gmapContainer = gmapContainer;
    this.embedIframe = embedIframe;
    this.embedBanner = embedBanner;

    this.onSelectStop = onSelectStop;
    this.onPickLocation = onPickLocation;
    this.onGoogleMapsStatus = onGoogleMapsStatus;
    this.onRouteComputed = onRouteComputed;

    // Mode states
    this.viewMode = 'interactive'; // 'interactive' | 'embed'
    this.theme = 'light'; // 'light' | 'dark'
    this.tileStyle = 'osm'; // 'osm' | 'esri' | 'satellite'
    this.pickMode = false;
    this.apiKey = '';
    this.googleReady = false;
    this.googleError = null;

    // Leaflet state
    this.leafletMap = null;
    this.leafletTileLayer = null;
    this.leafletLayers = [];
    this.leafletMarkersById = new Map();

    // Google Maps state
    this.gmap = null;
    this.gmapMarkers = [];
    this.gmapMarkersById = new Map();
    this.gmapPolylines = [];
    this.gmapInfoWindow = null;
    this.directionsService = null;
    this.geocoder = null;
    this.placesAutocomplete = null;
    this.placesService = null;

    // Last rendered snapshot for fitBounds / refresh
    this._lastRenderArgs = null;
    this._lastEmbedUrl = '';

    this._initLeaflet();
  }

  _initLeaflet() {
    if (!window.L || !this.leafletContainer) return;
    if (this.leafletMap) return;

    this.leafletMap = window.L.map(this.leafletContainer, {
      center: [35.6812, 139.7671],
      zoom: 12,
      zoomControl: false,
    });

    window.L.control.zoom({ position: 'bottomright' }).addTo(this.leafletMap);

    this._applyLeafletTiles();

    this.leafletMap.on('click', (e) => {
      if (!this.pickMode) return;
      this._handleMapPick(e.latlng.lat, e.latlng.lng);
    });
  }

  _applyLeafletTiles() {
    if (!this.leafletMap || !window.L) return;
    if (this.leafletTileLayer) {
      this.leafletMap.removeLayer(this.leafletTileLayer);
    }

    const styles = {
      osm: {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      },
      esri: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri',
        maxZoom: 19,
      },
      satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      },
    };

    const cfg = styles[this.tileStyle] || styles.osm;
    this.leafletContainer?.classList.toggle('satellite-layer', this.tileStyle === 'satellite');

    let errorCount = 0;
    this.leafletTileLayer = window.L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    });

    // Automatic fallback from OSM -> Esri if tile server fails to load
    this.leafletTileLayer.on('tileerror', () => {
      errorCount++;
      if (errorCount === 4 && this.tileStyle === 'osm') {
        this.setTileStyle('esri');
      }
    });

    this.leafletTileLayer.addTo(this.leafletMap);
  }

  setTileStyle(style) {
    const valid = ['osm', 'esri', 'satellite'];
    const next = valid.includes(style) ? style : 'osm';
    if (next === this.tileStyle && this.leafletTileLayer) return;
    this.tileStyle = next;
    this._applyLeafletTiles();
  }

  cycleTileStyle() {
    const order = ['osm', 'esri', 'satellite'];
    const next = order[(order.indexOf(this.tileStyle) + 1) % order.length];
    this.setTileStyle(next);
    return next;
  }

  setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    if (next === this.theme) return;
    this.theme = next;
    if (this.gmap) {
      this.gmap.setOptions({ styles: next === 'dark' ? GOOGLE_DARK_STYLES : GOOGLE_LIGHT_STYLES });
    }
  }

  async setGoogleMapsApiKey(apiKey) {
    const trimmed = (apiKey || '').trim();
    if (trimmed === this.apiKey && (this.googleReady || !trimmed)) {
      return;
    }

    this.apiKey = trimmed;
    this.googleError = null;

    if (!trimmed) {
      this.googleReady = false;
      this._updateContainerVisibility();
      this.onGoogleMapsStatus?.({ mode: 'free', message: '免 API Key 模式運作中' });
      if (this._lastRenderArgs) this.render(...this._lastRenderArgs);
      return;
    }

    this.onGoogleMapsStatus?.({ mode: 'loading', message: '正在載入 Google Maps API...' });

    try {
      await this._loadGoogleMapsScript(trimmed);
      this._initGoogleMap();
      this.googleReady = true;
      this._updateContainerVisibility();
      this.onGoogleMapsStatus?.({ mode: 'google', message: 'Google Maps API 已啟用' });
      if (this._lastRenderArgs) this.render(...this._lastRenderArgs);
    } catch (err) {
      this.googleReady = false;
      this.googleError = err.message || 'Google Maps API 載入失敗';
      this._updateContainerVisibility();
      this.onGoogleMapsStatus?.({ mode: 'error', message: this.googleError });
      if (this._lastRenderArgs) this.render(...this._lastRenderArgs);
    }
  }

  _loadGoogleMapsScript(apiKey) {
    return new Promise((resolve, reject) => {
      // Remove any previous failed script
      const prev = document.getElementById('tripmap-gmaps-script');
      if (prev && (!window.google || !window.google.maps)) {
        prev.remove();
      }
      if (window.google && window.google.maps) {
        resolve();
        return;
      }

      window.gm_authFailure = () => {
        this.googleReady = false;
        this.googleError = 'Google Maps API Key 無效或未啟用 Maps JavaScript API';
        this._updateContainerVisibility();
        this.onGoogleMapsStatus?.({ mode: 'error', message: this.googleError });
      };

      const callbackName = '__tripmapGoogleMapsReady';
      window[callbackName] = () => {
        delete window[callbackName];
        resolve();
      };

      const script = document.createElement('script');
      script.id = 'tripmap-gmaps-script';
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&language=zh-HK&region=HK&v=weekly&callback=${callbackName}`;
      script.onerror = () => {
        delete window[callbackName];
        reject(new Error('無法連線至 Google Maps API，請檢查網絡或 API Key'));
      };
      document.head.appendChild(script);
    });
  }

  _initGoogleMap() {
    if (!window.google || !window.google.maps || !this.gmapContainer) return;
    if (this.gmap) return;

    this.gmap = new window.google.maps.Map(this.gmapContainer, {
      center: { lat: 35.6812, lng: 139.7671 },
      zoom: 12,
      mapTypeControl: false,
      streetViewControl: true,
      fullscreenControl: false,
      styles: this.theme === 'dark' ? GOOGLE_DARK_STYLES : GOOGLE_LIGHT_STYLES,
    });

    this.gmapInfoWindow = new window.google.maps.InfoWindow();
    this.directionsService = new window.google.maps.DirectionsService();
    this.geocoder = new window.google.maps.Geocoder();
    if (window.google.maps.places) {
      this.placesAutocomplete = new window.google.maps.places.AutocompleteService();
      this.placesService = new window.google.maps.places.PlacesService(this.gmap);
    }

    this.gmap.addListener('click', (e) => {
      if (!this.pickMode || !e.latLng) return;
      this._handleMapPick(e.latLng.lat(), e.latLng.lng());
    });
  }

  setViewMode(mode) {
    this.viewMode = mode === 'embed' ? 'embed' : 'interactive';
    this._updateContainerVisibility();
    if (this._lastRenderArgs) {
      this.render(...this._lastRenderArgs);
    }
    if (this.viewMode === 'interactive') {
      this.invalidateSize();
    }
  }

  setPickMode(enabled) {
    this.pickMode = Boolean(enabled);
    const cursor = this.pickMode ? 'crosshair' : '';
    if (this.leafletContainer) this.leafletContainer.style.cursor = cursor;
    if (this.gmap) this.gmap.setOptions({ draggableCursor: cursor || null });
  }

  _updateContainerVisibility() {
    const isEmbed = this.viewMode === 'embed';
    const useGoogle = !isEmbed && this.googleReady && this.gmap;

    this.leafletContainer.classList.toggle('hidden', isEmbed || useGoogle);
    this.gmapContainer.classList.toggle('hidden', isEmbed || !useGoogle);
    this.embedIframe.parentElement.classList.toggle('hidden', !isEmbed);
  }

  invalidateSize() {
    setTimeout(() => {
      if (this.leafletMap) this.leafletMap.invalidateSize();
      if (this.gmap && window.google?.maps) {
        window.google.maps.event.trigger(this.gmap, 'resize');
      }
    }, 120);
  }

  render(trip, activeDayIndex, selectedStopId, showAllDays = false) {
    this._lastRenderArgs = [trip, activeDayIndex, selectedStopId, showAllDays];
    this._updateContainerVisibility();

    if (!trip) return;

    // Always keep the embedded Google Maps synced with the currently focused stop / day
    this._updateGoogleEmbed(trip, activeDayIndex, selectedStopId);

    if (this.viewMode === 'embed') return;

    if (this.googleReady && this.gmap) {
      this._renderGoogleMap(trip, activeDayIndex, selectedStopId, showAllDays);
    } else {
      this._renderLeafletMap(trip, activeDayIndex, selectedStopId, showAllDays);
    }
  }

  _updateGoogleEmbed(trip, activeDayIndex, selectedStopId) {
    let targetStop = null;
    for (const day of trip.days) {
      const found = day.stops.find((s) => s.id === selectedStopId);
      if (found) {
        targetStop = found;
        break;
      }
    }
    if (!targetStop) {
      const activeDay = trip.days[activeDayIndex];
      targetStop = activeDay?.stops[0] || null;
    }

    const url = targetStop
      ? buildGoogleMapsEmbedUrl(targetStop, 15)
      : buildGoogleMapsEmbedUrl(trip.destination || trip.title || 'Tokyo', 12);

    if (url !== this._lastEmbedUrl) {
      this._lastEmbedUrl = url;
      this.embedIframe.src = url;
    }

    if (this.embedBanner) {
      if (targetStop) {
        this.embedBanner.innerHTML = `
          <span>Google Maps 正顯示：<strong>${escapeHtml(targetStop.name)}</strong></span>
          <a href="${buildGoogleMapsPlaceUrl(targetStop)}" target="_blank" rel="noopener">喺 Google Maps App 開啟 ↗</a>
        `;
      } else {
        this.embedBanner.innerHTML = `
          <span>Google Maps 預覽：<strong>${escapeHtml(trip.destination || trip.title)}</strong>（點選左側景點即時切換）</span>
        `;
      }
    }
  }

  _collectDaysToRender(trip, activeDayIndex, showAllDays) {
    if (showAllDays) {
      return trip.days.map((day, idx) => ({ day, dayIndex: idx }));
    }
    const day = trip.days[activeDayIndex];
    return day ? [{ day, dayIndex: activeDayIndex }] : [];
  }

  _renderLeafletMap(trip, activeDayIndex, selectedStopId, showAllDays) {
    if (!this.leafletMap || !window.L) return;

    // Clear previous layers
    this.leafletLayers.forEach((layer) => this.leafletMap.removeLayer(layer));
    this.leafletLayers = [];
    this.leafletMarkersById.clear();

    const groups = this._collectDaysToRender(trip, activeDayIndex, showAllDays);
    const boundsPoints = [];
    let selectedLatLng = null;

    groups.forEach(({ day, dayIndex }) => {
      const color = getDayColor(dayIndex);
      const validStops = day.stops.filter((s) => s.lat != null && s.lng != null && !Number.isNaN(s.lat));
      const latlngs = validStops.map((s) => [s.lat, s.lng]);

      if (latlngs.length >= 2) {
        const polyline = window.L.polyline(latlngs, {
          color,
          weight: showAllDays && dayIndex !== activeDayIndex ? 2.5 : 3.5,
          opacity: showAllDays && dayIndex !== activeDayIndex ? 0.55 : 0.85,
          dashArray: '8, 7',
        }).addTo(this.leafletMap);
        this.leafletLayers.push(polyline);
      }

      validStops.forEach((stop, idx) => {
        const isSelected = stop.id === selectedStopId;
        const icon = window.L.divIcon({
          className: 'custom-map-pin-wrapper',
          html: `<div class="custom-map-pin ${isSelected ? 'selected' : ''}" style="--pin-color:${color}">
                   <span>${idx + 1}</span>
                 </div>`,
          iconSize: [32, 38],
          iconAnchor: [16, 36],
          popupAnchor: [0, -34],
        });

        const cat = CATEGORIES[stop.category] || CATEGORIES.other;
        const marker = window.L.marker([stop.lat, stop.lng], {
          icon,
          zIndexOffset: isSelected ? 1000 : 100 + idx,
        }).addTo(this.leafletMap);

        marker.bindPopup(`
          <div class="map-popup">
            <div class="map-popup-day" style="color:${color}">Day ${dayIndex + 1} · 第 ${idx + 1} 站 · ${cat.emoji} ${cat.label}</div>
            <div class="map-popup-title">${escapeHtml(stop.name)}</div>
            ${stop.address ? `<div class="map-popup-addr">${escapeHtml(stop.address)}</div>` : ''}
            <a class="map-popup-link" href="${buildGoogleMapsPlaceUrl(stop)}" target="_blank" rel="noopener">喺 Google Maps 查看 ↗</a>
          </div>
        `);

        marker.on('click', () => {
          this.onSelectStop?.(stop.id);
        });

        this.leafletLayers.push(marker);
        this.leafletMarkersById.set(stop.id, marker);
        boundsPoints.push([stop.lat, stop.lng]);
        if (isSelected) selectedLatLng = [stop.lat, stop.lng];
      });
    });

    if (selectedLatLng) {
      this.leafletMap.panTo(selectedLatLng, { animate: true, duration: 0.45 });
    } else if (boundsPoints.length > 0) {
      this.fitBounds();
    }
  }

  _renderGoogleMap(trip, activeDayIndex, selectedStopId, showAllDays) {
    if (!this.gmap || !window.google?.maps) return;

    this.gmapMarkers.forEach((m) => m.setMap(null));
    this.gmapPolylines.forEach((p) => p.setMap(null));
    this.gmapMarkers = [];
    this.gmapPolylines = [];
    this.gmapMarkersById.clear();

    const groups = this._collectDaysToRender(trip, activeDayIndex, showAllDays);
    const bounds = new window.google.maps.LatLngBounds();
    let pointCount = 0;
    let selectedPos = null;

    groups.forEach(({ day, dayIndex }) => {
      const color = getDayColor(dayIndex);
      const validStops = day.stops.filter((s) => s.lat != null && s.lng != null);
      const path = validStops.map((s) => ({ lat: s.lat, lng: s.lng }));

      if (path.length >= 2) {
        const line = new window.google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: color,
          strokeOpacity: showAllDays && dayIndex !== activeDayIndex ? 0.5 : 0.85,
          strokeWeight: 4,
          map: this.gmap,
        });
        this.gmapPolylines.push(line);
      }

      validStops.forEach((stop, idx) => {
        const isSelected = stop.id === selectedStopId;
        const pos = { lat: stop.lat, lng: stop.lng };
        const marker = new window.google.maps.Marker({
          position: pos,
          map: this.gmap,
          title: stop.name,
          zIndex: isSelected ? 1000 : 100 + idx,
          icon: {
            url: createSvgPinDataUrl(idx + 1, color, isSelected),
            scaledSize: new window.google.maps.Size(isSelected ? 40 : 32, isSelected ? 48 : 40),
            anchor: new window.google.maps.Point(isSelected ? 20 : 16, isSelected ? 46 : 38),
          },
        });

        const cat = CATEGORIES[stop.category] || CATEGORIES.other;
        marker.addListener('click', () => {
          this.gmapInfoWindow.setContent(`
            <div class="map-popup">
              <div class="map-popup-day" style="color:${color}">Day ${dayIndex + 1} · 第 ${idx + 1} 站 · ${cat.emoji} ${cat.label}</div>
              <div class="map-popup-title">${escapeHtml(stop.name)}</div>
              ${stop.address ? `<div class="map-popup-addr">${escapeHtml(stop.address)}</div>` : ''}
              <a class="map-popup-link" href="${buildGoogleMapsPlaceUrl(stop)}" target="_blank" rel="noopener">喺 Google Maps 查看 ↗</a>
            </div>
          `);
          this.gmapInfoWindow.open(this.gmap, marker);
          this.onSelectStop?.(stop.id);
        });

        this.gmapMarkers.push(marker);
        this.gmapMarkersById.set(stop.id, marker);
        bounds.extend(pos);
        pointCount++;
        if (isSelected) selectedPos = pos;
      });
    });

    if (selectedPos) {
      this.gmap.panTo(selectedPos);
    } else if (pointCount > 0) {
      this.gmap.fitBounds(bounds, 56);
    }

    // In Google Maps API mode, also query real Directions travel times for the active day
    if (this.directionsService && trip.days[activeDayIndex]) {
      this._fetchGoogleDirectionsForDay(trip.days[activeDayIndex]);
    }
  }

  _fetchGoogleDirectionsForDay(day) {
    if (!this.directionsService || !window.google?.maps) return;
    const stops = day.stops;
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (a.lat == null || b.lat == null) continue;
      const modeKey = normalizeTransportMode(a.transportToNext);
      // Skip Google ground Directions for flights (Google Directions routes overland trains/buses)
      // and skip if user manually set a custom transit duration
      if (modeKey === 'flight' || (a.customTransitMinutes && Number(a.customTransitMinutes) > 0)) {
        continue;
      }
      const modeMap = {
        walking: window.google.maps.TravelMode.WALKING,
        driving: window.google.maps.TravelMode.DRIVING,
        cycling: window.google.maps.TravelMode.BICYCLING,
        subway: window.google.maps.TravelMode.TRANSIT,
        rail: window.google.maps.TravelMode.TRANSIT,
        bus: window.google.maps.TravelMode.TRANSIT,
        ferry: window.google.maps.TravelMode.TRANSIT,
      };
      this.directionsService.route(
        {
          origin: { lat: a.lat, lng: a.lng },
          destination: { lat: b.lat, lng: b.lng },
          travelMode: modeMap[modeKey] || window.google.maps.TravelMode.TRANSIT,
        },
        (result, status) => {
          if (status === 'OK' && result?.routes?.[0]?.legs?.[0]) {
            const leg = result.routes[0].legs[0];
            this.onRouteComputed?.(`${a.id}_${b.id}_${modeKey}`, {
              distanceText: leg.distance?.text || '',
              durationText: leg.duration?.text || '',
              source: 'google',
            });
          }
        }
      );
    }
  }

  focusStop(stop) {
    if (!stop) return;
    if (this.viewMode === 'embed') {
      const url = buildGoogleMapsEmbedUrl(stop, 16);
      if (url !== this._lastEmbedUrl) {
        this._lastEmbedUrl = url;
        this.embedIframe.src = url;
      }
      return;
    }

    if (stop.lat == null || stop.lng == null) return;

    if (this.googleReady && this.gmap) {
      this.gmap.panTo({ lat: stop.lat, lng: stop.lng });
      if (this.gmap.getZoom() < 14) this.gmap.setZoom(15);
    } else if (this.leafletMap) {
      this.leafletMap.setView([stop.lat, stop.lng], Math.max(this.leafletMap.getZoom(), 14), {
        animate: true,
      });
      const marker = this.leafletMarkersById.get(stop.id);
      if (marker) marker.openPopup();
    }
  }

  fitBounds() {
    if (!this._lastRenderArgs) return;
    const [trip, activeDayIndex, , showAllDays] = this._lastRenderArgs;
    if (!trip) return;
    const groups = this._collectDaysToRender(trip, activeDayIndex, showAllDays);
    const pts = [];
    groups.forEach(({ day }) => {
      day.stops.forEach((s) => {
        if (s.lat != null && s.lng != null) pts.push([s.lat, s.lng]);
      });
    });
    if (pts.length === 0) return;

    if (this.googleReady && this.gmap && window.google?.maps) {
      const bounds = new window.google.maps.LatLngBounds();
      pts.forEach(([lat, lng]) => bounds.extend({ lat, lng }));
      this.gmap.fitBounds(bounds, 56);
    } else if (this.leafletMap && window.L) {
      if (pts.length === 1) {
        this.leafletMap.setView(pts[0], 15, { animate: true });
      } else {
        this.leafletMap.fitBounds(window.L.latLngBounds(pts), { padding: [52, 52], animate: true });
      }
    }
  }

  async _handleMapPick(lat, lng) {
    let name = '自訂地圖標記';
    let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    // Try reverse geocoding (Google Geocoder first if available, else Nominatim)
    if (this.googleReady && this.geocoder) {
      try {
        const res = await new Promise((resolve) => {
          this.geocoder.geocode({ location: { lat, lng } }, (results, status) => {
            resolve(status === 'OK' && results?.[0] ? results[0] : null);
          });
        });
        if (res) {
          address = res.formatted_address;
          name = res.address_components?.[0]?.long_name || address.split(',')[0];
        }
      } catch (_) {}
    } else {
      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=zh-HK,zh-TW,en`
        );
        if (resp.ok) {
          const data = await resp.json();
          if (data.name) name = data.name;
          else if (data.address?.tourism || data.address?.amenity || data.address?.road) {
            name = data.address.tourism || data.address.amenity || data.address.road;
          }
          if (data.display_name) address = data.display_name.split(',').slice(0, 3).join(', ');
        }
      } catch (_) {}
    }

    this.setPickMode(false);
    this.onPickLocation?.({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)), name, address });
  }

  // Parse a pasted Google Maps URL (extracts exact coordinates & place name)
  _parseGoogleMapsUrl(text) {
    if (!/^https?:\/\/.*google\.[^/]+\/maps/i.test(text)) return null;
    const atMatch = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const bangMatch = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const qCoordMatch = text.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
    const coord = bangMatch || atMatch || qCoordMatch;
    if (!coord) return null;

    const lat = Number(coord[1]);
    const lng = Number(coord[2]);
    let name = 'Google Maps 位置';
    const placeMatch = text.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch) {
      try {
        name = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
      } catch (_) {}
    }
    return {
      name,
      address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      lat,
      lng,
      source: 'Google Maps 連結',
    };
  }

  // Unified place search:
  // 0. Pasted Google Maps URL
  // 1. Native Google Maps Places API (New) -> Legacy PlacesService (Traditional Chinese zh-HK)
  // 2. Fallback (No API Key): Local popular spots + Traditional Chinese Wikipedia GeoSearch + Nominatim
  async searchPlaces(query) {
    const q = (query || '').trim();
    if (!q) return [];

    // 0. Direct Google Maps link paste
    const parsedUrl = this._parseGoogleMapsUrl(q);
    if (parsedUrl) return [parsedUrl];

    // 1. Native Google Maps Places API (when API Key is active)
    if (this.googleReady && window.google?.maps?.places) {
      // 1a. Modern Places API (New) — works on all 2025/2026+ Google Cloud projects
      if (typeof window.google.maps.places.Place?.searchByText === 'function') {
        try {
          const { places } = await window.google.maps.places.Place.searchByText({
            textQuery: q,
            fields: ['displayName', 'formattedAddress', 'location', 'rating'],
            language: 'zh-HK',
            maxResultCount: 7,
          });
          if (places && places.length > 0) {
            return places.map((p) => ({
              name: p.displayName || q,
              address: p.formattedAddress || '',
              lat: typeof p.location?.lat === 'function' ? p.location.lat() : (p.location?.lat ?? null),
              lng: typeof p.location?.lng === 'function' ? p.location.lng() : (p.location?.lng ?? null),
              rating: p.rating,
              source: p.rating ? `Google Maps ★${p.rating}` : 'Google Maps',
            }));
          }
        } catch (err) {
          console.warn('Places API (New) searchByText fallback:', err);
        }
      }

      // 1b. Legacy PlacesService fallback
      if (this.placesService) {
        try {
          const results = await new Promise((resolve) => {
            this.placesService.textSearch({ query: q }, (res, status) => {
              if (status === window.google.maps.places.PlacesServiceStatus.OK && res) {
                resolve(
                  res.slice(0, 7).map((p) => ({
                    name: p.name,
                    address: p.formatted_address || '',
                    lat: p.geometry?.location?.lat() ?? null,
                    lng: p.geometry?.location?.lng() ?? null,
                    rating: p.rating,
                    source: p.rating ? `Google Maps ★${p.rating}` : 'Google Maps',
                  }))
                );
              } else {
                resolve([]);
              }
            });
          });
          if (results.length > 0) return results;
        } catch (_) {}
      }
    }

    // 2. No-API-Key Fallback: Local popular spots + Traditional Chinese Wikipedia GeoSearch + Nominatim
    const lower = q.toLowerCase();
    const localMatches = POPULAR_PLACES.filter(
      (p) => p.name.toLowerCase().includes(lower) || p.address.toLowerCase().includes(lower)
    ).map((p) => ({ ...p, source: '熱門地點' }));

    // 2a. Traditional Chinese Wikipedia GeoSearch (great for global airports, landmarks & cities in 繁體中文!)
    const wikiPromise = fetch(
      `https://zh.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6&prop=coordinates|description&colimit=6&uselang=zh-hk&variant=zh-hk&format=json&origin=*`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const pages = Object.values(data?.query?.pages || {});
        return pages
          .filter((p) => Array.isArray(p.coordinates) && p.coordinates.length > 0)
          .sort((a, b) => (a.index || 99) - (b.index || 99))
          .map((p) => ({
            name: p.title,
            address: p.description || `${p.coordinates[0].lat.toFixed(4)}, ${p.coordinates[0].lon.toFixed(4)}`,
            lat: Number(p.coordinates[0].lat),
            lng: Number(p.coordinates[0].lon),
            source: '繁中地標',
          }));
      })
      .catch(() => []);

    // 2b. OpenStreetMap Nominatim (secondary fallback)
    const osmPromise = fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=zh-HK,zh-TW,en&q=${encodeURIComponent(q)}`
    )
      .then((r) => (r.ok ? r.json() : []))
      .then((data) =>
        (data || []).map((item) => {
          const parts = (item.display_name || '').split(',').map((s) => s.trim());
          return {
            name: item.name || parts[0] || q,
            address: parts.slice(0, 3).join(', '),
            lat: Number(item.lat),
            lng: Number(item.lon),
            source: 'OSM 地圖',
          };
        })
      )
      .catch(() => []);

    const [wikiMatches, osmMatches] = await Promise.all([wikiPromise, osmPromise]);

    // Deduplicate by name, prioritizing Local -> Traditional Chinese Geo -> OSM
    const seen = new Set();
    const merged = [];
    for (const item of [...localMatches, ...wikiMatches, ...osmMatches]) {
      const key = item.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }
    return merged.slice(0, 7);
  }
}
