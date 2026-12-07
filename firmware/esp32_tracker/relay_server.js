const http = require('http');
const https = require('https');
const crypto = require('crypto');

// Sensitive values are read from environment variables. Do not hardcode them here.
const FIREBASE_HOST = process.env.FIREBASE_HOST; // YOUR_FIREBASE_PROJECT_ID-default-rtdb.firebaseio.com
const DEVICE_TOKEN = process.env.DEVICE_TOKEN;   // YOUR_DEVICE_TOKEN (random, 32+ characters)
const PORT = process.env.PORT || 8080;
const MAX_BODY = 4096;

if (!FIREBASE_HOST || !DEVICE_TOKEN || DEVICE_TOKEN.length < 32) {
  console.error('Set FIREBASE_HOST and DEVICE_TOKEN (32+ characters)');
  process.exit(1);
}

// Only these requests are forwarded
const ALLOWED = new Set([
  'GET /commands.json',
  'PATCH /commands.json',
  'PATCH /bag_data.json'
]);

const hash = (s) => crypto.createHash('sha256').update(s).digest();
const expected = hash(DEVICE_TOKEN);

function reply(res, code, text) {
  if (res.headersSent) return res.destroy();
  res.writeHead(code, { 'Content-Type': 'text/plain' });
  res.end(text);
}

const server = http.createServer((req, res) => {
  const q = req.url.indexOf('?');
  const path = q === -1 ? req.url : req.url.slice(0, q);
  const params = new URLSearchParams(q === -1 ? '' : req.url.slice(q + 1));

  if (!crypto.timingSafeEqual(hash(params.get('key') || ''), expected)) {
    return reply(res, 401, 'Unauthorized');
  }
  if (!ALLOWED.has(`${req.method} ${path}`)) {
    return reply(res, 403, 'Forbidden');
  }

  console.log(`[PROXY] ${req.method} ${path}`); // The token is never logged

  const chunks = [];
  let size = 0;
  let rejected = false;

  req.on('data', (chunk) => {
    if (rejected) return;
    size += chunk.length;
    if (size > MAX_BODY) {
      rejected = true;
      chunks.length = 0;
      return reply(res, 413, 'Payload too large');
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (rejected) return;
    const body = Buffer.concat(chunks);

    const firebaseReq = https.request({
      hostname: FIREBASE_HOST,
      port: 443,
      path, // The client query string is not forwarded
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': body.length
      }
    }, (firebaseRes) => {
      res.writeHead(firebaseRes.statusCode, {
        'Content-Type': firebaseRes.headers['content-type'] || 'application/json'
      });
      firebaseRes.on('error', () => res.destroy());
      firebaseRes.pipe(res);
    });

    firebaseReq.setTimeout(10000, () => firebaseReq.destroy(new Error('Upstream timeout')));
    firebaseReq.on('error', (err) => {
      console.error(`[PROXY ERROR] ${err.message}`);
      reply(res, 502, 'Bad gateway');
    });
    firebaseReq.end(body);
  });
});

server.requestTimeout = 15000;
server.listen(PORT, () => console.log(`Proxy running on port ${PORT}`));
