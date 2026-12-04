WELLSEED — версия 4

Сайт: https://puffluv.github.io/wellseed/
Запуск на компьютере: «Открыть сайт.cmd» или dist/index.html.
Плавные переходы между страницами работают только через сервер
(на GitHub Pages или локально):
python -m http.server 5178 --bind 127.0.0.1 --directory dist
и откройте http://127.0.0.1:5178/

КАК УСТРОЕН САЙТ

Человек выбирает систему организма, попадает на её страницу, видит продукты
для неё, открывает продукт, смотрит видео Айгуль и пишет ей в WhatsApp.
Цен и ссылок на Instagram и магазин Cordial Care на сайте нет.

Страницы (у каждой свой адрес, на каждую можно вести рекламу):
  index.html                       главная: 12 систем, продукты, как заказать
  system-digestion.html            Пищеварительная система
  system-liver.html                Печень и желчный пузырь
  system-immunity.html             Иммунная система
  system-nervous.html              Нервная система
  system-heart.html                Сердечно-сосудистая система
  system-blood.html                Кровь и кроветворение
  system-musculoskeletal.html      Опорно-двигательная система
  system-endocrine.html            Эндокринная система
  system-respiratory.html          Дыхательная система
  system-urinary.html              Мочевыделительная система
  system-reproductive.html         Репродуктивная система
  system-skin.html                 Кожа, волосы, ногти
  product-probiotic.html           WELLSEED Пробиотик
  product-multivitamin.html        WELLSEED Мультивитамин
  product-milk-thistle.html        WELLSEED Расторопша
  product-calcium.html             Кальций Cordial Care VILORA
На GitHub Pages адрес можно писать без .html:
https://puffluv.github.io/wellseed/system-digestion

Какие продукты к каким системам относятся (по составу, данные Cordial Care):
  Пробиотик      пищеварительная, иммунная
  Мультивитамин  иммунная, нервная, кровь, опорно-двигательная,
                 эндокринная, кожа/волосы/ногти
  Расторопша     печень, нервная
  Кальций VILORA опорно-двигательная
Для сердечно-сосудистой, дыхательной, мочевыделительной и репродуктивной
систем продуктов пока нет: там написано «Продукт подбирается» и кнопка
«Спросить Айгуль в WhatsApp».

НАСТРОЙКИ: dist/config.js
Правьте только этот файл, пересобирать ничего не нужно.
  whatsapp     номер Айгуль, сейчас 77015301559
  metaPixelId  ID пикселя Meta из Events Manager. Пока пусто, пиксель выключен.
  videos       ссылка на видео для каждого продукта:
               рилс или пост из Instagram, например
               'https://www.instagram.com/reel/ABC123xyz/',
               или файл mp4, положенный в dist/assets/video/.
               Пока ссылки нет, на странице продукта заглушка
               «Видео скоро появится здесь».

ТАРГЕТ (Meta Pixel: Instagram и Facebook)
События, которые отправляет сайт:
  PageView      каждая страница
  ViewContent   страница продукта: content_ids = probiotic / multivitamin /
                milk-thistle / calcium, content_category = системы продукта;
                страница системы: content_type = product_group,
                content_ids = digestion / liver / immunity и т. д.
  Contact       нажатие любой кнопки WhatsApp; placement показывает,
                какой именно (header, hero, product-top, product-band и т. д.)
  VideoPlay, VideoHalf, VideoComplete  только для видео в mp4.
                Видео из Instagram показываются через встраивание Instagram,
                их просмотры сайт отследить не может; есть только VideoOpen
                (нажатие на видео).
Для оптимизации рекламы на заявки выбирайте событие Contact.
Аудитории для ретаргета: посетители страниц систем и продуктов по URL
или по ViewContent с нужным content_ids.

Важно: Meta может отнести сайт про здоровье к ограниченной категории.
Тогда часть параметров событий и URL обрезается, а аудитории по URL
могут не собираться. Это решает Meta, сайт на это повлиять не может.
В тексте объявлений нельзя обращаться к болезням человека
(«У вас проблемы с желудком?»): это нарушает правила рекламы Meta.

СБОРКА СТРАНИЦ
Тексты, системы и продукты лежат в tools/build.py. После правки:
  python tools/build.py
Скрипт перезапишет все .html в dist. Если появятся новые корейские
слова, шрифт dist/assets/gothic-*.woff2 надо пересобрать (список знаков
пишется в tools/hangul.txt).

Файлы в dist:
  config.js     настройки: WhatsApp, пиксель, видео
  track.js      пиксель, кнопки WhatsApp, вставка видео
  app.js        шапка, меню, пауза анимации, наклон и движение доз
  drop.js       WebGL-капля на главной
  hero-texture.js  копия фото для режима file://
  style.css, fonts.css, assets/

Проверено в Chrome (Playwright): все 17 страниц на ширинах 320, 390, 768
и 1440 px без горизонтальной прокрутки и без ошибок JavaScript; события
пикселя, ссылки WhatsApp и вставка видео проверены с тестовыми данными.

ИСТОЧНИКИ
Состав и описания: каталог Cordial Care (shop.cordialcare.kz, товары
42, 43, 44 и 14). Картинка коробки кальция взята из рекламных материалов
Cordial Care, лучше заменить её настоящим фото (dist/assets/box-calcium.jpg).
Фото коробок WELLSEED: gmarket.co.kr, livrova.kr, kaspi.kz.
Фото листьев: Klara Kulikova и Nastia Petruk, Unsplash.
Шрифты Literata, Onest и Gothic A1: Google Fonts, SIL Open Font License.

ПУБЛИКАЦИЯ (GitHub Pages)
Репозиторий: https://github.com/puffluv/wellseed
Pages раздаёт ветку gh-pages, в ней лежит содержимое папки dist.
Как выложить изменения:
  git add -A
  git commit -m "Что поменялось"
  git push
  git subtree push --prefix dist origin gh-pages
Через минуту-две новая версия появится по ссылке.

Папка принадлежит другому пользователю Windows, поэтому перед первым
git push в ней один раз выполните:
  git config --global --add safe.directory F:/Downloads/WELLSEED/wellseed-site
  gh auth setup-git

Предыдущие версии: ../wellseed-v1.zip и ../wellseed-v2.zip,
версия 3.1 есть в истории git.
