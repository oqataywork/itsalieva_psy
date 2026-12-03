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

Сайт размещён на GitHub Pages. Браузер отправляет заявку в Yandex API Gateway. Шлюз проверяет поля и подтверждает приём после записи в Yandex Message Queue. Триггер передаёт по одной заявке в функцию `booking-delivery`, которая вызывает действующий Telegram-обработчик. При ошибке доставки заявка возвращается в очередь. Срок хранения — 14 дней.

```
Форма → Yandex API Gateway → Message Queue → Cloud Functions → Cloudflare Worker → Telegram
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

Адрес Worker задаётся переменной `NOTIFICATION_URL` у функции доставки. Токен бота и ID чата хранятся в секретах Worker.

### Приём заявок в Яндекс Cloud

Ресурсы находятся в каталоге `leylapsy`. Конфигурация шлюза — `yandex/gateway.yaml`, код функции — `yandex/delivery/index.js`. При развёртывании шлюза подставьте URL очереди, ID каталога и ID сервисного аккаунта с ролью `ymq.writer`. Триггер `booking-to-telegram` читает очередь `bookings` по одному сообщению и удаляет его после успешного вызова функции. В журнал приложения записывается только ID сообщения.

В `action` формы `booking-form` указан адрес шлюза. Форма отправляет JSON на `POST /booking`. Шлюз возвращает HTTP 200 после записи в очередь и HTTP 400 при ошибке проверки полей.

### Приём заявок на своём сервере

На VPS с Node.js 24 запустите `node server/booking.mjs` из корня проекта через менеджер служб. Передайте службе секреты `BOT_TOKEN` и `CHAT_ID` действующего бота через окружение. Сервер слушает `127.0.0.1:3000` (порт задаёт `PORT`), принимает заявки на `/booking` и отправляет их в Telegram. Для отправки серверу нужен доступ к `api.telegram.org`.

Направьте DNS-запись `api.leylapsy.com` на VPS. Для HTTPS можно использовать Caddy с такой настройкой

```caddyfile
api.leylapsy.com {
    reverse_proxy 127.0.0.1:3000
}
```

Для проверки отправьте пустой POST. Приложение должно вернуть HTTP 422 и разрешить источник `https://leylapsy.com`. Эта проверка не создаёт заявку.

```sh
curl -i -H 'Origin: https://leylapsy.com' -d '' https://api.leylapsy.com/booking
```

При переходе на VPS укажите `https://api.leylapsy.com/booking` в атрибуте `action` формы. В этом варианте сервер отправляет заявку в Telegram напрямую.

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
