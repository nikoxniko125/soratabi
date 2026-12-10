// Utility helpers: time math, Haversine distance, Google Maps deep links, export formatting

// Cute Japanese pastel-vivid palette harmonized with the SoraTabi icon
export const DAY_COLORS = [
  '#5B91B8', // Sora-iro Sky Blue
  '#E87455', // Coral Sunset
  '#5DA683', // Matcha Mint
  '#957EC7', // Ajisai Lavender
  '#E27D9E', // Sakura Rose
  '#E59A46', // Mikan Amber
  '#4CA4A6', // Asagi Teal
  '#6C84C9', // Fujiiro Periwinkle
];

export const CATEGORIES = {
  sightseeing: { label: '景點', emoji: '📸', color: '#3F769E', bg: '#EAF4FB' },
  food:        { label: '美食', emoji: '🍜', color: '#D45C3E', bg: '#FFF0EB' },
  cafe:        { label: '咖啡', emoji: '☕', color: '#995E26', bg: '#FFF5E5' },
  shopping:    { label: '購物', emoji: '🛍️', color: '#C45379', bg: '#FDEEF3' },
  hotel:       { label: '住宿', emoji: '🏨', color: '#7058A8', bg: '#F3EEFC' },
  transport:   { label: '交通', emoji: '🚆', color: '#3B8465', bg: '#EAF7F0' },
  other:       { label: '其他', emoji: '📌', color: '#536882', bg: '#F1ECE2' },
};

export const TRANSPORT_MODES = {
  subway:  { label: '地鐵',     emoji: '🚇', gmaps: 'transit',   speedKmh: 32,  overheadMin: 6,  detour: 1.25 },
  rail:    { label: '鐵路',     emoji: '🚄', gmaps: 'transit',   speedKmh: 75,  overheadMin: 12, detour: 1.20 },
  bus:     { label: '巴士',     emoji: '🚌', gmaps: 'transit',   speedKmh: 22,  overheadMin: 8,  detour: 1.30 },
  ferry:   { label: '渡輪',     emoji: '⛴️', gmaps: 'transit',   speedKmh: 40,  overheadMin: 15, detour: 1.08 },
  flight:  { label: '飛機',     emoji: '✈️', gmaps: 'transit',   speedKmh: 780, overheadMin: 25, detour: 1.00 },
  walking: { label: '步行',     emoji: '🚶', gmaps: 'walking',   speedKmh: 4.5, overheadMin: 1,  detour: 1.22 },
  driving: { label: '駕車/的士', emoji: '🚕', gmaps: 'driving',   speedKmh: 32,  overheadMin: 4,  detour: 1.28 },
  cycling: { label: '單車',     emoji: '🚲', gmaps: 'bicycling', speedKmh: 14,  overheadMin: 2,  detour: 1.22 },
};

export function normalizeTransportMode(mode) {
  if (!mode || mode === 'transit') return 'subway';
  return TRANSPORT_MODES[mode] ? mode : 'subway';
}

export const EXPENSE_CATEGORIES = {
  flight:        { label: '機票/交通', emoji: '✈️', color: '#0284C7' },
  accommodation: { label: '酒店住宿', emoji: '🏨', color: '#7C3AED' },
  food:          { label: '餐飲美食', emoji: '🍽️', color: '#EA580C' },
  sightseeing:   { label: '門票景點', emoji: '🎟️', color: '#2563EB' },
  shopping:      { label: '購物手信', emoji: '🛍️', color: '#DB2777' },
  other:         { label: '其他雜費', emoji: '🧾', color: '#64748B' },
};

export const CURRENCIES = {
  MOP: { symbol: 'MOP$', label: 'MOP (澳門幣)' },
  HKD: { symbol: 'HK$',  label: 'HKD (港幣)' },
  CNY: { symbol: '¥',    label: 'CNY (人民幣)' },
  JPY: { symbol: '¥',    label: 'JPY (日圓)' },
  TWD: { symbol: 'NT$',  label: 'TWD (台幣)' },
  KRW: { symbol: '₩',    label: 'KRW (韓圜)' },
  THB: { symbol: '฿',    label: 'THB (泰銖)' },
  USD: { symbol: 'US$',  label: 'USD (美元)' },
  EUR: { symbol: '€',    label: 'EUR (歐羅)' },
  GBP: { symbol: '£',    label: 'GBP (英鎊)' },
  SGD: { symbol: 'S$',   label: 'SGD (新加坡元)' },
};

