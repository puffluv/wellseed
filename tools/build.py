"""Собирает страницы сайта в dist/: главную, 12 систем организма и страницы продуктов.

Запуск из папки wellseed-site:  python tools/build.py

Видео Айгуль, номер WhatsApp и ID пикселя меняются в dist/config.js,
пересобирать для этого не нужно. Этот скрипт нужен, когда меняются тексты,
системы или список продуктов.
"""
import html
import pathlib
import re
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
WA_NUMBER = '77015301559'
WA_DISPLAY = '+7 701 530 1559'


def wa_href(text):
    return f'https://wa.me/{WA_NUMBER}?text={urllib.parse.quote(text)}'


def esc(text):
    return html.escape(text, quote=True)


# ---------------------------------------------------------------- data

SYSTEMS = [
    dict(slug='digestion', name='Пищеварительная система', organs='Желудок, кишечник, поджелудочная железа',
         about='Переваривает еду и всасывает из неё питательные вещества. В кишечнике живёт микрофлора из полезных бактерий.'),
    dict(slug='liver', name='Печень и желчный пузырь', organs='Печень, желчный пузырь, желчные протоки',
         about='Печень перерабатывает жиры, алкоголь и лекарства и вырабатывает желчь для пищеварения.'),
    dict(slug='immunity', name='Иммунная система', organs='Лимфоузлы, селезёнка, миндалины',
         about='Защищает организм от вирусов и бактерий.'),
    dict(slug='nervous', name='Нервная система', organs='Головной и спинной мозг, нервы',
         about='Управляет работой всего тела. Витамины группы B участвуют в выработке энергии в клетках.'),
    dict(slug='heart', name='Сердечно-сосудистая система', organs='Сердце, артерии, вены',
         about='Сердце и сосуды разносят кровь по всему телу.'),
    dict(slug='blood', name='Кровь и кроветворение', organs='Костный мозг, гемоглобин, свёртывание крови',
         about='Кровь переносит кислород. Для её образования нужны железо и фолиевая кислота.'),
    dict(slug='musculoskeletal', name='Опорно-двигательная система', organs='Кости, суставы, мышцы, зубы',
         about='Кости, суставы и мышцы держат тело и дают двигаться. Костям нужны кальций и витамин D.'),
    dict(slug='endocrine', name='Эндокринная система', organs='Щитовидная железа, обмен веществ',
         about='Железы вырабатывают гормоны, которые управляют обменом веществ. Щитовидной железе нужны йод и селен.'),
    dict(slug='respiratory', name='Дыхательная система', organs='Лёгкие, бронхи, горло',
         about='Лёгкие и дыхательные пути снабжают организм кислородом.'),
    dict(slug='urinary', name='Мочевыделительная система', organs='Почки, мочевой пузырь',
         about='Почки очищают кровь и выводят лишнюю жидкость.'),
    dict(slug='reproductive', name='Репродуктивная система', organs='Женское и мужское здоровье',
         about='Отвечает за женское и мужское здоровье.'),
    dict(slug='skin', name='Кожа, волосы, ногти', organs='Кожа, волосы, ногти',
         about='Кожа защищает тело снаружи. Волосам и ногтям нужны биотин и витамин A.'),
]
SYSTEM_BY_SLUG = {s['slug']: s for s in SYSTEMS}

# Soft hyphens for long words, used only where the name is displayed.
SOFT = {'Пищеварительная': 'Пищевари&shy;тельная', 'Мочевыделительная': 'Мочевыде&shy;лительная',
        'Репродуктивная': 'Репродук&shy;тивная', 'кроветворение': 'кроветво&shy;рение',
        'Сердечно-сосудистая': 'Сердечно-сосу&shy;дистая', 'Опорно-двигательная': 'Опорно-двига&shy;тельная',
        'Эндокринная': 'Эндокрин&shy;ная'}
for s in SYSTEMS:
    shown = s['name']
    for word, soft in SOFT.items():
        shown = shown.replace(word, soft)
    s['shown'] = shown

