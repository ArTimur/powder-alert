const el = id => document.getElementById(id);
let map, marker, forecastData = [], forecastPoint, snowSummary, lastPrecipitation, hours = 72, requestId = 0, elevationRequest = 0;
let spots = [];
try { spots = JSON.parse(localStorage.getItem('powder-test-spots') || '[]'); } catch {}
if (!Array.isArray(spots)) spots = [];

function point() {
  return {lat: Number(el('lat').value), lon: Number(el('lon').value), alt: Number(el('alt').value)};
}
// Approximate search areas suggest links only. They do not define bulletin coverage.
function updateAvalancheSource() {
  const {lat, lon} = point();
  const areas = [
    [36.55, 36.85, 137.70, 138.05, 'av-japan', 'Япония · JAN'],
    [42.42, 42.62, 44.38, 44.63, 'av-georgia', 'Грузия · Avalanche Georgia'],
    [67.50, 67.75, 33.30, 34.00, 'av-kirovsk', 'Россия · Кировск'],
    [43.60, 43.76, 40.12, 40.40, 'av-rosa', 'Роза Хутор · лавинная служба'],
    [43.0, 43.4, -1.9, -1.0, 'av-basque', 'Страна Басков · французские Пиренеи'],
    [42.42, 42.66, 1.40, 1.80, 'av-andorra', 'Андорра · Meteo Andorra']
  ];
  const match = validCoordinates() && el('lat').value !== '' && el('lon').value !== '' &&
    areas.find(([south, north, west, east]) => lat >= south && lat <= north && lon >= west && lon <= east);
  el('avalanche-near').hidden = !match;
  el('avalanche-unmatched').hidden = !!match;
  if (match) {
    const link = el('avalanche-near-link');
    link.href = el(match[4]).href;
    link.textContent = t(match[5]);
  }
}
function rememberPoint(lat, lon, alt = null) {
  try { localStorage.setItem('powder-last-point', JSON.stringify({lat, lon, alt})); } catch {}
}
let restoreElevation = false;
try {
  const saved = JSON.parse(localStorage.getItem('powder-last-point') || 'null');
  if (saved && Number.isFinite(saved.lat) && Math.abs(saved.lat) <= 85 &&
      Number.isFinite(saved.lon) && Math.abs(saved.lon) <= 180) {
    el('lat').value = saved.lat;
    el('lon').value = saved.lon;
    if (Number.isFinite(saved.alt) && saved.alt >= -500 && saved.alt <= 9000) el('alt').value = saved.alt;
    else restoreElevation = true;
  }
} catch {}
el('map-language').value = appLanguage;
function syncAltitudeSlider() {
  const value = el('alt').valueAsNumber;
  if (Number.isFinite(value)) el('alt-slider').value = Math.max(-500, Math.min(9000, value));
}
function setPoint(lat, lon, alt) {
  el('lat').value = Number(lat).toFixed(5);
  el('lon').value = Number(lon).toFixed(5);
  updateAvalancheSource();
  if (marker) marker.setLatLng([lat, lon]);
  rememberPoint(lat, lon, alt ?? null);
  if (alt !== undefined) {
    elevationRequest++;
    el('alt').value = alt;
    syncAltitudeSlider();
    setMessage('elevation-status', 'Высота сохранённого спота. Можно изменить вручную.');
  } else {
    findElevation();
  }
}
function validCoordinates() {
  return el('lat').checkValidity() && el('lon').checkValidity();
}
for (const id of ['lat', 'lon']) el(id).addEventListener('input', updateAvalancheSource);
updateAvalancheSource();
async function findElevation() {
  const id = ++elevationRequest;
  if (!validCoordinates()) {
    setMessage('elevation-status', 'Укажи корректные координаты.');
    return;
  }
  const p = point();
  rememberPoint(p.lat, p.lon);
  el('alt').value = '';
  setMessage('elevation-status', 'Определяю высоту по рельефу… Можно ввести её вручную.');
  try {
    const url = 'https://api.open-meteo.com/v1/elevation?latitude=' + p.lat + '&longitude=' + p.lon;
    const response = await fetch(url);
    if (!response.ok) throw Error('HTTP ' + response.status);
    const data = await response.json();
    const altitude = data.elevation?.[0];
    if (!Number.isFinite(altitude)) throw Error('Нет данных о высоте');
    if (id !== elevationRequest) return;
    el('alt').value = Math.round(altitude);
    rememberPoint(p.lat, p.lon, Math.round(altitude));
    syncAltitudeSlider();
    setMessage('elevation-status', 'Высота по модели рельефа Copernicus. Можно исправить вручную.');
  } catch {
    if (id !== elevationRequest) return;
    setMessage('elevation-status', 'Высоту определить не удалось. Введи её вручную или повтори запрос.');
  }
}
el('alt').addEventListener('input', () => {
  elevationRequest++;
  syncAltitudeSlider();
  const p = point();
  if (validCoordinates() && el('alt').validity.valid && el('alt').value !== '') rememberPoint(p.lat, p.lon, p.alt);
  setMessage('elevation-status', 'Высота задана вручную.');
});
el('alt-slider').addEventListener('input', () => {
  elevationRequest++;
  el('alt').value = el('alt-slider').value;
  const p = point();
  if (validCoordinates()) rememberPoint(p.lat, p.lon, p.alt);
  setMessage('elevation-status', 'Высота задана ползунком.');
});
syncAltitudeSlider();
el('refresh-elevation').onclick = findElevation;
if (window.maplibregl && window.initPowderMap) {
  const p = point();
  const instance = initPowderMap(p, (lat, lon) => setPoint(lat, lon));
  map = instance.map;
  marker = instance.marker;
} else {
  setMessage('map', 'Карта не загрузилась. Координаты можно ввести вручную.');
}
if (restoreElevation) findElevation();
for (const id of ['lat', 'lon']) {
  el(id).addEventListener('change', () => {
    if (!validCoordinates()) return;
    const p = point();
    if (marker) marker.setLatLng([p.lat, p.lon]);
    if (map) map.panTo([p.lat, p.lon]);
    findElevation();
  });
}
const searchCache = new Map();
let searchRequest = 0;
function transliteratePlace(text) {
  const letters = {
    а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ё:'e', ж:'zh', з:'z',
    и:'i', й:'y', к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r',
    с:'s', т:'t', у:'u', ф:'f', х:'kh', ц:'ts', ч:'ch', ш:'sh',
    щ:'shch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya'
  };
  return text.toLowerCase().replace(/[а-яё]/g, c => letters[c] ?? c);
}
async function lookupPlaces(query) {
  const params = new URLSearchParams({q:query, limit:'8', lang:appLanguage});
  const response = await fetch('https://photon.komoot.io/api/?' + params);
  if (!response.ok) throw Error('HTTP ' + response.status);
  const data = await response.json();
  return (data.features || []).filter(f => {
    const c = f.geometry?.coordinates;
    return f.geometry?.type === 'Point' && Array.isArray(c) &&
      Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[1]) <= 85;
  });
}
function showPlace(feature) {
  const [lon, lat] = feature.geometry.coordinates;
  const type = feature.properties.osm_value;
  const zoom = ['country', 'state', 'region'].includes(type) ? 6
    : ['city', 'town', 'village', 'county'].includes(type) ? 11 : 13;
  setPoint(lat, lon);
  if (map) map.setView([lat, lon], zoom);
  el('search-results').hidden = true;
  setMessage('search-status', 'Местность открыта. Выбери точку на карте при необходимости.');
}
el('place-query').addEventListener('input', () => {
  searchRequest++;
  el('search-results').hidden = true;
  setMessage('search-status', '');
});
el('search-form').onsubmit = async e => {
  e.preventDefault();
  const query = el('place-query').value.trim();
  if (!query) return;
  const id = ++searchRequest;
  const list = el('search-results');
  list.replaceChildren();
  list.hidden = true;
  setMessage('search-status', 'Ищу местность…');
  try {
    const key = query.toLocaleLowerCase();
    let features = searchCache.get(key);
    if (!features) {
      features = await lookupPlaces(query);
      if (/[а-яё]/i.test(query)) {
        try {
          const latin = await lookupPlaces(transliteratePlace(query));
          const exact = features.filter(f => f.properties?.name?.toLowerCase() === key);
          const seen = new Set();
          features = [...exact, ...latin, ...features].filter(f => {
            const p = f.properties || {};
            const id = p.osm_id ? p.osm_type + ':' + p.osm_id : f.geometry.coordinates.join(',');
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          }).slice(0, 8);
        } catch { /* Keep results from the original query. */ }
      }
      if (searchCache.size >= 50) searchCache.delete(searchCache.keys().next().value);
      searchCache.set(key, features);
    }
    if (id !== searchRequest) return;
    if (!features.length) {
      setMessage('search-status', 'Ничего не найдено. Попробуй другое название или добавь страну.');
      return;
    }
    if (features.length === 1) { showPlace(features[0]); return; }
    setMessage('search-status', 'Найдено несколько мест. Выбери нужное.');
    for (const feature of features) {
      const p = feature.properties;
      const label = [...new Set([p.name, p.city, p.county, p.state, p.country].filter(Boolean))].join(', ');
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label || feature.geometry.coordinates.join(', ');
      button.onclick = () => showPlace(feature);
      item.append(button);
      list.append(item);
    }
    list.hidden = false;
  } catch {
    if (id === searchRequest) setMessage('search-status', 'Поиск недоступен. Попробуй ещё раз позже.');
  }
};
function renderSpots(selected = '') {
  const select = el('saved');
  select.replaceChildren(new Option(t('Выбери из списка'), ''));
  spots.forEach((s, i) => select.add(new Option(s.name || t('Спот') + ' ' + (i + 1), i)));
  select.value = String(selected);
  el('remove').disabled = select.value === '';
}
function persistSpots() {
  try {
    localStorage.setItem('powder-test-spots', JSON.stringify(spots));
    return true;
  } catch {
    setMessage('notice', 'Браузер не разрешил сохранить споты.');
    return false;
  }
}
renderSpots();
el('save-form').onsubmit = e => {
  e.preventDefault();
  if (!el('point-form').reportValidity()) return;
  const name = el('spot-name').value.trim();
  if (!name) return;
  spots.push({name, ...point()});
  const saved = persistSpots();
  renderSpots(spots.length - 1);
  if (saved) {
    setMessage('notice', 'Спот сохранён.');
    el('spot-name').value = '';
  }
};
el('saved').onchange = () => {
  const index = el('saved').value;
  el('remove').disabled = index === '';
  setMessage('remove', 'Удалить из списка');
  if (index === '') return;
  const s = spots[Number(index)];
  setPoint(s.lat, s.lon, s.alt);
  if (map) map.setView([s.lat, s.lon], Math.max(map.getZoom(), 9));
  setMessage('notice', 'Спот выбран. Можно показать прогноз.');
};
let pendingRemoval = false;
el('saved').addEventListener('change', () => { pendingRemoval = false; });
el('remove').onclick = () => {
  const index = el('saved').value;
  if (index === '') return;
  if (!pendingRemoval) {
    pendingRemoval = true;
    setMessage('remove', 'Подтвердить удаление');
    return;
  }
  spots.splice(Number(index), 1);
  const saved = persistSpots();
  pendingRemoval = false;
  setMessage('remove', 'Удалить из списка');
  renderSpots();
  if (saved) setMessage('notice', 'Спот удалён.');
};