// Built-in fallback rates: how many units of each currency equal 1 MOP
export const DEFAULT_RATES_FROM_MOP = {
  MOP: 1,
  HKD: 0.9709,
  CNY: 0.902,
  JPY: 19.1,
  TWD: 4.03,
  KRW: 174.0,
  THB: 4.25,
  USD: 0.1247,
  EUR: 0.1155,
  GBP: 0.0982,
  SGD: 0.1665,
};

export function convertCurrency(amount, fromCode = 'MOP', toCode = 'MOP', ratesFromMop = DEFAULT_RATES_FROM_MOP) {
  const num = Number(amount) || 0;
  if (fromCode === toCode) return num;
  const fromRate = Number(ratesFromMop?.[fromCode]) || DEFAULT_RATES_FROM_MOP[fromCode] || 1;
  const toRate = Number(ratesFromMop?.[toCode]) || DEFAULT_RATES_FROM_MOP[toCode] || 1;
  // Convert fromCode -> MOP -> toCode
  return (num / fromRate) * toRate;
}

export function formatMoney(amount, currency = 'MOP', decimals = null) {
  const cur = CURRENCIES[currency] || CURRENCIES.MOP;
  const num = Number(amount) || 0;
  const maxFrac = decimals !== null
    ? decimals
    : (currency === 'JPY' || currency === 'KRW' || currency === 'TWD' ? 0 : (Math.abs(num) < 100 && num % 1 !== 0 ? 1 : 0));
  return `${cur.symbol}${num.toLocaleString('en-US', { maximumFractionDigits: maxFrac })}`;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Parse & normalize multiple destinations for cross-country/multi-city trips
export function normalizeDestinations(destinations, fallbackStr = '') {
  let list = [];
  if (Array.isArray(destinations)) {
    list = destinations;
  } else if (typeof destinations === 'string' && destinations.trim()) {
    list = destinations.split(/[,，、/·・+]+/);
  } else if (typeof fallbackStr === 'string' && fallbackStr.trim()) {
    list = fallbackStr.split(/[,，、/·・+]+/);
  }
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = String(item || '').trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      out.push(clean);
    }
  }
  return out;
}

export function getTripDestinations(trip) {
  if (!trip) return [];
  if (Array.isArray(trip.destinations) && trip.destinations.length > 0) {
    return normalizeDestinations(trip.destinations);
  }
  return normalizeDestinations(null, trip.destination || '');
}

export function formatTripDestinations(trip, sep = ' · ') {
  return getTripDestinations(trip).join(sep);
}