PRODUCTS = [
    dict(slug='probiotic', cls='product-pro', chip='chip-pro', short='Пробиотик', wa_name='WELLSEED Пробиотик',
         brand='WELLSEED', brand_kr='웰씨드', band='생유산균 프로바이오틱스', band_lang='ko',
         title='Пробиотик с яблочным вкусом', art='stick',
         card='Стики со вкусом яблока, 100 млрд бактерий 17 штаммов в каждом.',
         lead='Порошок в стиках по 2 г со вкусом яблока. По данным Cordial Care, в одном стике 100 миллиардов бактерий 17 штаммов, а ещё пребиотики и постбиотики.',
         howto='Один стик в день, до или после еды. Запивать не нужно, хранить можно без холодильника.',
         days=30, mark='pro',
         rows_head=('На коробке', 'По-русски'),
         rows=[('1일 1회, 1회 1포를 섭취', 'Раз в день по одному стику'),
               ('60 g (2,000 mg × 30포)', '30 стиков по 2 г'),
               ('장 건강', 'Для здоровья кишечника')],
         rows_lang='ko',
         box='box-probiotics.jpg', box_w=288, box_h=322,
         box_alt='Коробка пробиотика WELLSEED: белая, с красной полосой и стиком сбоку',
         systems={'digestion': 'В стике 100 млрд бактерий 17 штаммов, пребиотики и постбиотики. На коробке написано «для здоровья кишечника».',
                  'immunity': 'Cordial Care советует его тем, кто хочет поддержать кишечник и иммунитет.'}),
    dict(slug='multivitamin', cls='product-multi', chip='chip-multi', short='Мультивитамин', wa_name='WELLSEED Мультивитамин',
         brand='WELLSEED', brand_kr='웰씨드', band='데일리 멀티비타민미네랄', band_lang='ko',
         title='Мультивитамин с минералами', art='tablets',
         card='14 витаминов и 9 минералов, две таблетки в день.',
         lead='14 витаминов и 9 минералов в двух таблетках: витамины группы B, C, D, A, E, K и биотин, а из минералов кальций, железо, цинк, селен, йод и другие.',
         howto='Две таблетки утром во время завтрака, запивая водой.',
         days=30, mark='multi',
         rows_head=('На коробке', 'По-русски'),
         rows=[('1일 1회, 1회 2정을 충분한 물과 함께 섭취', 'Раз в день по 2 таблетки, запивая водой'),
               ('42 g (700 mg × 60정)', '60 таблеток по 700 мг'),
               ('하루에 필요한 23가지 영양소 보충', '23 вещества, которые нужны каждый день')],
         rows_lang='ko',
         box='box-multivitamin.jpg', box_w=640, box_h=668,
         box_alt='Коробка мультивитамина WELLSEED с жёлтой полосой и блистер с таблетками',
         tablets=('#efe5ca', '#f4ecd8', '#d6c7a0', '#c98b45', '#a8743a', 3),
         systems={'immunity': 'Витамины C и D, цинк и селен.',
                  'nervous': 'Витамины B1, B2, B6, ниацин и пантотеновая кислота.',
                  'blood': 'Железо, фолиевая кислота и витамин K.',
                  'musculoskeletal': 'Витамины D и K, кальций и марганец.',
                  'endocrine': 'Йод, селен и хром.',
                  'skin': 'Биотин и витамин A.'}),
    dict(slug='milk-thistle', cls='product-thistle', chip='chip-thistle', short='Расторопша', wa_name='WELLSEED Расторопша',
         brand='WELLSEED', brand_kr='웰씨드', band='밀크씨슬B', band_lang='ko',
         title='Расторопша с витаминами группы B', art='tablets',
         card='Экстракт расторопши, витамины B1, B2 и ниацин.',
         lead='Экстракт расторопши 130 мг, витамины B1, B2 и ниацин, L-карнитин и экстракт чеснока.',
         howto='Две таблетки вечером во время еды, запивая водой. Не для детей до 6 лет. Если вы беременны, кормите грудью или пьёте лекарства, сначала посоветуйтесь с врачом.',
         days=30, mark='thistle',
         rows_head=('На коробке', 'По-русски'),
         rows=[('1일 1회, 1회 2정을 충분한 물과 함께 섭취', 'Раз в день по 2 таблетки, запивая водой'),
               ('30 g (500 mg × 60정)', '60 таблеток по 500 мг'),
               ('간 건강', 'Для здоровья печени')],
         rows_lang='ko',
         box='box-thistle.jpg', box_w=338, box_h=333,
         box_alt='Коробка расторопши WELLSEED Milk Thistle B с зелёной полосой и блистер с таблетками',
         tablets=('#d6c99d', '#e2d7b2', '#b3a575', '#7f7a45', '#5f6b36', 9),
         systems={'liver': 'Экстракт расторопши 130 мг, L-карнитин и экстракт чеснока. На коробке написано «для здоровья печени».',
                  'nervous': 'Витамины B1, B2 и ниацин, каждого по 200% суточной нормы.'}),
    dict(slug='calcium', cls='product-calcium', chip='chip-calcium', short='Кальций', wa_name='кальций Cordial Care VILORA',
         brand='Cordial Care', brand_kr=None, band='Calcium, Magnesium, Manganese, Vitamin D3, Zinc', band_lang='en',
         title='Кальций VILORA', art='tablets',
         card='Кальций, магний, марганец, цинк и витамин D3.',
         lead='Кальций, магний, марганец, цинк и витамин D3 в таблетках. Продукт Cordial Care.',
         howto='Одна-две таблетки раз в день, запивая стаканом воды.',
         days=None, mark='calcium',
         rows_head=('В составе', 'Для чего'),
         rows=[('Кальций', 'Кости и зубы'),
               ('Витамин D3', 'Помогает усваивать кальций'),
               ('Магний', 'Мышцы'),
               ('Цинк', 'Иммунитет'),
               ('Марганец', 'Кости и хрящи')],
         rows_lang=None,
         box='box-calcium.jpg', box_w=332, box_h=590,
         box_alt='Коробка кальция Cordial Care VILORA бирюзового цвета',
         tablets=('#f3f0e8', '#f8f6f0', '#d8d3c4', '#c6bfac', '#aaa392', 5),
         systems={'musculoskeletal': 'Кальций, магний, марганец, цинк и витамин D3.'}),
]
PRODUCT_BY_SLUG = {p['slug']: p for p in PRODUCTS}

