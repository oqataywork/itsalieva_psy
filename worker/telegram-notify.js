/**
 * Cloudflare Worker — посредник между формой сайта и Telegram.
 *
 * Зачем: токен бота нельзя класть в код сайта (его увидит любой посетитель).
 * Воркер хранит токен как секрет у себя и сам отправляет сообщение в Telegram.
 *
 * Секреты (задаются командой `wrangler secret put ...`, НЕ в этом файле):
 *   BOT_TOKEN — токен бота от @BotFather
 *   CHAT_ID   — id чата/пользователя, куда слать заявки
 *
 * Переменная (можно задать в wrangler.toml):
 *   ALLOWED_ORIGIN — домен вашего сайта, напр. "https://itsalieva.github.io".
 *                    "*" = разрешить отовсюду (проще, но менее строго).
 */

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Префлайт-запрос браузера
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method not allowed' }, 405, cors);
    }

    // Разбор тела (JSON или обычная форма)
    let data;
    try {
      const ct = request.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        data = await request.json();
      } else {
        const fd = await request.formData();
        data = Object.fromEntries(fd);
      }
    } catch {
      return json({ ok: false, error: 'bad request' }, 400, cors);
    }

    // Ловушка для спама: бот заполнит скрытое поле — молча игнорируем
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return json({ ok: false, error: 'bad request' }, 400, cors);
    }
    if (data._gotcha) {
      return json({ ok: true }, 200, cors);
    }

    const name = String(data.name || '').trim().slice(0, 200);
    const phone = String(data.phone || '').trim().slice(0, 100);
    let telegram = String(data.telegram || '').trim().slice(0, 100);

    // Нормализуем ник Telegram: добавляем @, если его нет;
    // из ссылки вида t.me/username вытаскиваем сам ник
    if (telegram) {
      const linkMatch = telegram.match(/t\.me\/(@?[A-Za-z0-9_]+)/i);
      if (linkMatch) telegram = linkMatch[1];
      telegram = '@' + telegram.replace(/^@+/, '');
    }

    // Имя, телефон и Telegram обязательны
    if (!name || !phone || !telegram) {
      return json({ ok: false, error: 'name, phone and telegram required' }, 422, cors);
    }

    if (!env.BOT_TOKEN || !env.CHAT_ID) {
      return json({ ok: false, error: 'worker not configured' }, 500, cors);
    }

    const format = String(data.format || '').trim().slice(0, 120);

    const text =
      '🔔 Новая заявка с сайта\n\n' +
      '👤 Имя: ' + name +
      (phone ? '\n📞 Телефон: ' + phone : '') +
      (telegram ? '\n✈️ Telegram: ' + telegram : '') +
      (format ? '\n🗂 Формат: ' + format : '');

    // Отправляем в Telegram (без parse_mode — текст уходит как есть, без риска поломки разметки)
    const tgResp = await fetch(
      'https://api.telegram.org/bot' + env.BOT_TOKEN + '/sendMessage',
      {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.CHAT_ID,
          text: text,
          disable_web_page_preview: true,
        }),
      }
    );

    if (!tgResp.ok) {
      let description = '';
      try {
        const tgBody = await tgResp.json();
        description = tgBody.description || '';
      } catch { /* ignore */ }
      return json({ ok: false, error: 'telegram error', description: description }, 502, cors);
    }

    return json({ ok: true }, 200, cors);

    function json(obj, statusCode, headers) {
      return new Response(JSON.stringify(obj), {
        status: statusCode,
        headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      });
    }
  },
};