export function getDayColor(dayIndex) {
  return DAY_COLORS[dayIndex % DAY_COLORS.length];
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatConvertedBadge(amount, fromCurrency, homeCurrency = 'MOP', rates = DEFAULT_RATES_FROM_MOP) {
  if (!fromCurrency || !homeCurrency || fromCurrency === homeCurrency) return '';
  const converted = convertCurrency(amount, fromCurrency, homeCurrency, rates);
  return `≈ ${formatMoney(converted, homeCurrency)}`;
}

export function addMinutesToTime(timeStr = '09:00', minutes = 60) {
  if (!timeStr || !timeStr.includes(':')) return '';
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return '';
  const total = (h * 60 + m + (Number(minutes) || 0)) % (24 * 60);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function formatDuration(minutes = 60) {
  const m = Number(minutes) || 0;
  if (m < 60) return `${m} 分鐘`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h} 小時 ${rem} 分` : `${h} 小時`;
}

export function getDayDateLabel(startDateStr, dayIndex) {
  if (!startDateStr) return '';
  const base = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + dayIndex);
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const mm = base.getMonth() + 1;
  const dd = base.getDate();
  const wd = weekdays[base.getDay()];
  return `${mm}/${dd} (${wd})`;
}

// Haversine straight-line distance in kilometers
export function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null || lng1 == null || lat2 == null || lng2 == null ||
    Number.isNaN(Number(lat1)) || Number.isNaN(Number(lat2))
  ) {
    return null;
  }
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Estimate realistic route distance & duration between two stops
export function estimateTransit(stopA, stopB, mode = 'subway') {
  const straightKm = haversineKm(stopA.lat, stopA.lng, stopB.lat, stopB.lng);
  if (straightKm === null) {
    return { distanceText: '未知距離', durationText: '查看路線', distanceKm: null, durationMin: null };
  }
  const norm = normalizeTransportMode(mode);
  const cfg = TRANSPORT_MODES[norm] || TRANSPORT_MODES.subway;
  const routeKm = straightKm * (cfg.detour || 1.25);
  const rawMin = Math.round((routeKm / cfg.speedKmh) * 60 + (routeKm > 0.15 ? cfg.overheadMin : 0));
  const durationMin = Math.max(2, rawMin);

  const distanceText = routeKm < 1
    ? `${Math.max(50, Math.round(routeKm * 1000))} m`
    : `${routeKm.toFixed(1)} km`;

  const durationText = durationMin >= 60
    ? `約 ${Math.floor(durationMin / 60)} 小時 ${durationMin % 60} 分`
    : `約 ${durationMin} 分鐘`;

  return { distanceText, durationText, distanceKm: routeKm, durationMin };
}

// Build Google Maps Embed iframe URL (works WITHOUT API Key!)
export function buildGoogleMapsEmbedUrl(stopOrQuery, zoom = 15) {
  if (!stopOrQuery) {
    return 'https://maps.google.com/maps?q=Tokyo&hl=zh-HK&z=12&output=embed';
  }
  if (typeof stopOrQuery === 'string') {
    return `https://maps.google.com/maps?q=${encodeURIComponent(stopOrQuery)}&hl=zh-HK&z=${zoom}&output=embed`;
  }
  const { name, address, lat, lng } = stopOrQuery;
  // Combine name + address for best Google Maps place card; fall back to lat,lng
  const query = name && address
    ? `${name} ${address}`
    : name
      ? `${name}${lat != null && lng != null ? ` @${lat},${lng}` : ''}`
      : lat != null && lng != null
        ? `${lat},${lng}`
        : 'Tokyo';
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&hl=zh-HK&z=${zoom}&output=embed`;
}

// Build Google Maps single place URL
export function buildGoogleMapsPlaceUrl(stop) {
  if (!stop) return 'https://www.google.com/maps';
  const query = stop.name && stop.address
    ? `${stop.name} ${stop.address}`
    : stop.lat != null && stop.lng != null
      ? `${stop.lat},${stop.lng}`
      : stop.name || '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// Build Google Maps point-to-point directions URL
export function buildGoogleMapsLegUrl(stopA, stopB, mode = 'subway') {
  const fmt = (s) => (s.lat != null && s.lng != null ? `${s.lat},${s.lng}` : s.name || s.address || '');
  const norm = normalizeTransportMode(mode);
  const travelmode = (TRANSPORT_MODES[norm] || TRANSPORT_MODES.subway).gmaps;
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(fmt(stopA))}&destination=${encodeURIComponent(fmt(stopB))}&travelmode=${travelmode}`;
}

// Build Apple Maps point-to-point & single place URLs
export function buildAppleMapsLegUrl(stopA, stopB, mode = 'subway') {
  const fmt = (s) => (s.lat != null && s.lng != null ? `${s.lat},${s.lng}` : s.name || s.address || '');
  const norm = normalizeTransportMode(mode);
  const dirflgMap = { walking: 'w', driving: 'd', cycling: 'w', subway: 'r', rail: 'r', bus: 'r', ferry: 'r', flight: 'r' };
  const dirflg = dirflgMap[norm] || 'r';
  return `https://maps.apple.com/?saddr=${encodeURIComponent(fmt(stopA))}&daddr=${encodeURIComponent(fmt(stopB))}&dirflg=${dirflg}`;
}