for s in SYSTEMS:
    s['products'] = [p for p in PRODUCTS if s['slug'] in p['systems']]


# ---------------------------------------------------------------- art

STICK_PATH = ("M0 3 L2.5 0 L5 3 L7.5 0 L10 3 L12.5 0 L15 3 L17.5 0 L20 3 L22.5 0 L25 3 L27.5 0 L30 3 L32.5 0 L35 3 L37.5 0 L40 3 L42.5 0 L45 3 L47.5 0 L50 3 L52.5 0 L55 3 L57.5 0 L60 3 L62.5 0 L65 3 L67.5 0 L70 3 L72.5 0 L75 3 L77.5 0 L80 3 L82.5 0 L85 3 L87.5 0 L90 3 L92.5 0 L95 3 L97.5 0 L100 3 "
              "L100 417 L97.5 420 L95 417 L92.5 420 L90 417 L87.5 420 L85 417 L82.5 420 L80 417 L77.5 420 L75 417 L72.5 420 L70 417 L67.5 420 L65 417 L62.5 420 L60 417 L57.5 420 L55 417 L52.5 420 L50 417 L47.5 420 L45 417 L42.5 420 L40 417 L37.5 420 L35 417 L32.5 420 L30 417 L27.5 420 L25 417 L22.5 420 L20 417 L17.5 420 L15 417 L12.5 420 L10 417 L7.5 420 L5 417 L2.5 420 L0 417 Z")
RIDGES = ' '.join('M%d 5V32M%d 388V415' % (x, x) for x in range(4, 100, 4))


