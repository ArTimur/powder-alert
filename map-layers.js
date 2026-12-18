// MapLibre base maps and optional terrain overlays.
const terrainColors = {
  slope: [
    ['25–30°', '#f4d34b'], ['30–35°', '#f49a36'], ['35–40°', '#df4c38'],
    ['40–45°', '#a73874'], ['45°+', '#68368e']
  ],
  aspect: [
    ['С', '#4379bd'], ['СВ', '#48a4c4'], ['В', '#57ad80'], ['ЮВ', '#a4bd55'],
    ['Ю', '#e4b83f'], ['ЮЗ', '#e98c45'], ['З', '#c75c58'], ['СЗ', '#8566b6']
  ]
};
const demTiles = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const terrainCredit = '<a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles / Mapzen</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Joerd</a>';

function registerTerrainTiles() {
  maplibregl.addProtocol('powderterrain', async (request, controller) => {
    const url = new URL(request.url);
    const mode = url.hostname;
    const [z, x, y] = url.pathname.slice(1).split('/').map(Number);
    const tile = demTiles.replace('{z}', z).replace('{x}', x).replace('{y}', y);
    const response = await fetch(tile, {signal:controller.signal});
    if (!response.ok) throw Error('Terrain tile unavailable');
    const bitmap = await createImageBitmap(await response.blob());
    const size = bitmap.width;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const image = ctx.getImageData(0, 0, size, size);
    const pixels = image.data;
    const heights = new Float32Array(size * size);
    for (let i = 0; i < heights.length; i++) {
      const j = i * 4;
      heights[i] = pixels[j] * 256 + pixels[j+1] + pixels[j+2] / 256 - 32768;
    }
    const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / 2**z)));
    const resolution = 156543.033928 * Math.cos(latitude) / 2**z * 256 / size;
    const colors = terrainColors[mode].map(([, hex]) => [
      parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)
    ]);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const l = Math.max(0, col-1), r = Math.min(size-1, col+1);
        const n = Math.max(0, row-1), s = Math.min(size-1, row+1);
        const dx = (heights[row*size+r] - heights[row*size+l]) / ((r-l)*resolution);
        const dy = (heights[n*size+col] - heights[s*size+col]) / ((s-n)*resolution);
        const i = (row*size+col)*4;
        const angle = Math.atan(Math.hypot(dx,dy)) * 180 / Math.PI;
        let index = -1;
        if (mode === 'slope') {
          if (angle >= 25) index = Math.min(4, Math.floor((angle-25)/5));
        } else if (angle >= 5) {
          const direction = (Math.atan2(-dx,-dy) * 180 / Math.PI + 360) % 360;
          index = Math.floor((direction+22.5)/45) % 8;
        }
        if (index < 0) { pixels[i+3] = 0; continue; }
        const color = colors[index];
        pixels[i] = color[0]; pixels[i+1] = color[1]; pixels[i+2] = color[2]; pixels[i+3] = 170;
      }
    }
    ctx.putImageData(image, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    return {data:await blob.arrayBuffer()};
  });
}