export function buildAppleMapsPlaceUrl(stop) {
  if (!stop) return 'https://maps.apple.com/';
  const q = stop.name || stop.address || '';
  if (stop.lat != null && stop.lng != null) {
    return `https://maps.apple.com/?ll=${stop.lat},${stop.lng}&q=${encodeURIComponent(q)}`;
  }
  return `https://maps.apple.com/?q=${encodeURIComponent(q)}`;
}

// Build Amap (高德地圖) point-to-point & single place URLs (WGS-84 auto-converted by Amap!)
export function buildAmapLegUrl(stopA, stopB, mode = 'subway') {
  const norm = normalizeTransportMode(mode);
  const amapModeMap = { walking: 'walk', driving: 'car', cycling: 'ride', subway: 'bus', rail: 'bus', bus: 'bus', ferry: 'bus', flight: 'bus' };
  const amapMode = amapModeMap[norm] || 'bus';
  const hasCoords = stopA?.lat != null && stopA?.lng != null && stopB?.lat != null && stopB?.lng != null;
  if (hasCoords) {
    const fromStr = `${stopA.lng},${stopA.lat},${stopA.name || '起點'}`;
    const toStr = `${stopB.lng},${stopB.lat},${stopB.name || '終點'}`;
    return `https://uri.amap.com/navigation?from=${encodeURIComponent(fromStr)}&to=${encodeURIComponent(toStr)}&mode=${amapMode}&coordinate=wgs84&callnative=1`;
  }
  return `https://uri.amap.com/search?keyword=${encodeURIComponent(stopB?.name || stopB?.address || '')}&callnative=1`;
}

export function buildAmapPlaceUrl(stop) {
  if (!stop) return 'https://uri.amap.com/';
  if (stop.lat != null && stop.lng != null) {
    return `https://uri.amap.com/marker?position=${stop.lng},${stop.lat}&name=${encodeURIComponent(stop.name || '')}&coordinate=wgs84&callnative=1`;
  }
  return `https://uri.amap.com/search?keyword=${encodeURIComponent(stop.name || stop.address || '')}&callnative=1`;
}

// Build Baidu Maps (百度地圖) point-to-point & single place URLs (coord_type=wgs84 auto-converts!)
export function buildBaiduMapsLegUrl(stopA, stopB, mode = 'subway') {
  const norm = normalizeTransportMode(mode);
  const baiduModeMap = { walking: 'walking', driving: 'driving', cycling: 'riding', subway: 'transit', rail: 'transit', bus: 'transit', ferry: 'transit', flight: 'transit' };
  const baiduMode = baiduModeMap[norm] || 'transit';
  const fmtPoint = (s, fallback) =>
    s?.lat != null && s?.lng != null
      ? `latlng:${s.lat},${s.lng}|name:${s.name || fallback}`
      : `name:${s?.name || s?.address || fallback}`;
  return `https://api.map.baidu.com/direction?origin=${encodeURIComponent(fmtPoint(stopA, '起點'))}&destination=${encodeURIComponent(fmtPoint(stopB, '終點'))}&mode=${baiduMode}&coord_type=wgs84&output=html&src=webapp.soratabi`;
}

export function buildBaiduMapsPlaceUrl(stop) {
  if (!stop) return 'https://map.baidu.com/';
  if (stop.lat != null && stop.lng != null) {
    return `https://api.map.baidu.com/marker?location=${stop.lat},${stop.lng}&title=${encodeURIComponent(stop.name || '')}&content=${encodeURIComponent(stop.address || stop.name || '')}&coord_type=wgs84&output=html&src=webapp.soratabi`;
  }
  return `https://api.map.baidu.com/geocoder?address=${encodeURIComponent(stop.name || stop.address || '')}&output=html&src=webapp.soratabi`;
}