def stick_svg(uid):
    return f'''<svg class="dose-svg dose-stick" viewBox="0 0 100 420" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="{uid}-w" x1="0" x2="1"><stop offset="0" stop-color="#d4d9d1"/><stop offset=".16" stop-color="#f6f7f3"/><stop offset=".5" stop-color="#fff"/><stop offset=".84" stop-color="#eceee9"/><stop offset="1" stop-color="#c9cfc6"/></linearGradient>
<linearGradient id="{uid}-r" x1="0" x2="1"><stop offset="0" stop-color="#9f2c25"/><stop offset=".17" stop-color="#cc4338"/><stop offset=".5" stop-color="#dc5649"/><stop offset=".84" stop-color="#c63f35"/><stop offset="1" stop-color="#952822"/></linearGradient>
<clipPath id="{uid}-c"><path d="{STICK_PATH}"/></clipPath>
</defs>
<g clip-path="url(#{uid}-c)">
<rect width="100" height="420" fill="url(#{uid}-w)"/>
<rect y="206" width="100" height="214" fill="url(#{uid}-r)"/>
<path d="{RIDGES}" stroke="#16251b" stroke-opacity=".07" stroke-width="1.2"/>
<path d="M0 33H100M0 387H100" stroke="#16251b" stroke-opacity=".12"/>
<rect x="20" y="352" width="60" height="18" rx="9" fill="#fff" fill-opacity=".94"/>
</g>
<text class="stick-open" x="86" y="58" text-anchor="end">&#9666; OPEN</text>
<text class="stick-brand" x="50" y="104" text-anchor="middle">웰씨드</text>
<text class="stick-name" x="50" y="230" writing-mode="vertical-rl">프로바이오틱스</text>
<text class="stick-mg" x="50" y="364.5" text-anchor="middle">2,000 mg</text>
</svg>'''


