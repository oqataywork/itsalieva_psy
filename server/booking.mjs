import { createServer } from 'node:http';
import booking from '../worker/telegram-notify.js';

const { BOT_TOKEN, CHAT_ID, PORT = '3000', ALLOWED_ORIGIN = 'https://leylapsy.com' } = process.env;
if (!BOT_TOKEN || !CHAT_ID) {
  throw new Error('Set BOT_TOKEN and CHAT_ID before starting the booking server.');
}

const endpoint = new URL('http://127.0.0.1:' + PORT + '/booking');
const maxBodyBytes = 16 * 1024;
const env = { BOT_TOKEN, CHAT_ID, ALLOWED_ORIGIN };

createServer({ requestTimeout: 15000 }, async (incoming, outgoing) => {
  outgoing.setHeader('Cache-Control', 'no-store');
  outgoing.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  if (incoming.url !== endpoint.pathname) {
    outgoing.writeHead(404).end();
    return;
  }

  try {
    const chunks = [];
    let bytes = 0;
    if (incoming.method === 'POST') {
      for await (const chunk of incoming) {
        bytes += chunk.length;
        if (bytes > maxBodyBytes) {
          outgoing.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
    }

    const request = new Request(endpoint, {
      method: incoming.method,
      headers: { 'Content-Type': incoming.headers['content-type'] || '' },
      body: incoming.method === 'POST' ? Buffer.concat(chunks) : undefined,
    });
    const result = await booking.fetch(request, env);
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    outgoing.end(await result.text());
  } catch {
    outgoing.writeHead(502, { 'Content-Type': 'application/json' });
    outgoing.end(JSON.stringify({ ok: false, error: 'booking unavailable' }));
  }
}).listen(Number(PORT), '127.0.0.1');