// Unified Third-Party Map Providers list for Point-to-Point & Single-Stop navigation
export function buildThirdPartyRouteOptions(stopA, stopB, mode = 'subway') {
  return [
    {
      id: 'apple',
      name: 'Apple 地圖',
      subtitle: 'iOS / macOS 原生路線導航',
      emoji: '🍎',
      color: '#5B91B8',
      url: buildAppleMapsLegUrl(stopA, stopB, mode),
    },
    {
      id: 'google',
      name: 'Google 地圖',
      subtitle: '全球鐵路、步行與實時交通',
      emoji: '🗺️',
      color: '#E87455',
      url: buildGoogleMapsLegUrl(stopA, stopB, mode),
    },
    {
      id: 'amap',
      name: '高德地圖',
      subtitle: '港澳及中國內地精準導航',
      emoji: '🧭',
      color: '#4694D1',
      url: buildAmapLegUrl(stopA, stopB, mode),
    },
    {
      id: 'baidu',
      name: '百度地圖',
      subtitle: '內地地鐵巴士及全景路線',
      emoji: '🐾',
      color: '#5DA683',
      url: buildBaiduMapsLegUrl(stopA, stopB, mode),
    },
  ];
}

export function buildThirdPartyPlaceOptions(stop) {
  return [
    {
      id: 'apple',
      name: 'Apple 地圖',
      subtitle: '開啟 Apple Maps 查看地點',
      emoji: '🍎',
      color: '#5B91B8',
      url: buildAppleMapsPlaceUrl(stop),
    },
    {
      id: 'google',
      name: 'Google 地圖',
      subtitle: '睇評分、相片與營業時間',
      emoji: '🗺️',
      color: '#E87455',
      url: buildGoogleMapsPlaceUrl(stop),
    },
    {
      id: 'amap',
      name: '高德地圖',
      subtitle: '喺高德地圖標記此地點',
      emoji: '🧭',
      color: '#4694D1',
      url: buildAmapPlaceUrl(stop),
    },
    {
      id: 'baidu',
      name: '百度地圖',
      subtitle: '喺百度地圖查看周邊設施',
      emoji: '🐾',
      color: '#5DA683',
      url: buildBaiduMapsPlaceUrl(stop),
    },
  ];
}

// Build Google Maps multi-stop full-day route URL
export function buildGoogleMapsDayRouteUrl(stops) {
  const valid = (stops || []).filter((s) => s.name || (s.lat != null && s.lng != null));
  if (valid.length === 0) return 'https://www.google.com/maps';
  if (valid.length === 1) return buildGoogleMapsPlaceUrl(valid[0]);
  const fmt = (s) => (s.lat != null && s.lng != null ? `${s.lat},${s.lng}` : s.name || s.address);
  const origin = fmt(valid[0]);
  const destination = fmt(valid[valid.length - 1]);
  const waypoints = valid.slice(1, -1).map(fmt).join('|');
  let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=transit`;
  if (waypoints) {
    url += `&waypoints=${encodeURIComponent(waypoints)}`;
  }
  return url;
}

export const FLIGHT_STATUS_META = {
  scheduled: { label: '預計準點', emoji: '🕒', color: '#5B91B8', bg: '#EAF4FB' },
  ontime:    { label: '準點起飛', emoji: '🟢', color: '#2F7A57', bg: '#EAF7F0' },
  early:     { label: '提前出發', emoji: '🩵', color: '#2B7A9E', bg: '#E6F5FB' },
  delayed:   { label: '航班延誤', emoji: '🟡', color: '#B46916', bg: '#FFF5E5' },
  boarding:  { label: '正在登機', emoji: '📣', color: '#D86142', bg: '#FFF0EB' },
  cancelled: { label: '航班取消', emoji: '🔴', color: '#C93D3B', bg: '#FEF0EF' },
  landed:    { label: '已降落',   emoji: '✅', color: '#3B8465', bg: '#EAF7F0' },
};

// Smart IATA flight code extractor (e.g. "Finnair AY531" -> "AY531", "CX 548" -> "CX548")
export function extractFlightCode(text = '') {
  const s = String(text || '').toUpperCase();
  const match = s.match(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s*-?\s*(\d{1,4})\b/);
  if (!match) return '';
  return `${match[1]}${match[2]}`;
}

// 100% Free zero-API-key live flight lookup links
export function buildFlightLookupLinks(flightCode) {
  const code = (flightCode || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!code) return [];
  return [
    {
      id: 'google',
      name: 'Google 實時航班',
      subtitle: '最準確 · 睇延誤/取消/航廈/登機口',
      emoji: '🔍',
      color: '#E87455',
      url: `https://www.google.com/search?q=${encodeURIComponent(`${code} flight status`)}`,
    },
    {
      id: 'fr24',
      name: 'Flightradar24',
      subtitle: '實時飛機雷達軌跡與機型',
      emoji: '📡',
      color: '#5B91B8',
      url: `https://www.flightradar24.com/data/flights/${encodeURIComponent(code.toLowerCase())}`,
    },
    {
      id: 'flightaware',
      name: 'FlightAware',
      subtitle: '起降倒數與歷史準點率',
      emoji: '🛫',
      color: '#5DA683',
      url: `https://www.flightaware.com/live/flight/${encodeURIComponent(code)}`,
    },
  ];
}

