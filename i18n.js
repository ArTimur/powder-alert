// Russian source strings keep existing saved messages and UI text compatible.
const translations = {
  'Роза Хутор · лавинная служба':['Rosa Khutor · avalanche service','როზა ხუტორი · ზვავის სამსახური'],
  'Красная Поляна · лавинная служба':['Krasnaya Polyana · avalanche service','კრასნაია პოლიანა · ზვავის სამსახური'],
  'Сообщения в Telegram':['Updates on Telegram','შეტყობინებები Telegram-ში'],
  'Оперативные сообщения в Telegram':['Operational updates on Telegram','ოპერატიული შეტყობინებები Telegram-ში'],
  'Для выбранной точки источник не подобран. Ниже доступны региональные ссылки.':['No source matched this point. Regional links are listed below.','არჩეული წერტილისთვის წყარო არ მოიძებნა. რეგიონული ბმულები ქვემოთაა.'],
  'Лавинные бюллетени':['Avalanche bulletins','ზვავის ბიულეტენები'],
  'Возможный источник для района':['Possible source for this area','რაიონის შესაძლო წყარო'],
  'Проверь границы района и срок действия бюллетеня. Отсутствие бюллетеня не означает отсутствие опасности.':['Check the area boundaries and bulletin validity. No bulletin does not mean no danger.','შეამოწმეთ რაიონის საზღვრები და ბიულეტენის მოქმედების ვადა. ბიულეტენის არქონა საფრთხის არარსებობას არ ნიშნავს.'],
  'Япония · JAN':['Japan · JAN','იაპონია · JAN'],
  'Хакуба и выбор других районов':['Hakuba and other selectable areas','ჰაკუბა და სხვა ასარჩევი რაიონები'],
  'Грузия · Avalanche Georgia':['Georgia · Avalanche Georgia','საქართველო · Avalanche Georgia'],
  'Гудаури':['Gudauri','გუდაური'],
  'Россия · Кировск':['Russia · Kirovsk','რუსეთი · კიროვსკი'],
  'Бюллетень вблизи Кировска, PDF':['Bulletin near Kirovsk, PDF','ბიულეტენი კიროვსკის მიმდებარედ, PDF'],
  'Россия · МЧС':['Russia · EMERCOM','რუსეთი · საგანგებო სიტუაციების სამინისტრო'],
  'Региональные предупреждения':['Regional warnings','რეგიონული გაფრთხილებები'],
  'Страна Басков · французские Пиренеи':['Basque Country · French Pyrenees','ბასკეთი · საფრანგეთის პირენეები'],
  'Бюллетень Météo-France на стороннем сайте':['Météo-France bulletin via a third-party site','Météo-France-ის ბიულეტენი მესამე მხარის საიტზე'],
  'Испания · AEMET':['Spain · AEMET','ესპანეთი · AEMET'],
  'Наваррские Пиренеи, не вся Страна Басков':['Navarre Pyrenees, not all of the Basque Country','ნავარის პირენეები, არა მთელი ბასკეთი'],
  'Андорра · Meteo Andorra':['Andorra · Meteo Andorra','ანდორა · Meteo Andorra'],
  'Северная, центральная и южная зоны':['Northern, central and southern zones','ჩრდილოეთი, ცენტრალური და სამხრეთი ზონები'],
  'Язык':['Language','ენა'],
  'Язык интерфейса':['Interface language','ინტერფეისის ენა'],
  'Прогноз для гор':['Mountain forecast','მთის ამინდის პროგნოზი'],
  'Планирование поездки':['Trip planning','მოგზაურობის დაგეგმვა'],
  'Прогноз для спота':['Spot forecast','ადგილის პროგნოზი'],
  'Выбери точку на карте, укажи высоту и посмотри погоду.':['Choose a point on the map, set its elevation and view the weather.','აირჩიეთ წერტილი რუკაზე, მიუთითეთ სიმაღლე და ნახეთ ამინდი.'],
  'Карта':['Map','რუკა'],
  'Поиск местности':['Search places','ადგილის ძიება'],
  'Например, Мамай или Гудаури':['e.g. Mamay or Gudauri','მაგ. მამაი ან გუდაური'],
  'Найти':['Search','ძიება'],
  'Результаты поиска':['Search results','ძიების შედეგები'],
  'Слои и оформление карты':['Map layers and appearance','რუკის ფენები და გაფორმება'],
  'Основная карта':['Base map','ძირითადი რუკა'],
  'Обычная':['Standard','სტანდარტული'],
  'Топографическая':['Topographic','ტოპოგრაფიული'],
  'Спутник':['Satellite','სატელიტი'],
  'Подписи в обычной карте':['Standard map labels','სტანდარტული რუკის წარწერები'],
  'Местный язык':['Local language','ადგილობრივი ენა'],
  'Затенение рельефа':['Terrain shading','რელიეფის დაჩრდილვა'],
  'Лыжные трассы и подъёмники':['Ski runs and lifts','სათხილამურო ტრასები და საბაგიროები'],
  'Пешие маршруты':['Hiking routes','საფეხმავლო მარშრუტები'],
  'Веломаршруты':['Cycling routes','ველომარშრუტები'],
  'MTB-маршруты':['MTB routes','MTB მარშრუტები'],
  'Крутизна склонов':['Slope steepness','ფერდობის დახრილობა'],
  'Экспозиция склонов':['Slope aspect','ფერდობის ორიენტაცია'],
  'Свой GPX-трек':['Your GPX track','თქვენი GPX ტრეკი'],
  'Убрать трек':['Remove track','ტრეკის წაშლა'],
  'Рельеф и углы приблизительны. Слои не определяют лавинную безопасность.':['Terrain and angles are approximate. Layers do not determine avalanche safety.','რელიეფი და კუთხეები მიახლოებითია. ფენები ზვავის უსაფრთხოებას არ განსაზღვრავს.'],
  'Карта выбора спота':['Spot selection map','ადგილის არჩევის რუკა'],
  'Нажми на карту, чтобы переместить маркер.':['Click the map to move the marker.','მარკერის გადასაადგილებლად დააწკაპუნეთ რუკაზე.'],
  'Параметры спота':['Spot settings','ადგილის პარამეტრები'],
  'Широта':['Latitude','განედი'],
  'Долгота':['Longitude','გრძედი'],
  'Высота, м':['Elevation, m','სიმაღლე, მ'],
  'Регулировка высоты':['Adjust elevation','სიმაღლის რეგულირება'],
  'Регулировка высоты в метрах':['Adjust elevation in metres','სიმაღლის რეგულირება მეტრებში'],
  '−500 м':['−500 m','−500 მ'], '9000 м':['9000 m','9000 მ'],
  'При выборе точки высота подставится автоматически. Её можно изменить.':['Elevation is filled in automatically when you select a point. You can edit it.','წერტილის არჩევისას სიმაღლე ავტომატურად შეივსება. შეგიძლიათ შეცვალოთ.'],
  'Определить высоту заново':['Look up elevation again','სიმაღლის ხელახლა დადგენა'],
  'Показать прогноз':['Show forecast','პროგნოზის ჩვენება'],
  'Сохранённые споты':['Saved spots','შენახული ადგილები'],
  'Название':['Name','სახელი'],
  'Например, Мамай':['e.g. Mamay','მაგ. მამაი'],
  'Сохранить текущий спот':['Save this spot','ამ ადგილის შენახვა'],
  'Выбрать спот':['Select spot','ადგილის არჩევა'],
  'Выбрать из сохранённых спотов':['Select a saved spot','შენახული ადგილიდან არჩევა'],
  'За {hours} ч · {amount}':['Total · {amount} / {hours} h','ჯამი · {amount} / {hours} სთ'],
  'За {days} дней · {amount}':['Total · {amount} / {days} days','ჯამი · {amount} / {days} დღე'],
  'MET Norway · обновлено {date}':['MET Norway · updated {date}','MET Norway · განახლდა {date}'],
  'Осадки · {hours} ч':['Precipitation · {hours} h','ნალექი · {hours} სთ'],
  'Осадки · 7 дней':['Precipitation · 7 days','ნალექი · 7 დღე'],
  'Выбери из списка':['Select from list','აირჩიეთ სიიდან'],
  'Удалить из списка':['Remove from list','სიიდან წაშლა'],
  'Подтвердить удаление':['Confirm removal','წაშლის დადასტურება'],
  'Споты хранятся в этом браузере.':['Spots are stored in this browser.','ადგილები ამ ბრაუზერში ინახება.'],
  'Период прогноза':['Forecast period','პროგნოზის პერიოდი'],
  '24 ч':['24 h','24 სთ'], '72 ч':['72 h','72 სთ'], '7 дней':['7 days','7 დღე'],
  'Прогноз':['Forecast','პროგნოზი'],
  'Нажми «Показать прогноз», чтобы загрузить данные.':['Select “Show forecast” to load the data.','მონაცემების ჩასატვირთად აირჩიეთ „პროგნოზის ჩვენება“.'],
  'Снег на споте':['Snow at the spot','თოვლი ადგილზე'],
  'Последние осадки':['Last precipitation','ბოლო ნალექი'],
  'Нет осадков за 30 дней':['No precipitation in 30 days','ნალექი 30 დღის განმავლობაში არ ყოფილა'],
  'Нет данных об осадках':['Precipitation data unavailable','ნალექის მონაცემები მიუწვდომელია'],
  'Свежий снег за последние 24 ч':['Fresh snow over the last 24 h','ახალი თოვლი ბოლო 24 სთ-ში'],
  'Свежий снег за последние 72 ч':['Fresh snow over the last 72 h','ახალი თოვლი ბოლო 72 სთ-ში'],
  'Последние осадки — последний непрерывный период с осадками от 0,1 мм за час в пределах 30 дней. Показаны начало и конец, сумма и диапазон температуры воздуха на высоте 2 м.':['Last precipitation is the latest continuous period with at least 0.1 mm per hour within 30 days. The start, end, total and range of air temperatures at 2 m are shown.','ბოლო ნალექი არის ბოლო უწყვეტი პერიოდი, როცა საათში სულ მცირე 0,1 მმ ნალექი იყო 30 დღის განმავლობაში. ნაჩვენებია დასაწყისი, დასასრული, ჯამი და ჰაერის ტემპერატურის დიაპაზონი 2 მ სიმაღლეზე.'],
  'Как рассчитывается снег':['How snow is calculated','როგორ ითვლება თოვლი'],
  'Как читать сводку':['How to read this summary','როგორ წავიკითხოთ შეჯამება'],
  'Снежный покров':['Snow depth','თოვლის საფარი'],
  '— расчётная толщина снега на земле. Open-Meteo отдаёт её в метрах, мы переводим в сантиметры.':['— estimated snow depth on the ground. Open-Meteo provides metres, converted here to centimetres.','— თოვლის სავარაუდო სისქე მიწაზე. Open-Meteo მონაცემებს მეტრებში გვაწვდის, აქ სანტიმეტრებშია გადაყვანილი.'],
  'Свежий снег':['Fresh snow'],
  '— сумма почасового снегопада за последние 24 или 72 часа. Он может осесть или растаять, поэтому сумма не равна приросту покрова.':['— total hourly snowfall over the last 24 or 72 hours. Snow may settle or melt, so this differs from the increase in depth.','— ბოლო 24 ან 72 საათში მოსული თოვლის ჯამი. თოვლი შეიძლება დადნეს ან დაჯდეს, ამიტომ ჯამი საფარის მატებას არ უდრის.'],
  'Это оценка модели для ячейки карты. Введённая вручную высота спота на неё не влияет.':['This is a model estimate for a grid cell. The manually entered spot elevation does not affect it.','ეს მოდელის შეფასებაა ბადის უჯრედისთვის. ხელით შეყვანილი სიმაღლე მასზე გავლენას არ ახდენს.'],
  'Open-Meteo · модель':['Open-Meteo · model','Open-Meteo · მოდელი'],
  'Свежий снег · 24 ч':['Fresh snow · 24 h','ახალი თოვლი · 24 სთ'],
  'Свежий снег · 72 ч':['Fresh snow · 72 h','ახალი თოვლი · 72 სთ'],
  'Температура':['Temperature','ტემპერატურა'],
  'По ощущениям':['Feels like','შეგრძნებით'],
  'Осадки':['Precipitation','ნალექი'],
  'Ветер':['Wind','ქარი'],
  'Небо':['Sky','ცა'],
  'Время прогноза':['Forecast time','პროგნოზის დრო'],
  'Высота столбца показывает среднюю интенсивность за интервал прогноза. Осадки указаны в миллиметрах водного эквивалента. Время отображается в часовом поясе браузера.':['Bars show average intensity over the forecast interval. Precipitation is in millimetres of water equivalent. Times use the browser’s time zone.','სვეტები აჩვენებს საშუალო ინტენსივობას პროგნოზის ინტერვალში. ნალექი წყლის ეკვივალენტის მილიმეტრებშია. დრო ბრაუზერის სარტყელშია.'],
  'Данные и значки':['Data and icons','მონაცემები და ხატულები'],
  'Высота':['Elevation','სიმაღლე'],
  'Высота сохранённого спота. Можно изменить вручную.':['Saved spot elevation. You can edit it.','შენახული ადგილის სიმაღლე. შეგიძლიათ შეცვალოთ.'],
  'Укажи корректные координаты.':['Enter valid coordinates.','შეიყვანეთ სწორი კოორდინატები.'],
  'Определяю высоту по рельефу… Можно ввести её вручную.':['Looking up terrain elevation… You can enter it manually.','მიმდინარეობს სიმაღლის დადგენა… შეგიძლიათ ხელით შეიყვანოთ.'],
  'Высота по модели рельефа Copernicus. Можно исправить вручную.':['Elevation from the Copernicus terrain model. You can edit it.','სიმაღლე Copernicus-ის მოდელიდან. შეგიძლიათ შეცვალოთ.'],
  'Высоту определить не удалось. Введи её вручную или повтори запрос.':['Elevation unavailable. Enter it manually or retry.','სიმაღლე ვერ დადგინდა. შეიყვანეთ ხელით ან სცადეთ ხელახლა.'],
  'Высота задана вручную.':['Elevation entered manually.','სიმაღლე ხელითაა შეყვანილი.'],
  'Высота задана ползунком.':['Elevation set with the slider.','სიმაღლე სლაიდერითაა მითითებული.'],
  'Карта не загрузилась. Координаты можно ввести вручную.':['Map failed to load. Enter coordinates manually.','რუკა ვერ ჩაიტვირთა. შეიყვანეთ კოორდინატები ხელით.'],
  'Местность открыта. Выбери точку на карте при необходимости.':['Place opened. Select a point on the map if needed.','ადგილი გახსნილია. საჭიროების შემთხვევაში აირჩიეთ წერტილი რუკაზე.'],
  'Ищу местность…':['Searching…','ძიება…'],
  'Ничего не найдено. Попробуй другое название или добавь страну.':['No results. Try another name or add a country.','შედეგი არ არის. სცადეთ სხვა სახელი ან დაამატეთ ქვეყანა.'],
  'Найдено несколько мест. Выбери нужное.':['Several places found. Choose one.','ნაპოვნია რამდენიმე ადგილი. აირჩიეთ სასურველი.'],
  'Поиск недоступен. Попробуй ещё раз позже.':['Search unavailable. Try again later.','ძიება მიუწვდომელია. სცადეთ მოგვიანებით.'],
  'Браузер не разрешил сохранить споты.':['The browser blocked saving spots.','ბრაუზერმა ადგილების შენახვის უფლება არ მოგვცა.'],
  'Спот сохранён.':['Spot saved.','ადგილი შენახულია.'],
  'Спот выбран. Можно показать прогноз.':['Spot selected. You can show the forecast.','ადგილი არჩეულია. შეგიძლიათ პროგნოზის ჩვენება.'],
  'Спот удалён.':['Spot removed.','ადგილი წაშლილია.'],
  'Загрузка снежной сводки…':['Loading snow summary…','თოვლის მონაცემები იტვირთება…'],
  'Снежная сводка недоступна.':['Snow summary unavailable.','თოვლის მონაცემები მიუწვდომელია.'],
  'Загрузка прогноза…':['Loading forecast…','პროგნოზი იტვირთება…'],
  'Обновлено источником {date}':['Source updated {date}','წყაროს განახლება {date}'],
  'Не удалось загрузить прогноз. {error}':['Could not load forecast. {error}','პროგნოზი ვერ ჩაიტვირთა. {error}'],
  'Нет данных':['No data','მონაცემები არ არის'],
  'Ясно':['Clear','მოწმენდილი'],
  'Малооблачно':['Fair','მცირედ მოღრუბლული'],
  'Переменная облачность':['Partly cloudy','ცვალებადი მოღრუბლულობა'],
  'Облачно':['Cloudy','მოღრუბლული'],
  'Пасмурно':['Overcast','მოღრუბლული'],
  'Туман':['Fog','ნისლი'],
  'Дождь':['Rain','წვიმა'], 'Снег':['Snow','თოვლი'], 'Мокрый снег':['Sleet','ჭყაპი'],
  'Тип не указан':['Unknown type','ტიპი უცნობია'],
  'Интенсивность, мм/ч':['Intensity, mm/h','ინტენსივობა, მმ/სთ'],
  'Погода по времени':['Weather over time','ამინდი დროის მიხედვით'],
  'Сейчас':['Now','ახლა'],
  'Шаг прогноза':['Forecast interval','პროგნოზის ინტერვალი'],
  'Шаг · {hours} ч':['Step · {hours} h','ნაბიჯი · {hours} სთ'],
  'Средний ветер':['Mean wind','საშუალო ქარი'],
  'Порывы':['Gusts','ქარის დაბერვები'],
  'Нет данных о порывах':['Gust data unavailable','ქარის დაბერვების მონაცემები მიუწვდომელია'],
  'Температура, °C':['Temperature, °C','ტემპერატურა, °C'],
  'Интенсивность осадков, мм/ч':['Precipitation intensity, mm/h','ნალექის ინტენსივობა, მმ/სთ'],
  'Ветер, м/с':['Wind, m/s','ქარი, მ/წმ'],
  'Стрелки показывают, куда дует ветер':['Arrows show where the wind blows','ისრები აჩვენებს ქარის მიმართულებას'],
  'За период':['For period','პერიოდში'],
  'мм':['mm','მმ'], 'см':['cm','სმ'], 'м/с':['m/s','მ/წმ'], 'мм/ч':['mm/h','მმ/სთ'], 'ч':['h','სთ'],
  'макс.':['max.','მაქს.'], 'Спот':['Spot','ადგილი'],
  'м':['m','მ'], 'Воздух':['Air','ჰაერი'],
  'источники':['sources','წყაროები'],
  'Приблизить':['Zoom in','დაახლოება'], 'Отдалить':['Zoom out','დაშორება'],
  'Показать источники':['Toggle attribution','წყაროების ჩვენება'],
  'Цвета приблизительны. Слой углов и экспозиции виден при приближении.':['Colours are approximate. Zoom in to see slope and aspect.','ფერები მიახლოებითია. დახრილობისა და ორიენტაციის სანახავად დააახლოეთ.'],
  'Подписи топокарты нанесены на изображения и не переключаются.':['Topographic labels are part of the imagery and cannot be switched.','ტოპოგრაფიული წარწერები გამოსახულების ნაწილია და ვერ იცვლება.'],
  'Спутниковые снимки Esri без подписей.':['Esri satellite imagery has no labels.','Esri-ის სატელიტურ გამოსახულებებს წარწერები არ აქვს.'],
  'Приблизь карту до масштаба 9 или ближе для отображения склонов.':['Zoom to level 9 or closer to see slopes.','ფერდობების სანახავად დააახლოეთ რუკა 9 დონემდე ან მეტად.'],
  'GPX-трек открыт в этом браузере.':['GPX track opened in this browser.','GPX ტრეკი ამ ბრაუზერში გაიხსნა.'],
  'Не удалось прочитать GPX с линиями треков или маршрутов.':['Could not read GPX track or route lines.','GPX ტრეკის ან მარშრუტის წაკითხვა ვერ მოხერხდა.']
};
translations['Свежий снег'].push('ახალი თოვლი');
const languageLocales = {en:'en-GB', ka:'ka-GE', ru:'ru-RU'};
let appLanguage = 'en';
try {
  const savedLanguage = localStorage.getItem('powder-language');
  if (savedLanguage in languageLocales) appLanguage = savedLanguage;
} catch {}
function t(source, params = {}) {
  const translated = appLanguage === 'ru' ? source :
    translations[source]?.[appLanguage === 'en' ? 0 : 1] || source;
  return translated.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? ''));
}
function setMessage(id, source, params = {}) {
  const node = document.getElementById(id);
  node.dataset.message = source;
  node.dataset.messageParams = JSON.stringify(params);
  node.textContent = t(source, params);
}
const originalText = new WeakMap(), originalAttributes = new WeakMap();
function translatePage() {
  document.documentElement.lang = appLanguage;
  document.title = 'POW POW LAB · ' + t('Прогноз для гор');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement?.closest('script,style,[data-message]')) continue;
    if (!originalText.has(node) && translations[node.textContent.trim()]) originalText.set(node, node.textContent);
    if (originalText.has(node)) {
      const source = originalText.get(node);
      node.textContent = source.replace(source.trim(), t(source.trim()));
    }
  }
  for (const node of document.querySelectorAll('[placeholder],[aria-label],[title]')) {
    if (!originalAttributes.has(node)) {
      const attrs = {};
      for (const key of ['placeholder','aria-label','title']) {
        const value = node.getAttribute(key);
        if (value && translations[value]) attrs[key] = value;
      }
      originalAttributes.set(node, attrs);
    }
    for (const [key, value] of Object.entries(originalAttributes.get(node))) node.setAttribute(key, t(value));
  }
  document.querySelectorAll('[data-message]').forEach(node => {
    node.textContent = t(node.dataset.message, JSON.parse(node.dataset.messageParams || '{}'));
  });
  document.getElementById('app-language').value = appLanguage;
}
document.getElementById('app-language').addEventListener('change', event => {
  appLanguage = event.target.value;
  try { localStorage.setItem('powder-language', appLanguage); } catch {}
  translatePage();
  document.dispatchEvent(new Event('powderlanguagechange'));
});
translatePage();