function readForecast(series) {
  let precipitationCoveredUntil = -Infinity;
  return series.map(item => {
    const time = Date.parse(item.time);
    const d = item.data;
    const instant = d.instant?.details || {};
    let precipitation = null;
    for (const duration of [1, 6, 12]) {
      const amount = d['next_' + duration + '_hours']?.details?.precipitation_amount;
      if (Number.isFinite(amount) && time >= precipitationCoveredUntil) {
        precipitation = {
          amount, end: time + duration * 3600000,
          symbol: d['next_' + duration + '_hours']?.summary?.symbol_code
        };
        precipitationCoveredUntil = precipitation.end;
        break;
      }
    }
    const symbol = d.next_1_hours?.summary?.symbol_code ||
      d.next_6_hours?.summary?.symbol_code || d.next_12_hours?.summary?.symbol_code;
    return {
      time, temp: instant.air_temperature, feels: instant.apparent_air_temperature,
      wind: instant.wind_speed, gust: instant.wind_speed_of_gust, direction: instant.wind_from_direction,
      clouds: instant.cloud_area_fraction, symbol, precipitation
    };
  }).filter(x => Number.isFinite(x.time));
}
const fmt = n => Number(n.toFixed(1)).toLocaleString(appLanguage === 'ka' ? 'ru-RU' : languageLocales[appLanguage]);
const padTime = n => String(n).padStart(2, '0');
const dateLabel = time => {
  const d = new Date(time);
  return padTime(d.getDate()) + '.' + padTime(d.getMonth()+1) + ', ' +
    padTime(d.getHours()) + ':' + padTime(d.getMinutes());
};
function forecastTimeLabel(time) {
  const d = new Date(time);
  if (appLanguage === 'ka') {
    const days = ['კვი','ორშ','სამ','ოთხ','ხუთ','პარ','შაბ'];
    const months = ['იან','თებ','მარ','აპრ','მაი','ივნ','ივლ','აგვ','სექ','ოქტ','ნოე','დეკ'];
    return days[d.getDay()] + ', ' + d.getDate() + ' ' + months[d.getMonth()] + ', ' +
      padTime(d.getHours()) + ':' + padTime(d.getMinutes());
  }
  return d.toLocaleString(languageLocales[appLanguage], {
    weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'
  });
}
let chartState = null;
const plot = {left:42, right:12, top:12};
const windNames = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
function windDirection(degrees) {
  const names = appLanguage === 'en' ? ['N','NE','E','SE','S','SW','W','NW'] :
    appLanguage === 'ka' ? ['ჩრდ','ჩრდ-აღმ','აღმ','სამხრ-აღმ','სამხრ','სამხრ-დას','დას','ჩრდ-დას'] : windNames;
  return Number.isFinite(degrees) ? names[Math.round(degrees / 45) % 8] : '—';
}
function skyLabel(clouds) {
  if (!Number.isFinite(clouds)) return '—';
  clouds = Math.round(clouds);
  const label = clouds < 10 ? 'Ясно' : clouds < 35 ? 'Малооблачно' :
    clouds < 75 ? 'Переменная облачность' : clouds < 95 ? 'Облачно' : 'Пасмурно';
  return t(label) + ' · ' + Math.round(clouds) + '%';
}
function weatherName(symbol) {
  if (!symbol) return t('Нет данных');
  const code = symbol.replace(/_(day|night|polartwilight)$/, '');
  if (appLanguage !== 'ru') {
    const names = {
      clearsky:['Clear sky','მოწმენდილი ცა'], fair:['Fair','მცირედ მოღრუბლული'],
      partlycloudy:['Partly cloudy','ცვალებადი მოღრუბლულობა'], cloudy:['Overcast','მოღრუბლული'],
      fog:['Fog','ნისლი'], rain:['rain','წვიმა'], rainshowers:['rain showers','წვიმის ხანმოკლე წვიმები'],
      snow:['snow','თოვლი'], snowshowers:['snow showers','თოვლის ხანმოკლე მოსვლა'],
      sleet:['sleet','ჭყაპი'], sleetshowers:['sleet showers','ჭყაპის ხანმოკლე მოსვლა']
    };
    const base = code.replace(/^(heavy|light)/, '').replace(/andthunder$/, '');
    const index = appLanguage === 'en' ? 0 : 1;
    const prefix = code.startsWith('heavy') ? ['Heavy ','ძლიერი '] : code.startsWith('light') ? ['Light ','სუსტი '] : ['',''];
    const thunder = code.includes('thunder') ? [' with thunder',' ჭექა-ქუხილით'] : ['',''];
    const result = prefix[index] + (names[base]?.[index] || t('Осадки')) + thunder[index];
    return result[0].toUpperCase() + result.slice(1);
  }
  if (code === 'clearsky') return 'Ясно';
  if (code === 'fair') return 'Малооблачно';
  if (code === 'partlycloudy') return 'Переменная облачность';
  if (code === 'cloudy') return 'Пасмурно';
  if (code === 'fog') return 'Туман';
  const intensity = code.startsWith('heavy') ? 'Сильные ' : code.startsWith('light') ? 'Слабые ' : '';
  const kind = code.includes('snow') ? (code.includes('showers') ? 'снежные заряды' : 'снег') :
    code.includes('sleet') ? 'мокрый снег' : code.includes('rain') ?
      (code.includes('showers') ? 'ливни' : 'дождь') : 'Осадки';
  const name = kind === 'снег' || kind === 'дождь' || kind === 'мокрый снег'
    ? (intensity === 'Сильные ' ? 'Сильный ' : intensity === 'Слабые ' ? 'Слабый ' : '') + kind
    : intensity + kind;
  return name[0].toUpperCase() + name.slice(1) + (code.includes('thunder') ? ' с грозой' : '');
}
function weatherIconPath(symbol) {
  return typeof symbol === 'string' && Object.hasOwn(WEATHER_ICONS, symbol)
    ? WEATHER_ICONS[symbol] : '';
}
function precipitationKind(symbol) {
  if (!symbol) return 'unknown';
  if (symbol.includes('sleet')) return 'sleet';
  if (symbol.includes('snow')) return 'snow';
  if (symbol.includes('rain')) return 'rain';
  return 'unknown';
}
const precipitationColors = {
  rain: ['#9dcbe3','#529dc6','#2478aa','#15507c'],
  snow: ['#c5b3df','#a185cb','#7955ad','#54317d'],
  sleet: ['#9ed4cf','#59afa7','#268780','#17635d'],
  unknown: ['#c5d1d9','#9eb0bd','#718b9c','#4d6576']
};
function intensityLevel(rate) {
  return rate < 0.5 ? 0 : rate < 2 ? 1 : rate < 5 ? 2 : 3;
}
function precipitationLegend() {
  const kinds = [['rain','Дождь'],['snow','Снег'],['sleet','Мокрый снег'],['unknown','Тип не указан']];
  return '<div class="precip-legend">' +
    kinds.map(([kind, label]) => '<span><i style="background:' + precipitationColors[kind][2] + '"></i>' + t(label) + '</span>').join('') +
    '<span class="intensity-key">' + t('Интенсивность, мм/ч') + ' ' +
    (appLanguage === 'en' ? ['&lt;0.5','0.5–2','2–5','≥5'] : ['&lt;0,5','0,5–2','2–5','≥5']).map((label,i) => '<b><i style="background:' + precipitationColors.rain[i] + '"></i>' + label + '</b>').join('') +
    '</span></div>';
}
function precipitationScale(max) {
  const target = Math.max(1, max);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  return ([1, 2, 5, 10].find(n => n*magnitude >= target) || 10) * magnitude;
}
function forecastBands(rain, start, end) {
  const bands = [];
  for (const p of rain) {
    const duration = Math.round((p.end-p.time)/3600000);
    const from = Math.max(start, p.time), to = Math.min(end, p.end);
    if (to <= from || ![1, 6, 12].includes(duration)) continue;
    const previous = bands[bands.length-1];
    if (previous && previous.hours === duration && previous.end === from) previous.end = to;
    else bands.push({start:from, end:to, hours:duration});
  }
  return bands;
}
function resolutionStrip(bands, start, end, width) {
  const w = width-plot.left-plot.right;
  const items = bands.map(b => {
    const x = plot.left + (b.start-start)/(end-start)*w;
    const size = (b.end-b.start)/(end-start)*w;
    const label = t('Шаг · {hours} ч', {hours:b.hours});
    return '<span class="resolution-part ' + (b.hours > 1 ? 'coarse' : '') +
      '" style="left:' + x/width*100 + '%;width:' + size/width*100 + '%" title="' + label + '">' +
      (size >= 60 ? label : '') + '</span>';
  }).join('');
  return '<div class="resolution-strip" aria-label="' + t('Шаг прогноза') + '">' + items + '</div>';
}
function weatherMarkers(rows, start, end, width) {
  const plotWidth = width - plot.left - plot.right;
  const minSpacing = 20;
  let lastX = -Infinity;
  const items = rows.map((row, index) => {
    const src = weatherIconPath(row.symbol);
    if (!src || row.time >= end) return '';
    const x = plot.left + (row.time-start)/(end-start)*plotWidth;
    if (x-lastX < minSpacing) return '';
    lastX = x;
    const label = weatherName(row.symbol) + ' · ' + dateLabel(row.time);
    return '<g class="weather-marker" data-weather-index="' + index + '">' +
      '<title>' + label + '</title><image href="' + src + '" x="' + (x-9) +
      '" y="1" width="18" height="18"/></g>';
  }).join('');
  return items;
}
function timeTicks(start, end, width) {
  const maxTicks = Math.max(2, Math.floor((width - plot.left - plot.right) / 46));
  const step = [1, 2, 3, 6, 12, 24, 48, 72].find(n => (end-start)/(n*3600000) <= maxTicks) || 72;
  const cursor = new Date(start);
  cursor.setMinutes(0, 0, 0);
  if (+cursor < start) cursor.setHours(cursor.getHours()+1);
  while (cursor.getHours() % Math.min(step, 24) !== 0 ||
    (step > 24 && Math.floor(Date.UTC(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()) / 86400000) % (step/24) !== 0)) {
    cursor.setHours(cursor.getHours()+1);
  }
  const ticks = [];
  while (+cursor <= end) {
    ticks.push(+cursor);
    cursor.setHours(cursor.getHours()+step);
  }
  return ticks;
}
function calendarDays(start, end) {
  const midnight = new Date(start);
  midnight.setHours(0, 0, 0, 0);
  const days = [];
  while (+midnight < end) {
    const next = new Date(midnight);
    next.setDate(next.getDate()+1);
    days.push({start:Math.max(start, +midnight), end:Math.min(end, +next), midnight:+midnight});
    midnight.setTime(+next);
  }
  return days;
}
function timeLabels(ticks, x, left, right, y) {
  const labels = ticks.map(time => {
    const d = new Date(time), position = x(time);
    const anchor = position < left+22 ? 'start' : position > right-22 ? 'end' : 'middle';
    const text = padTime(d.getHours()) + ':' + padTime(d.getMinutes());
    const size = 36;
    const from = anchor === 'start' ? position : anchor === 'end' ? position-size : position-size/2;
    return {position, anchor, text, from, to:from+size};
  });
  let lastEnd = -Infinity;
  return labels.map((label, index) => {
    const next = labels[index+1];
    if ((index === 0 && next && label.to+8 > next.from) || label.from < lastEnd+8) return '';
    lastEnd = label.to;
    return '<text x="' + label.position + '" y="' + y + '" text-anchor="' + label.anchor + '">' + label.text + '</text>';
  }).join('');
}
function chart(title, series, start, end, ticks, width, options = {}) {
  const compact = width <= 520;
  const height = compact ? (options.wind ? 120 : 106) : (options.wind ? 170 : 152), left = plot.left, right = plot.right;
  const top = options.wind ? 25 : options.weather ? 24 : plot.top;
  const bottom = options.timeAxis ? 42 : 12, w = width-left-right, h = height-top-bottom;
  const values = series.flatMap(s => s.points.map(p => p.value)).filter(Number.isFinite);
  if (!values.length) return '<div class="chart"><h3>' + title + '</h3><p class="hint">Нет данных</p></div>';
  if (options.zero || options.bars) values.push(0);
  let lo = Math.min(...values), hi = Math.max(...values);
  if (options.precip) hi = precipitationScale(hi);
  if (hi === lo) { hi += 1; if (!options.bars) lo -= 1; }
  const x = t => left + (t-start)/(end-start)*w;
  const y = v => top + (hi-v)/(hi-lo)*h;
  let svg = '';
  for (const band of options.bands || []) {
    if (band.hours <= 1) continue;
    svg += '<rect class="chart-coarse" x="' + x(band.start) + '" y="' + top +
      '" width="' + (x(band.end)-x(band.start)) + '" height="' + h + '"/>';
    if (band.start > start) svg += '<line class="chart-boundary" x1="' + x(band.start) +
      '" x2="' + x(band.start) + '" y1="' + top + '" y2="' + (top+h) + '"/>';
  }
  const divisions = options.precip ? 5 : 3;
  for (let i=0; i<=divisions; i++) {
    const v = lo + (hi-lo)*i/divisions, yy = y(v);
    svg += '<line x1="' + left + '" x2="' + (width-right) + '" y1="' + yy + '" y2="' + yy + '" stroke="#dce7ed"/>';
    svg += '<text x="' + (left-6) + '" y="' + (yy+4) + '" text-anchor="end">' + fmt(v) + '</text>';
  }
  if (options.timeAxis) svg += timeLabels(ticks, x, left, width-right, height-23);
  const days = calendarDays(start, end);
  for (const day of days) {
    if (day.midnight > start) {
      svg += '<line x1="' + x(day.midnight) + '" x2="' + x(day.midnight) + '" y1="' + top +
        '" y2="' + (top+h) + '" stroke="#c6d7e0" stroke-width="1.2"/>';
    }
    if (!options.timeAxis) continue;
    const span = x(day.end)-x(day.start);
    if (span < 28) continue;
    const d = new Date(day.midnight), xx = (x(day.start)+x(day.end))/2;
    const label = span >= 68
      ? d.toLocaleDateString(languageLocales[appLanguage], {day:'numeric', month:'short'})
      : padTime(d.getDate()) + '.' + padTime(d.getMonth()+1);
    svg += '<text class="chart-date" x="' + xx + '" y="' + (height-5) + '" text-anchor="middle">' + label + '</text>';
  }
  if (options.zero && lo <= 0 && hi >= 0) {
    svg += '<line x1="' + left + '" x2="' + (width-right) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#668396" stroke-width="1.5" stroke-dasharray="5 4"/>';
  }
  for (const s of series) {
    if (options.bars) {
      for (const p of s.points) {
        const a = Math.max(start,p.time), b = Math.min(end,p.end);
        if (b <= a || !Number.isFinite(p.value)) continue;
        const color = options.precip ? precipitationColors[p.kind][intensityLevel(p.value)] : s.color;
        svg += '<rect x="' + x(a) + '" y="' + y(p.value) + '" width="' + Math.max(1,x(b)-x(a)-1) + '" height="' + Math.max(0,y(0)-y(p.value)) + '" fill="' + color + '" rx="2"/>';
      }
    } else {
      let path = '', connected = false;
      for (const p of s.points) {
        if (!Number.isFinite(p.value)) { connected = false; continue; }
        path += (connected ? ' L ' : ' M ') + x(p.time) + ' ' + y(p.value);
        connected = true;
      }
      svg += '<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="6 4"' : '') + '/>';
    }
  }
  if (options.weather) svg += weatherMarkers(options.weather, start, end, width);
  if (options.wind) {
    let lastX = -Infinity;
    for (const p of options.wind) {
      if (!Number.isFinite(p.value) || !Number.isFinite(p.direction)) continue;
      const xx = x(p.time);
      if (xx-lastX < 32) continue;
      lastX = xx;
      const yy = y(p.value)-12;
      const angle = (p.direction+180) % 360;
      const label = dateLabel(p.time) + ' · ' + t('Ветер') + ' · ' + windDirection(p.direction) + ' · ' + fmt(p.value) + ' ' + t('м/с');
      svg += '<g transform="translate(' + xx + ' ' + yy + ') rotate(' + angle + ')" class="wind-arrow">' +
        '<title>' + label + '</title><path d="M0 6 V-6 M-4 -2 L0 -6 L4 -2" fill="none" stroke="#176b70" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>';
    }
  }
  svg += '<line class="chart-now" x1="' + left + '" x2="' + left + '" y1="' + top + '" y2="' + (top+h) + '" visibility="hidden"/>';
  svg += '<line class="chart-cursor" x1="' + left + '" x2="' + left + '" y1="' + top + '" y2="' + (top+h) + '"/>';
  return '<div class="chart"><h3>' + title + (options.legend || '') + '</h3>' +
    (options.precip ? precipitationLegend() : '') +
    '<svg role="img" aria-label="' + title + '" viewBox="0 0 ' + width + ' ' + height + '">' + svg + '</svg></div>';
}
function updateNowMarkers() {
  if (!chartState) return;
  const {start, end, width} = chartState, now = Date.now();
  const visible = now >= start && now <= end;
  const x = plot.left + (now-start)/(end-start)*(width-plot.left-plot.right);
  document.querySelectorAll('.chart-now').forEach(line => {
    line.setAttribute('visibility', visible ? 'visible' : 'hidden');
    if (visible) { line.setAttribute('x1', x); line.setAttribute('x2', x); }
  });
  const key = document.querySelector('.now-key');
  if (key) key.hidden = !visible;
}
setInterval(updateNowMarkers, 30000);
document.addEventListener('visibilitychange', updateNowMarkers);
function selectChartTime(index) {
  if (!chartState) return;
  const {rows, start, end, width, rain} = chartState;
  index = Math.max(0, Math.min(rows.length-1, index));
  const row = rows[index], slider = el('chart-time');
  slider.value = index;
  const label = forecastTimeLabel(row.time);
  slider.setAttribute('aria-valuetext', label);
  el('readout-time').textContent = label;
  const icon = el('readout-icon'), iconPath = weatherIconPath(row.symbol);
  icon.hidden = !iconPath;
  if (iconPath) {
    icon.src = iconPath;
    icon.title = weatherName(row.symbol);
  } else icon.removeAttribute('src');
  const degrees = value => Number.isFinite(value) ? fmt(value) + ' °C' : '—';
  el('readout-temp').textContent = degrees(row.temp);
  el('readout-feels').textContent = degrees(row.feels);
  const interval = rain.find(p => row.time >= p.time && row.time < p.end);
  el('readout-rain').textContent = interval ? fmt(interval.value) + ' ' + t('мм') + ' / ' +
    Math.round((interval.end-interval.time)/3600000) + ' ' + t('ч') + ' · ' +
    fmt(interval.value / ((interval.end-interval.time)/3600000)) + ' ' + t('мм/ч') : '—';
  el('readout-wind').textContent = Number.isFinite(row.wind) ? fmt(row.wind) + ' ' + t('м/с') + ' · ' + windDirection(row.direction) +
    (Number.isFinite(row.gust) ? ' · ' + t('Порывы') + ' ' + fmt(row.gust) + ' ' + t('м/с') : '') : '—';
  el('readout-cloud').textContent = skyLabel(row.clouds);
  updateReadoutTooltips();
  const xx = plot.left + (row.time-start)/(end-start)*(width-plot.left-plot.right);
  document.querySelectorAll('.chart-cursor').forEach(line => {
    line.setAttribute('x1', xx); line.setAttribute('x2', xx);
  });
}
function updateReadoutTooltips() {
  document.querySelectorAll('.chart-readout > div').forEach(cell => {
    const value = cell.querySelector('strong, #readout-time');
    const clipped = value && value.scrollWidth > value.clientWidth;
    if (clipped) {
      cell.dataset.tooltip = value.textContent;
      cell.tabIndex = 0;
      cell.setAttribute('aria-label', cell.textContent.trim());
    } else {
      delete cell.dataset.tooltip;
      cell.removeAttribute('tabindex');
      cell.removeAttribute('aria-label');
    }
  });
}
document.addEventListener('pointerdown', event => {
  const cell = event.target.closest('.chart-readout [data-tooltip]');
  if (cell && event.pointerType === 'touch') cell.focus();
  else if (!cell && document.activeElement?.matches('.chart-readout [data-tooltip]')) document.activeElement.blur();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.activeElement?.matches('.chart-readout [data-tooltip]')) {
    document.activeElement.blur();
  }
});
function drawForecast() {
  if (!forecastData.length) return;
  const start = forecastData[0].time, end = start + hours*3600000;
  const rows = forecastData.filter(p => p.time <= end);
  const rain = rows.filter(p => p.precipitation && p.time < end).map(p => ({
    time:p.time, end:p.precipitation.end, value:p.precipitation.amount,
    kind:precipitationKind(p.precipitation.symbol)
  }));
  const total = rain.reduce((sum,p) => sum + p.value*(Math.min(end,p.end)-p.time)/(p.end-p.time), 0);
  const width = Math.max(280, Math.round(el('charts').clientWidth || 900));
  const ticks = timeTicks(start,end,width);
  const bands = forecastBands(rain, start, end);
  const points = key => rows.map(p => ({time:p.time,value:p[key]}));
  const tempLegend = '<span class="chart-legend"><i></i> ' + t('Воздух') + ' <i class="dashed"></i> ' + t('По ощущениям') + '</span>' +
    '<span class="now-key" hidden><i></i> ' + t('Сейчас') + '</span>';
  const rates = rain.map(p => ({...p, value:p.value / ((p.end-p.time)/3600000)}));
  const rainAmount = fmt(total) + ' ' + t('мм');
  const rainPeriod = hours === 168
    ? t('За {days} дней · {amount}', {days:7, amount:rainAmount})
    : t('За {hours} ч · {amount}', {hours, amount:rainAmount});
  const rainTotal = rain.length ? '<span class="precip-total">' + rainPeriod + '</span>' : '';
  const hasGusts = rows.some(p => Number.isFinite(p.gust));
  const windLegend = '<span class="chart-legend wind-legend"><i></i> ' + t('Средний ветер') +
    (hasGusts ? ' <i class="dashed"></i> ' + t('Порывы') : '') + '</span>' +
    (!hasGusts ? '<span class="chart-total">' + t('Нет данных о порывах') + '</span>' : '') +
    '<span class="chart-total">' + t('Стрелки показывают, куда дует ветер') + '</span>';
  el('charts').innerHTML =
    resolutionStrip(bands, start, end, width) +
    chart(t('Температура, °C'), [
      {color:'#c65542',points:points('temp')}, {color:'#9464a5',points:points('feels'),dash:true}
    ], start,end,ticks,width,{zero:true,legend:tempLegend,bands,weather:rows}) +
    chart(t('Интенсивность осадков, мм/ч'), [{color:'#4295c4',points:rates}], start,end,ticks,width,{bars:true,precip:true,legend:rainTotal,bands}) +
    chart(t('Ветер, м/с'), [
      {color:'#238475',points:points('wind')},
      ...(hasGusts ? [{color:'#238475',points:points('gust'),dash:true}] : [])
    ], start,end,ticks,width,{
      timeAxis:true,bands,
      wind:rows.map(p => ({time:p.time,value:p.wind,direction:p.direction})),
      legend:windLegend
    });
  chartState = {rows,start,end,width,rain};
  updateNowMarkers();
  const slider = el('chart-time');
  slider.max = rows.length-1;
  selectChartTime(0);
}
el('chart-time').addEventListener('input', e => selectChartTime(Number(e.target.value)));
el('charts').addEventListener('click', e => {
  const tick = e.target.closest('[data-weather-index]');
  if (tick) selectChartTime(Number(tick.dataset.weatherIndex));
});
el('charts').addEventListener('pointerover', e => {
  const tick = e.target.closest('[data-weather-index]');
  if (tick && e.pointerType !== 'touch') selectChartTime(Number(tick.dataset.weatherIndex));
});
el('charts').addEventListener('pointermove', e => {
  const svg = e.target.closest('svg');
  if (!svg || !chartState || e.pointerType === 'touch') return;
  const rect = svg.getBoundingClientRect();
  const {width,start,end,rows} = chartState;
  const xx = (e.clientX-rect.left)/rect.width*width;
  const ratio = Math.max(0, Math.min(1, (xx-plot.left)/(width-plot.left-plot.right)));
  const time = start + ratio*(end-start);
  let nearest = 0;
  rows.forEach((r,i) => { if (Math.abs(r.time-time) < Math.abs(rows[nearest].time-time)) nearest = i; });
  selectChartTime(nearest);
});
el('charts').addEventListener('pointerdown', e => {
  const svg = e.target.closest('svg');
  if (!svg || !chartState) return;
  const rect = svg.getBoundingClientRect();
  const {width,start,end,rows} = chartState;
  const ratio = Math.max(0,Math.min(1,((e.clientX-rect.left)/rect.width*width-plot.left)/(width-plot.left-plot.right)));
  const time = start+ratio*(end-start);
  let nearest = 0;
  rows.forEach((r,i) => { if (Math.abs(r.time-time) < Math.abs(rows[nearest].time-time)) nearest = i; });
  selectChartTime(nearest);
});
let chartWidth = 0;
new ResizeObserver(() => {
  const width = el('charts').clientWidth;
  if (width && width !== chartWidth) {
    chartWidth = width;
    if (chartState && !el('result').hidden) drawForecast();
  }
}).observe(el('charts'));
document.querySelectorAll('[data-hours]').forEach(button => {
  button.onclick = () => {
    hours = Number(button.dataset.hours);
    document.querySelectorAll('[data-hours]').forEach(b => {
      b.classList.toggle('selected', b === button);
      b.setAttribute('aria-pressed', String(b === button));
    });
    drawForecast();
  };
  button.setAttribute('aria-pressed', String(Number(button.dataset.hours) === hours));
});
const snowHelp = el('snow-help');
document.addEventListener('click', event => {
  if (snowHelp.open && !snowHelp.contains(event.target)) snowHelp.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && snowHelp.open) {
    snowHelp.open = false;
    snowHelp.querySelector('summary').focus();
  }
});
function renderSnowSummary() {
  if (!snowSummary) return;
  for (const [id, value] of Object.entries(snowSummary)) {
    el(id).textContent = Number.isFinite(value) ? fmt(value) + ' ' + t('см') : '—';
  }
  const last = lastPrecipitation;
  el('last-precip').hidden = !last;
  if (!last) return;
  let label = t('Нет данных об осадках');
  if (last.state === 'none') label = t('Нет осадков за 30 дней');
  if (last.state === 'found') {
    const temperature = Number.isFinite(last.min) && Number.isFinite(last.max)
      ? (last.min === last.max ? fmt(last.min) : fmt(last.min) + '…' + fmt(last.max)) + ' °C'
      : '— °C';
    label = (last.openStart ? '≤ ' : '') + dateLabel(last.start * 1000) + ' – ' +
      dateLabel(last.end * 1000) + ' · ' + fmt(last.amount) + ' ' + t('мм') + ' · ' + temperature;
  }
  el('last-precip-value').textContent = label;
}
function findLastPrecipitation(rows, now) {
  const recent = rows.filter(r => r.time > now - 30 * 86400 && r.time <= now);
  if (!recent.length) return {state:'unavailable'};
  let index = recent.length - 1;
  while (index >= 0 && Number.isFinite(recent[index].precip) && recent[index].precip < 0.1) index--;
  if (index < 0) return {state:'none'};
  if (!Number.isFinite(recent[index].precip)) return {state:'unavailable'};
  const end = recent[index].time, event = [recent[index]];
  while (index > 0 && Number.isFinite(recent[index-1].precip) &&
    recent[index-1].precip >= 0.1 && recent[index].time-recent[index-1].time === 3600) {
    event.push(recent[--index]);
  }
  const temperatures = event.map(r => r.temp).filter(Number.isFinite);
  const start = event.at(-1).time - 3600;
  const openStart = index === 0 || !Number.isFinite(recent[index-1].precip) ||
    recent[index].time-recent[index-1].time !== 3600;
  return {
    state:'found', start, end, openStart, amount:event.reduce((sum, r) => sum + r.precip, 0),
    min:temperatures.length === event.length ? Math.min(...temperatures) : null,
    max:temperatures.length === event.length ? Math.max(...temperatures) : null
  };
}
async function loadSnowSummary(p, id) {
  const summary = el('snow-summary');
  summary.hidden = false;
  snowSummary = null;
  lastPrecipitation = null;
  el('last-precip').hidden = true;
  el('snow-values').hidden = true;
  setMessage('snow-status', 'Загрузка снежной сводки…');
  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({
      latitude: p.lat, longitude: p.lon,
      hourly: 'snow_depth,snowfall,precipitation,temperature_2m',
      past_days: 30, forecast_days: 1, timeformat: 'unixtime'
    });
    const response = await fetch(url);
    if (!response.ok) throw Error('HTTP ' + response.status);
    const {hourly} = await response.json();
    if (id !== requestId) return;
    if (!hourly?.time?.length) throw Error('Нет данных');
    const now = Math.floor(Date.now() / 1000);
    const rows = hourly.time.map((time, i) => ({
      time, depth: hourly.snow_depth?.[i], snow: hourly.snowfall?.[i],
      precip: hourly.precipitation?.[i], temp: hourly.temperature_2m?.[i]
    })).filter(r => Number.isFinite(r.time) && r.time <= now);
    lastPrecipitation = findLastPrecipitation(rows, now);
    const latestDepth = rows.filter(r => Number.isFinite(r.depth)).at(-1);
    const snowSum = hours => {
      const period = rows.filter(r => r.time > now - hours * 3600);
      if (period.length !== hours || period.some(r => !Number.isFinite(r.snow))) return '—';
      return period.reduce((sum, r) => sum + r.snow, 0);
    };
    snowSummary = {
      'snow-depth':latestDepth ? latestDepth.depth * 100 : null,
      'snow-24':snowSum(24), 'snow-72':snowSum(72)
    };
    renderSnowSummary();
    setMessage('snow-status', '');
    el('snow-values').hidden = false;
  } catch (error) {
    if (id === requestId) setMessage('snow-status', 'Снежная сводка недоступна.');
  }
}
el('point-form').onsubmit = async e => {
  e.preventDefault();
  const p = point(), id = ++requestId;
  loadSnowSummary(p, id);
  setMessage('status', 'Загрузка прогноза…');
  el('result').hidden = true;
  try {
    const url = 'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=' + p.lat.toFixed(4) + '&lon=' + p.lon.toFixed(4) + '&altitude=' + p.alt;
    const response = await fetch(url);
    if (!response.ok) throw Error('HTTP ' + response.status);
    const data = await response.json();
    if (id !== requestId) return;
    forecastData = readForecast(data.properties.timeseries);
    if (!forecastData.length) throw Error('Нет данных');
    forecastPoint = p;
    el('forecast-title').textContent = p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) + ' · ' + p.alt + ' ' + t('м');
    setMessage('status', 'MET Norway · обновлено {date}', {date:dateLabel(Date.parse(data.properties.meta.updated_at))});
    el('result').hidden = false;
    drawForecast();
  } catch (error) {
    if (id !== requestId) return;
    setMessage('status', 'Не удалось загрузить прогноз. {error}', {error:error.message});
  }
};
document.addEventListener('powderlanguagechange', () => {
  updateAvalancheSource();
  renderSnowSummary();
  const selected = el('saved').value;
  renderSpots(selected);
  el('map-language').value = appLanguage;
  el('map-language').dispatchEvent(new Event('change'));
  if (forecastData.length && !el('result').hidden) {
    const index = Number(el('chart-time').value);
    drawForecast();
    selectChartTime(index);
    const p = forecastPoint;
    el('forecast-title').textContent = p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) + ' · ' + p.alt + ' ' + t('м');
  }
});