// Generate clean shareable Cantonese text itinerary (great for WhatsApp / Telegram / LINE)
export function generateShareableText(trip, homeCurrency = 'MOP', rates = DEFAULT_RATES_FROM_MOP) {
  const lines = [];
  lines.push(`✈️ ${trip.title}｜空旅・SoraTabi`);
  const destText = formatTripDestinations(trip);
  if (destText) lines.push(`📍 目的地：${destText}`);
  if (trip.startDate) {
    const endLabel = getDayDateLabel(trip.startDate, Math.max(0, trip.days.length - 1));
    const startLabel = getDayDateLabel(trip.startDate, 0);
    lines.push(`📅 日期：${startLabel} ～ ${endLabel}（共 ${trip.days.length} 日）`);
  }
  lines.push('');

  trip.days.forEach((day, idx) => {
    const dateLabel = getDayDateLabel(trip.startDate, idx);
    lines.push(`━━ Day ${idx + 1}${dateLabel ? ` · ${dateLabel}` : ''}${day.title ? `｜${day.title}` : ''} ━━`);
    if (day.stops.length === 0) {
      lines.push('  （暫未安排行程）');
    } else {
      day.stops.forEach((stop, sIdx) => {
        const cat = CATEGORIES[stop.category] || CATEGORIES.other;
        const endTime = stop.startTime ? addMinutesToTime(stop.startTime, stop.duration) : '';
        const timeRange = stop.startTime ? `${stop.startTime}${endTime ? `-${endTime}` : ''}` : '';
        lines.push(`${sIdx + 1}. ${cat.emoji} ${stop.name}${timeRange ? ` (${timeRange})` : ''}`);
        if (stop.address) lines.push(`   📍 ${stop.address}`);
        if (stop.notes) lines.push(`   📝 ${stop.notes}`);
        if (stop.cost > 0) {
          const stopCur = stop.costCurrency || trip.currency;
          const conv = formatConvertedBadge(stop.cost, stopCur, homeCurrency, rates);
          lines.push(`   💰 ${formatMoney(stop.cost, stopCur)}${conv ? ` (${conv})` : ''}`);
        }
        if (sIdx < day.stops.length - 1) {
          const modeKey = normalizeTransportMode(stop.transportToNext);
          const m = TRANSPORT_MODES[modeKey];
          if (m) {
            const customDur = stop.customTransitMinutes > 0 ? ` · ${formatDuration(stop.customTransitMinutes)}` : '';
            const customNote = stop.customTransitNote ? ` (${stop.customTransitNote})` : '';
            const fi = stop.flightInfo;
            const gateBits = fi
              ? [fi.terminal ? `航廈 ${fi.terminal}` : '', fi.gate ? `登機口 ${fi.gate}` : '', fi.seat ? `座位 ${fi.seat}` : ''].filter(Boolean).join(' · ')
              : '';
            lines.push(`   ↓ ${m.emoji} ${m.label}${customDur}${customNote}${gateBits ? ` [${gateBits}]` : ''}`);
          }
        }
      });
      if (day.stops.length >= 2) {
        lines.push(`🗺️ 今日 Google Maps 路線：${buildGoogleMapsDayRouteUrl(day.stops)}`);
      }
    }
    lines.push('');
  });

  if (trip.notes && trip.notes.trim()) {
    lines.push('━━ 旅程備註 ━━');
    lines.push(trip.notes.trim());
  }

  return lines.join('\n');
}