def tablets_svg(uid, face, edge_hi, edge_lo, speck_a, speck_b, seed):
    def speck(name, color, s, freq, gain, cut):
        r, g, b = (int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
        return (f'<filter id="{uid}-{name}{s}" x="0" y="0" width="100%" height="100%">'
                f'<feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="2" seed="{seed + s * 11 + len(name)}"/>'
                f'<feColorMatrix values="0 0 0 0 {r:.3f} 0 0 0 0 {g:.3f} 0 0 0 0 {b:.3f} {gain} 0 0 0 {cut}"/>'
                f'<feComposite operator="in" in2="SourceGraphic"/></filter>')

    def tablet(cx, cy, rot, s):
        part = 'a' if s == 1 else 'b'
        return (f'<g class="tab tab-{part}"><g transform="translate({cx} {cy}) rotate({rot})">'
                f'<rect x="-122" y="-57" width="244" height="114" rx="57" fill="url(#{uid}-e)"/>'
                f'<rect x="-113" y="-48" width="226" height="96" rx="48" fill="url(#{uid}-f)"/>'
                f'<rect x="-113" y="-48" width="226" height="96" rx="48" fill="#000" filter="url(#{uid}-a{s})"/>'
                f'<rect x="-113" y="-48" width="226" height="96" rx="48" fill="#000" filter="url(#{uid}-b{s})"/>'
                f'<ellipse cx="-46" cy="-27" rx="62" ry="11" fill="#fff" opacity=".42" filter="url(#{uid}-s)"/>'
                f'</g></g>')

    filters = ''.join(speck('a', speck_a, s, .32, 18, -11.9) + speck('b', speck_b, s, .55, 20, -13.6) for s in (1, 2))
    return f'''<svg class="dose-svg dose-tablets" viewBox="0 0 420 380" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="{uid}-e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{edge_hi}"/><stop offset="1" stop-color="{edge_lo}"/></linearGradient>
<radialGradient id="{uid}-f" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="#fffdf6"/><stop offset=".45" stop-color="{face}"/><stop offset="1" stop-color="{edge_lo}"/></radialGradient>
<filter id="{uid}-s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
{filters}
</defs>
{tablet(196, 128, -17, 1)}
{tablet(226, 258, 9, 2)}
</svg>'''


def dose_art(p, uid):
    return stick_svg(uid) if p['art'] == 'stick' else tablets_svg(uid, *p['tablets'])


# ---------------------------------------------------------------- partials

def page_head(title, description, scripts):
    tags = ''.join(f'\n  <script src="{s}" defer></script>' for s in scripts)
    return f'''<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#10241a">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(description)}">
  <meta property="og:type" content="website">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="fonts.css">
  <link rel="stylesheet" href="style.css">
  <script src="config.js"></script>{tags}
</head>'''


def wa_link(text, label, ctx, cls='btn btn-ink'):
    return (f'<a class="{cls}" href="{esc(wa_href(text))}" target="_blank" rel="noopener noreferrer" '
            f'data-wa="{esc(ctx)}">{label}</a>')


GENERAL_WA = 'Здравствуйте, Айгуль! Пишу с сайта WELLSEED, хочу узнать о продуктах.'


def header(home, wa_text):
    base = '' if home else 'index.html'
    brand_href = '#top' if home else 'index.html'
    return f'''
  <a class="skip" href="#main">Перейти к содержимому</a>

  <header class="bar">
    <a class="brand" href="{brand_href}" aria-label="WELLSEED, на главную"><span>wellseed</span><span class="brand-kr" lang="ko" aria-hidden="true">웰씨드</span></a>
    <nav class="bar-nav" aria-label="Разделы">
      <a href="{base}#systems">Системы</a>
      <a href="{base}#products">Продукты</a>
      <a href="{base}#faq">Вопросы</a>
    </nav>
    <div class="bar-end">
      <button class="motion-btn" type="button" aria-pressed="false" title="Остановить анимацию"><span class="sr-only">Остановить анимацию</span><span class="motion-icon" aria-hidden="true"></span></button>
      {wa_link(wa_text, 'Написать в WhatsApp', 'header', 'bar-cta')}
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-btn-text">Меню</span></button>
    </div>
    <nav class="menu" id="menu" aria-label="Меню" hidden>
      <a href="{base}#systems">Системы организма</a>
      <a href="{base}#products">Продукты</a>
      <a href="{base}#order">Как заказать</a>
      <a href="{base}#faq">Вопросы</a>
      {wa_link(wa_text, 'Написать Айгуль в WhatsApp', 'menu', 'menu-wa')}
    </nav>
  </header>'''


def footer():
    return f'''
  <footer class="foot">
    <div class="foot-top">
      <a class="brand" href="index.html"><span>wellseed</span><span class="brand-kr" lang="ko" aria-hidden="true">웰씨드</span></a>
      {wa_link(GENERAL_WA, 'WhatsApp ' + WA_DISPLAY, 'footer', 'foot-wa')}
    </div>
    <div class="foot-bottom">
      <p>БАД. Не является лекарственным средством. Перед применением прочитайте инструкцию на упаковке и посоветуйтесь с врачом.</p>
      <p>Состав и описания продуктов по данным Cordial Care. Фото листьев: Klara Kulikova и Nastia Petruk, Unsplash.</p>
      <p>WELLSEED, 2026</p>
    </div>
  </footer>
</body>
</html>
'''


def chips(products):
    return ''.join(f'<span class="chip {p["chip"]}">{p["short"]}</span>' for p in products)


def system_tile(s):
    empty = not s['products']
    inner = (f'<span class="sys-empty">Продукт подбирается</span>' if empty
             else f'<span class="sys-products">{chips(s["products"])}</span>')
    return f'''
        <a class="sys-tile{' is-empty' if empty else ''}" href="system-{s['slug']}.html" style="view-transition-name: sys-{s['slug']}">
          <span class="sys-name">{s['shown']}</span>
          <span class="sys-organs">{s['organs']}</span>
          {inner}
        </a>'''


def product_card(p, uid, text, wide=False, named=True):
    vt = f' style="view-transition-name: prod-{p["slug"]}"' if named else ''
    systems = [SYSTEM_BY_SLUG[k] for k in p['systems']]
    sys_line = systems[0]['name'] if len(systems) == 1 else f'Подходит для {len(systems)} систем'
    return f'''
        <a class="p-card {p['cls']}{' p-card-wide' if wide else ''}" href="product-{p['slug']}.html">
          <span class="p-card-stage"{vt}>{dose_art(p, uid)}</span>
          <span class="p-card-body">
            <span class="p-card-brand">{p['brand']}</span>
            <span class="p-card-name">{p['title']}</span>
            <span class="p-card-text">{text}</span>
            {'' if wide else f'<span class="p-card-systems">{sys_line}</span>'}
            <span class="p-card-more">Смотреть видео и подробности</span>
          </span>
        </a>'''


def day_strip(p):
    if not p['days']:
        return ''
    cells = ''.join(f'<span class="cell" style="--d:{i}"><i></i></span>' for i in range(p['days']))
    dose = '1 стик' if p['art'] == 'stick' else '2 таблетки'
    return f'''
          <div class="calendar calendar-mini" role="img" aria-label="Коробки хватает на {p['days']} дней: {dose} в день.">
            <div class="cal-row cal-{p['mark']}"><div class="cal-cells">{cells}</div></div>
            <p class="cal-note">Коробки хватает ровно на {p['days']} дней.</p>
          </div>'''


# ---------------------------------------------------------------- pages

def page_home():
    tiles = ''.join(system_tile(s) for s in SYSTEMS)
    cards = ''.join(product_card(p, f'home-{p["slug"]}', p['card']) for p in PRODUCTS)
    return page_head('WELLSEED — витамины по системам организма',
                     'Выберите систему организма и посмотрите продукты WELLSEED и Cordial Care для неё. Видео, где Айгуль рассказывает о каждом продукте.',
                     ['app.js', 'track.js', 'drop.js']) + '''
<body data-page="home">''' + header(True, GENERAL_WA) + f'''

  <main id="main">
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="hero-media" aria-hidden="true">
        <img class="hero-photo" src="assets/leaf-macro.jpg" alt="" width="2200" height="3300" fetchpriority="high">
        <canvas class="hero-gl"></canvas>
        <p class="hero-kr" lang="ko"><span>웰</span><span>씨</span><span>드</span></p>
        <div class="hero-shade"></div>
      </div>
      <div class="hero-copy">
        <h1 id="hero-title">Что хотите поддержать?</h1>
        <p class="hero-lead">Выберите систему организма. Покажем продукты WELLSEED и Cordial Care, которые к ней относятся, и видео, где Айгуль рассказывает о каждом.</p>
        <div class="hero-actions">
          <a class="btn btn-dew" href="#systems">Выбрать систему</a>
          {wa_link(GENERAL_WA, 'Написать Айгуль в WhatsApp', 'hero', 'hero-link')}
        </div>
      </div>
    </section>

    <section class="systems" id="systems" aria-labelledby="systems-title">
      <div class="sec-head">
        <h2 id="systems-title">12 систем организма</h2>
        <p>Нажмите на систему: откроются продукты для неё и то, что в их составе к ней относится.</p>
      </div>
      <div class="sys-grid">{tiles}
      </div>
    </section>

    <section class="catalog" id="products" aria-labelledby="products-title">
      <div class="sec-head">
        <h2 id="products-title">Продукты</h2>
        <p>Три продукта WELLSEED из Южной Кореи и кальций VILORA от Cordial Care.</p>
      </div>
      <div class="p-grid">{cards}
      </div>
    </section>

    <section class="order" id="order" aria-labelledby="order-title">
      <div class="order-photo"><img src="assets/leaf-detail.jpg" alt="" width="1200" height="1800" loading="lazy" decoding="async"></div>
      <div class="order-body">
        <h2 id="order-title">Как заказать</h2>
        <ol class="steps">
          <li><span>Выберите систему организма и продукт.</span></li>
          <li><span>Посмотрите видео, где Айгуль рассказывает о нём.</span></li>
          <li><span>Напишите Айгуль в WhatsApp. Сообщение с названием продукта уже будет набрано, останется отправить.</span></li>
        </ol>
        {wa_link(GENERAL_WA, 'Написать Айгуль в WhatsApp', 'order', 'btn btn-dew')}
      </div>
    </section>

    <section class="faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Вопросы</h2>
      <div class="faq-list">
        <details>
          <summary><span>Как выбрать продукт?</span></summary>
          <p>Начните с системы организма, которую хотите поддержать. На её странице собраны подходящие продукты и написано, что в их составе к ней относится. Если сомневаетесь, спросите Айгуль или врача.</p>
        </details>
        <details>
          <summary><span>Как заказать?</span></summary>
          <p>На странице продукта нажмите «Написать Айгуль в WhatsApp». Айгуль ответит про наличие, оплату и доставку.</p>
        </details>
        <details>
          <summary><span>Можно принимать несколько продуктов сразу?</span></summary>
          <p>Спросите врача, особенно если вы пьёте лекарства. Айгуль подскажет по наличию и составу, но не по лечению.</p>
        </details>
        <details>
          <summary><span>Что значит надпись <span lang="ko">건강기능식품</span> на коробке?</span></summary>
          <p>Это корейская категория «функциональный продукт для здоровья». В Казахстане такие средства продаются как БАД, а не как лекарство.</p>
        </details>
        <details>
          <summary><span>Доставляете в мой город?</span></summary>
          <p>Напишите город в WhatsApp. Стоимость и срок доставки назовут до оплаты.</p>
        </details>
      </div>
    </section>
  </main>
''' + footer()


def page_system(s):
    wa_text = f'Здравствуйте, Айгуль! Пишу с сайта, раздел «{s["name"]}». Подскажите, какой продукт подойдёт.'
    if s['products']:
        cards = ''.join(product_card(p, f'sys-{p["slug"]}', p['systems'][s['slug']], wide=True) for p in s['products'])
        products = f'''
    <section class="sys-products-sec" aria-labelledby="sys-products-title">
      <h2 id="sys-products-title">{'Продукт' if len(s['products']) == 1 else 'Продукты'} для этой системы</h2>
      <div class="p-list">{cards}
      </div>
    </section>'''
    else:
        products = f'''
    <section class="sys-products-sec sys-none" aria-labelledby="sys-products-title">
      <h2 id="sys-products-title">Продукт подбирается</h2>
      <p>Для этой системы в каталоге пока нет продукта. Напишите Айгуль: она расскажет, что есть сейчас.</p>
      {wa_link(wa_text, 'Спросить Айгуль в WhatsApp', 'system-empty', 'btn btn-ink')}
    </section>'''
    others = ''.join(
        f'<a class="sys-chip{"" if o["products"] else " is-empty"}" href="system-{o["slug"]}.html">{o["name"]}</a>'
        for o in SYSTEMS if o['slug'] != s['slug'])
    return page_head(f'{s["name"]} — продукты WELLSEED и Cordial Care',
                     f'{s["name"]}: {s["organs"].lower()}. Какие продукты WELLSEED и Cordial Care к ней относятся и почему.',
                     ['app.js', 'track.js']) + f'''
<body class="is-sub" data-page="system" data-system="{s['slug']}" data-system-name="{esc(s['name'])}">''' + header(False, wa_text) + f'''

  <main id="main">
    <section class="sys-hero" style="view-transition-name: sys-{s['slug']}" aria-labelledby="sys-title">
      <p class="crumbs"><a href="index.html#systems">12 систем организма</a></p>
      <h1 id="sys-title">{s['shown']}</h1>
      <p class="sys-hero-organs">{s['organs']}</p>
      <p class="sys-hero-about">{s['about']}</p>
    </section>
{products}

    <section class="wa-band" aria-labelledby="wa-title">
      <h2 id="wa-title">Не знаете, что выбрать?</h2>
      <p>Напишите Айгуль в WhatsApp. В сообщении уже будет указан раздел «{s['name']}».</p>
      {wa_link(wa_text, 'Написать Айгуль в WhatsApp', 'system-band', 'btn btn-dew')}
    </section>

    <section class="sys-more" aria-labelledby="more-title">
      <h2 id="more-title">Другие системы</h2>
      <div class="sys-chips">{others}</div>
    </section>
  </main>
''' + footer()


def page_product(p):
    wa_text = f'Здравствуйте, Айгуль! Хочу узнать про {p["wa_name"]}. Пишу с сайта.'
    systems = [SYSTEM_BY_SLUG[k] for k in p['systems']]
    sys_links = ''.join(f'<a class="sys-chip" href="system-{s["slug"]}.html">{s["name"]}</a>' for s in systems)
    rows = ''.join(
        f'\n              <div><dt{" lang=" + chr(34) + p["rows_lang"] + chr(34) if p["rows_lang"] else ""}>{k}</dt><dd>{v}</dd></div>'
        for k, v in p['rows'])
    brand = (f'<p class="label-brand" lang="ko" aria-hidden="true">{p["brand_kr"]}</p>' if p['brand_kr']
             else f'<p class="label-brand label-brand-lat">{p["brand"]}</p>')
    others = ''.join(product_card(o, f'more-{o["slug"]}', o['card'], named=False) for o in PRODUCTS if o['slug'] != p['slug'])
    about_video = {'probiotic': 'пробиотике', 'multivitamin': 'мультивитамине', 'milk-thistle': 'расторопше', 'calcium': 'кальции VILORA'}[p['slug']]
    return page_head(f'{p["brand"]} {p["title"]} — видео и как принимать',
                     f'{p["title"]}: {p["lead"]}',
                     ['app.js', 'track.js']) + f'''
<body class="is-sub" data-page="product" data-product="{p['slug']}" data-product-name="{esc(p['brand'] + ' ' + p['short'])}" data-systems="{','.join(p['systems'])}">''' + header(False, wa_text) + f'''

  <main id="main">
    <article class="product {p['cls']} product-page" aria-labelledby="prod-title">
      <div class="product-stage" style="view-transition-name: prod-{p['slug']}">
        <div class="dose" data-tilt>
          {dose_art(p, 'main')}
        </div>
        <figure class="box-shot">
          <img src="assets/{p['box']}" alt="{esc(p['box_alt'])}" width="{p['box_w']}" height="{p['box_h']}" decoding="async">
          <figcaption>Так выглядит коробка</figcaption>
        </figure>
      </div>
      <div class="product-label">
        <p class="crumbs"><a href="index.html#products">Продукты</a></p>
        {brand}
        <p class="label-band"{' lang="' + p['band_lang'] + '"' if p['band_lang'] else ''}>{p['band']}</p>
        <h1 id="prod-title">{p['title']}</h1>
        <p class="label-text">{p['lead']}</p>
        <div class="label-actions">
          {wa_link(wa_text, 'Написать Айгуль в WhatsApp', 'product-top', 'btn btn-ink')}
          <a class="label-video-link" href="#video">Смотреть видео</a>
        </div>
      </div>
    </article>

    <section class="video-sec" id="video" aria-labelledby="video-title">
      <div class="video-copy">
        <h2 id="video-title">Айгуль рассказывает о&nbsp;{about_video}</h2>
      </div>
      <div class="video-frame" data-video="{p['slug']}" data-title="Видео: Айгуль рассказывает о {about_video}">
        <div class="video-placeholder">
          <span class="video-play" aria-hidden="true"></span>
          <p>Видео скоро появится здесь</p>
        </div>
      </div>
    </section>

    <section class="howto" aria-labelledby="howto-title">
      <div class="howto-main">
        <h2 id="howto-title">Как принимать</h2>
        <p class="howto-text">{p['howto']}</p>{day_strip(p)}
        <div class="howto-systems">
          <h3>Подходит для систем</h3>
          <div class="sys-chips">{sys_links}</div>
        </div>
      </div>
      <dl class="label-rows" aria-label="{esc(p['rows_head'][0])}">
        <div class="label-rows-head"><dt>{p['rows_head'][0]}</dt><dd>{p['rows_head'][1]}</dd></div>{rows}
      </dl>
    </section>

    <section class="wa-band" aria-labelledby="wa-title">
      <h2 id="wa-title">Хотите заказать или задать вопрос?</h2>
      <p>Напишите Айгуль в WhatsApp. Сообщение с названием продукта уже будет набрано.</p>
      {wa_link(wa_text, 'Написать Айгуль в WhatsApp', 'product-band', 'btn btn-dew')}
    </section>

    <section class="catalog catalog-more" aria-labelledby="more-title">
      <div class="sec-head"><h2 id="more-title">Другие продукты</h2></div>
      <div class="p-grid p-grid-3">{others}
      </div>
    </section>
  </main>
''' + footer()


SHORT_WORDS = re.compile(r'(?<![\w-])(в|во|с|со|и|к|ко|о|об|у|а|не|на|по|из|от|до|за|для|без|при|под|над)\s(?=[\w«(])', re.I)


def typograph(page):
    # Keep short prepositions with the next word, outside of tags.
    parts = re.split(r'(<[^>]+>)', page)
    return ''.join(part if part.startswith('<') else SHORT_WORDS.sub(lambda m: m.group(1) + ' ', part) for part in parts)


def main():
    pages = {'index.html': page_home()}
    for s in SYSTEMS:
        pages[f'system-{s["slug"]}.html'] = page_system(s)
    for p in PRODUCTS:
        pages[f'product-{p["slug"]}.html'] = page_product(p)
    for name, text in pages.items():
        (DIST / name).write_text(typograph(text), encoding='utf-8')
    hangul = sorted(set(re.findall(r'[가-힣]', ''.join(pages.values()))))
    (ROOT / 'tools' / 'hangul.txt').write_text(''.join(hangul), encoding='utf-8')
    print(f'{len(pages)} страниц, {len(hangul)} корейских знаков')


if __name__ == '__main__':
    main()