function initPowderMap(point, onPoint) {
  registerTerrainTiles();
  const gl = new maplibregl.Map({
    container:'map', style:'https://tiles.openfreemap.org/styles/liberty',
    center:[point.lon,point.lat], zoom:9, minZoom:1, attributionControl:true,
    locale:{
      'NavigationControl.ZoomIn':t('Приблизить'),
      'NavigationControl.ZoomOut':t('Отдалить'),
      'AttributionControl.ToggleAttribution':t('Показать источники')
    }
  });
  gl.addControl(new maplibregl.NavigationControl({showCompass:false}), 'top-right');
  document.addEventListener('powderlanguagechange', () => {
    for (const [selector, label] of [
      ['.maplibregl-ctrl-zoom-in','Приблизить'], ['.maplibregl-ctrl-zoom-out','Отдалить'],
      ['.maplibregl-ctrl-attrib-button','Показать источники']
    ]) {
      const button = gl.getContainer().querySelector(selector);
      if (button) { button.title = t(label); button.setAttribute('aria-label', t(label)); }
    }
  });
  const pin = new maplibregl.Marker().setLngLat([point.lon,point.lat]).addTo(gl);
  gl.on('click', e => {
    const p = e.lngLat.wrap();
    if (Math.abs(p.lat) <= 85) onPoint(p.lat,p.lng);
  });
  let ready = false;
  const controls = id => document.getElementById(id);
  const status = text => setMessage('layer-status', text);
  function language() {
    if (!ready) return;
    const lang = controls('map-language').value;
    for (const layer of gl.getStyle().layers) {
      if (layer.type !== 'symbol') continue;
      const field = layer.layout?.['text-field'];
      if (!field || !JSON.stringify(field).includes('name')) continue;
      const value = lang === 'local' ? ['coalesce',['get','name'],['get','name:en']]
        : ['coalesce',['get','name:'+lang],['get','name:en'],['get','name']];
      gl.setLayoutProperty(layer.id,'text-field',value);
    }
  }
  function visible(id, yes) {
    if (gl.getLayer(id)) gl.setLayoutProperty(id,'visibility',yes?'visible':'none');
  }
  function update() {
    if (!ready) return;
    const base = controls('base-map').value;
    visible('topo-base', base === 'topo');
    visible('satellite-base', base === 'satellite');
    visible('terrain-shade', controls('hillshade').checked);
    visible('winter-lines', controls('winter').checked);
    for (const route of ['hiking','cycling','mtb']) visible(route+'-lines', controls(route).checked);
    const mode = controls('slope').checked ? 'slope' : controls('aspect').checked ? 'aspect' : '';
    visible('slope-colors', mode === 'slope');
    visible('aspect-colors', mode === 'aspect');
    controls('map-language').disabled = base !== 'standard';
    const legend = controls('terrain-legend');
    legend.replaceChildren();
    legend.hidden = !mode;
    if (mode) {
      for (const [index,[label,color]] of terrainColors[mode].entries()) {
        const item = document.createElement('span');
        item.className = 'legend-item';
        const swatch = document.createElement('i');
        swatch.className = 'legend-color'; swatch.style.background = color;
        item.append(swatch,document.createTextNode(mode === 'aspect' ? windDirection(index*45) : label)); legend.append(item);
      }
    }
    status(mode ? 'Цвета приблизительны. Слой углов и экспозиции виден при приближении.' :
      base === 'topo' ? 'Подписи топокарты нанесены на изображения и не переключаются.' :
      base === 'satellite' ? 'Спутниковые снимки Esri без подписей.' : '');
  }
  gl.on('style.load', () => {
    if (ready) return;
    gl.addSource('topo', {type:'raster', tiles:['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
      tileSize:256, maxzoom:17, attribution:'<a href="https://opentopomap.org/">OpenTopoMap</a> · © OpenStreetMap contributors · SRTM'});
    gl.addSource('satellite', {type:'raster', tiles:['https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize:256, maxzoom:19, attribution:'Esri, Maxar, Earthstar Geographics, and the GIS User Community'});
    gl.addSource('dem', {type:'raster-dem', tiles:[demTiles], tileSize:256, maxzoom:15,
      encoding:'terrarium', attribution:terrainCredit});
    gl.addSource('winter-tiles', {type:'raster', tiles:['https://tiles.opensnowmap.org/pistes/{z}/{x}/{y}.png'],
      tileSize:256, maxzoom:16, attribution:'© <a href="https://www.opensnowmap.org/">OpenSnowMap</a> · © OpenStreetMap contributors'});
    for (const mode of ['slope','aspect']) {
      gl.addSource(mode, {type:'raster', tiles:['powderterrain://'+mode+'/{z}/{x}/{y}'],
        tileSize:256, minzoom:9, maxzoom:15, attribution:terrainCredit});
    }
    const hidden = {visibility:'none'};
    gl.addLayer({id:'topo-base', type:'raster', source:'topo', layout:hidden});
    gl.addLayer({id:'satellite-base', type:'raster', source:'satellite', layout:hidden});
    gl.addLayer({id:'terrain-shade', type:'hillshade', source:'dem', layout:hidden,
      paint:{'hillshade-exaggeration':.35}});
    gl.addLayer({id:'slope-colors', type:'raster', source:'slope', layout:hidden,
      paint:{'raster-fade-duration':0}});
    gl.addLayer({id:'aspect-colors', type:'raster', source:'aspect', layout:hidden,
      paint:{'raster-fade-duration':0}});
    gl.addLayer({id:'winter-lines', type:'raster', source:'winter-tiles', layout:hidden,
      paint:{'raster-fade-duration':0}});
    for (const route of ['hiking','cycling','mtb']) {
      gl.addSource(route+'-tiles', {type:'raster',
        tiles:['https://tile.waymarkedtrails.org/'+route+'/{z}/{x}/{y}.png'],
        tileSize:256, maxzoom:18,
        attribution:'<a href="https://waymarkedtrails.org/">Waymarked Trails</a> · © OpenStreetMap contributors · CC BY-SA'});
      gl.addLayer({id:route+'-lines', type:'raster', source:route+'-tiles', layout:hidden,
        paint:{'raster-fade-duration':0}});
    }
    gl.addSource('gpx', {type:'geojson', data:{type:'FeatureCollection',features:[]}});
    gl.addLayer({id:'gpx-line', type:'line', source:'gpx', paint:{'line-color':'#ee42a5','line-width':4}});
    ready = true;
    language(); update();
  });
  controls('map-language').onchange = language;
  for (const id of ['base-map','hillshade','winter','hiking','cycling','mtb']) controls(id).onchange = update;
  controls('slope').onchange = () => {
    if (controls('slope').checked) controls('aspect').checked = false;
    update();
  };
  controls('aspect').onchange = () => {
    if (controls('aspect').checked) controls('slope').checked = false;
    update();
  };
  gl.on('zoomend', () => {
    if (ready && gl.getZoom() < 9 && (controls('slope').checked || controls('aspect').checked))
      status('Приблизь карту до масштаба 9 или ближе для отображения склонов.');
  });
  controls('gpx-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const doc = new DOMParser().parseFromString(await file.text(),'application/xml');
      if (doc.querySelector('parsererror')) throw Error();
      const lines = [...doc.querySelectorAll('trkseg, rte')].map(segment =>
        [...segment.querySelectorAll('trkpt, rtept')].map(p => [
          Number(p.getAttribute('lon')),Number(p.getAttribute('lat'))
        ]).filter(([x,y]) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(y)<=85)
      ).filter(line => line.length > 1);
      if (!lines.length || !ready) throw Error();
      gl.getSource('gpx').setData({type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:lines}});
      const bounds = new maplibregl.LngLatBounds();
      lines.flat().forEach(p => bounds.extend(p));
      gl.fitBounds(bounds,{padding:40,maxZoom:15});
      controls('clear-gpx').disabled = false;
      status('GPX-трек открыт в этом браузере.');
    } catch { status('Не удалось прочитать GPX с линиями треков или маршрутов.'); }
  };
  controls('clear-gpx').onclick = () => {
    if (ready) gl.getSource('gpx').setData({type:'FeatureCollection',features:[]});
    controls('gpx-file').value = ''; controls('clear-gpx').disabled = true; status('');
  };
  return {
    map:{
      setView:([lat,lon],zoom) => gl.jumpTo({center:[lon,lat],zoom}),
      panTo:([lat,lon]) => gl.panTo([lon,lat]),
      getZoom:() => gl.getZoom()
    },
    marker:{setLatLng:([lat,lon]) => pin.setLngLat([lon,lat])}
  };
}
window.initPowderMap = initPowderMap;
