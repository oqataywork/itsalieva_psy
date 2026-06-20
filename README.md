# Сайт психолога Лейлы Алиевой

Статический одностраничный сайт (копия leylapsy.com) на чистом HTML/CSS/JS — без сборки и зависимостей.

## Структура

```
itsalieva/
├── index.html        # вся страница
├── css/styles.css    # стили
├── js/main.js        # мобильное меню + отправка формы
├── images/           # фотографии
└── README.md
```

## Как открыть локально

Просто откройте `index.html` в браузере двойным кликом. Либо запустите локальный сервер:

```bash
# Python
python -m http.server 8000
# затем откройте http://localhost:8000
```

## Как подключить заявки в Telegram

Сайт статический (его можно бесплатно развернуть на GitHub Pages), а заявки уходят
в Telegram через бесплатный **Cloudflare Worker** — маленькую функцию, которая прячет
токен бота у себя. Токен в коде сайта не лежит, своего сервера держать не нужно.

```
сайт (форма)  ──POST──▶  Cloudflare Worker  ──▶  Telegram-бот  ──▶  ваш чат
                          (хранит токен-секрет)
```

### Шаг 1. Создать бота и узнать chat_id

1. В Telegram откройте [@BotFather](https://t.me/BotFather) → команда `/newbot` → задайте имя.
   BotFather пришлёт **токен** вида `123456789:AAExxxxxxxxxxxxxxxxxx`.
2. Напишите своему новому боту любое сообщение (нажмите Start).
3. Узнайте свой **chat_id**: откройте в браузере
   `https://api.telegram.org/bot<ТОКЕН>/getUpdates` и найдите число в `"chat":{"id":...}`.
   (Или напишите [@userinfobot](https://t.me/userinfobot) — он покажет ваш id.)

### Шаг 2. Развернуть Worker (бесплатно)

Нужен бесплатный аккаунт на [Cloudflare](https://dash.cloudflare.com/sign-up) и Node.js.

```bash
npm install -g wrangler        # утилита Cloudflare (один раз)
cd worker
wrangler login                 # вход в аккаунт Cloudflare

wrangler secret put BOT_TOKEN  # вставьте токен от BotFather
wrangler secret put CHAT_ID    # вставьте ваш chat_id

wrangler deploy                # публикация
```

После `wrangler deploy` в консоли появится URL воркера, например:
`https://leyla-telegram-notify.ваш-аккаунт.workers.dev`

### Шаг 3. Привязать форму к воркеру

Откройте `js/main.js`, найдите строку

```js
var TELEGRAM_ENDPOINT = '';
```

и вставьте URL воркера:

```js
var TELEGRAM_ENDPOINT = 'https://leyla-telegram-notify.ваш-аккаунт.workers.dev';
```

Готово — отправьте тестовую заявку, она придёт вам в Telegram.

> Пока URL не вписан, форма покажет подсказку и не будет ничего отправлять.
> Для строгости в `worker/wrangler.toml` можно заменить `ALLOWED_ORIGIN = "*"` на
> адрес вашего сайта (например `"https://itsalieva.github.io"`), потом снова `wrangler deploy`.

## Деплой сайта на GitHub Pages

1. Залейте папку в репозиторий на GitHub.
2. Settings → Pages → Source: **Deploy from a branch**, ветка `main`, папка `/ (root)`.
3. Через минуту сайт будет доступен по адресу `https://<ваш-логин>.github.io/<репозиторий>/`.

Папку `worker/` GitHub Pages просто проигнорирует — она нужна только для Cloudflare.

## Как менять контент

- **Тексты** — прямо в `index.html` (всё на русском, секции подписаны комментариями `<!-- ... -->`).
- **Фотографии** — замените файлы в папке `images/` (сохранив имена `hero.jpeg`, `about.jpg`, `approaches.jpg`) или поправьте пути в `index.html`.
- **Цены** — секция `<!-- PRICING -->` в `index.html`.
- **Контакты** (адрес, email, соцсети) — секция `<!-- CONTACTS / FORM -->`.

## Шрифты

Основной шрифт **TildaSans** подгружается с CDN Tilda, акцентные заголовки — системный **Georgia**. Если нужна полная независимость от Tilda CDN, замените ссылку на шрифт в `<head>` на любой Google-шрифт (например Manrope).
