const el = id => document.getElementById(id);
let map, marker, forecastData = [], forecastPoint, snowSummary, hours = 72, requestId = 0, elevationRequest = 0;
let spots = [];
try { spots = JSON.parse(localStorage.getItem('powder-test-spots') || '[]'); } catch {}
if (!Array.isArray(spots)) spots = [];

function point() {
  return {lat: Number(el('lat').value), lon: Number(el('lon').value), alt: Number(el('alt').value)};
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
      wind: instant.wind_speed, direction: instant.wind_from_direction,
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
function weatherStrip(rows, start, end, width) {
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
    return '<button type="button" class="weather-tick" data-weather-index="' + index +
      '" style="left:' + x/width*100 + '%" title="' + label + '" aria-label="' + label + '">' +
      '<img src="' + src + '" alt="" width="20" height="20"></button>';
  }).join('');
  return '<div class="weather-strip" aria-label="' + t('Погода по времени') + '">' + items + '</div>';
}
function timeTicks(start, end, width) {
  const maxTicks = Math.max(2, Math.floor((width - plot.left - plot.right) / 80));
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
function chart(title, series, start, end, ticks, width, options = {}) {
  const height = options.wind ? 170 : 152, left = plot.left, right = plot.right;
  const top = options.wind ? 30 : plot.top;
  const bottom = options.timeAxis ? 36 : 12, w = width-left-right, h = height-top-bottom;
  const values = series.flatMap(s => s.points.map(p => p.value)).filter(Number.isFinite);
  if (!values.length) return '<div class="chart"><h3>' + title + '</h3><p class="hint">Нет данных</p></div>';
  if (options.zero || options.bars) values.push(0);
  let lo = Math.min(...values), hi = Math.max(...values);
  if (options.precip) hi = precipitationScale(hi);
  if (hi === lo) { hi += 1; if (!options.bars) lo -= 1; }
  const x = t => left + (t-start)/(end-start)*w;
  const y = v => top + (hi-v)/(hi-lo)*h;
  let svg = '';
  const divisions = options.precip ? 5 : 3;
  for (let i=0; i<=divisions; i++) {
    const v = lo + (hi-lo)*i/divisions, yy = y(v);
    svg += '<line x1="' + left + '" x2="' + (width-right) + '" y1="' + yy + '" y2="' + yy + '" stroke="#dce7ed"/>';
    svg += '<text x="' + (left-6) + '" y="' + (yy+4) + '" text-anchor="end">' + fmt(v) + '</text>';
  }
  for (const t of ticks) {
    const xx = x(t), d = new Date(t);
    svg += '<line x1="' + xx + '" x2="' + xx + '" y1="' + top + '" y2="' + (top+h) + '" stroke="#e5edf1"/>';
    if (options.timeAxis) {
      const anchor = xx < left+25 ? 'start' : xx > width-right-25 ? 'end' : 'middle';
      const day = padTime(d.getDate()) + '.' + padTime(d.getMonth()+1);
      const hour = padTime(d.getHours()) + ':' + padTime(d.getMinutes());
      svg += '<text x="' + xx + '" y="' + (height-19) + '" text-anchor="' + anchor + '">' + day + '</text>';
      svg += '<text x="' + xx + '" y="' + (height-5) + '" text-anchor="' + anchor + '">' + hour + '</text>';
    }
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
  el('readout-wind').textContent = Number.isFinite(row.wind) ? fmt(row.wind) + ' ' + t('м/с') + ' · ' + windDirection(row.direction) : '—';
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
  const temps = rows.map(p => p.temp).filter(Number.isFinite);
  const winds = rows.map(p => p.wind).filter(Number.isFinite);
  const rain = rows.filter(p => p.precipitation && p.time < end).map(p => ({
    time:p.time, end:p.precipitation.end, value:p.precipitation.amount,
    kind:precipitationKind(p.precipitation.symbol)
  }));
  el('metric-temp').textContent = temps.length ? fmt(Math.min(...temps)) + '…' + fmt(Math.max(...temps)) + ' °C' : '—';
  const total = rain.reduce((sum,p) => sum + p.value*(Math.min(end,p.end)-p.time)/(p.end-p.time), 0);
  el('metric-rain-label').textContent = hours === 168 ? t('Осадки · 7 дней') : t('Осадки · {hours} ч', {hours});
  el('metric-rain').textContent = rain.length ? fmt(total) + ' ' + t('мм') : '—';
  el('metric-wind').textContent = winds.length ? fmt(Math.max(...winds)) + ' ' + t('м/с') + ' ' + t('макс.') : '—';
  const width = Math.max(280, Math.round(el('charts').clientWidth || 900));
  const ticks = timeTicks(start,end,width);
  const points = key => rows.map(p => ({time:p.time,value:p[key]}));
  const tempLegend = '<span class="chart-legend"><i></i> ' + t('Воздух') + ' <i class="dashed"></i> ' + t('По ощущениям') + '</span>' +
    '<span class="now-key" hidden><i></i> ' + t('Сейчас') + '</span>';
  const rates = rain.map(p => ({...p, value:p.value / ((p.end-p.time)/3600000)}));
  const rainAmount = fmt(total) + ' ' + t('мм');
  const rainPeriod = hours === 168
    ? t('За {days} дней · {amount}', {days:7, amount:rainAmount})
    : t('За {hours} ч · {amount}', {hours, amount:rainAmount});
  const rainTotal = rain.length ? '<span class="precip-total">' + rainPeriod + '</span>' : '';
  el('charts').innerHTML =
    weatherStrip(rows, start, end, width) +
    chart(t('Температура, °C'), [
      {color:'#c65542',points:points('temp')}, {color:'#9464a5',points:points('feels'),dash:true}
    ], start,end,ticks,width,{zero:true,legend:tempLegend}) +
    chart(t('Интенсивность осадков, мм/ч'), [{color:'#4295c4',points:rates}], start,end,ticks,width,{bars:true,precip:true,legend:rainTotal}) +
    chart(t('Ветер, м/с'), [{color:'#238475',points:points('wind')}], start,end,ticks,width,{
      timeAxis:true,
      wind:rows.map(p => ({time:p.time,value:p.wind,direction:p.direction})),
      legend:'<span class="chart-total">' + t('Стрелки показывают, куда дует ветер') + '</span>'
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
}
async function loadSnowSummary(p, id) {
  const summary = el('snow-summary');
  summary.hidden = false;
  snowSummary = null;
  el('snow-values').hidden = true;
  setMessage('snow-status', 'Загрузка снежной сводки…');
  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({
      latitude: p.lat, longitude: p.lon,
      hourly: 'snow_depth,snowfall',
      past_days: 4, forecast_days: 1, timeformat: 'unixtime'
    });
    const response = await fetch(url);
    if (!response.ok) throw Error('HTTP ' + response.status);
    const {hourly} = await response.json();
    if (id !== requestId) return;
    if (!hourly?.time?.length) throw Error('Нет данных');
    const now = Math.floor(Date.now() / 1000);
    const rows = hourly.time.map((time, i) => ({
      time, depth: hourly.snow_depth?.[i], snow: hourly.snowfall?.[i]
    })).filter(r => Number.isFinite(r.time) && r.time <= now);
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
