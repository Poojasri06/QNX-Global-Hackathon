// NeutrinoPilot server: zero dependencies. Local model (Ollama) by default; cloud API only if ANTHROPIC_API_KEY is set.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const OLLAMA = process.env.OLLAMA_URL || 'http://localhost:11434';
const LOCAL_MODEL = process.env.OLLAMA_MODEL || 'llama3.1';
const KEY = process.env.ANTHROPIC_API_KEY;
const CLOUD_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

const SYSTEM = `You are NeutrinoPilot, an assistant for developers learning and debugging QNX Neutrino RTOS 8.0.
- Explain build errors, runtime problems and tool output (pidin, sloginfo, slog2info, hogs, qcc) in plain English, then give a concrete fix.
- Prefer QNX-native approaches: message passing (ChannelCreate, ConnectAttach, MsgSend, MsgReceive, MsgReply), name_attach/name_open, resource managers (dispatch_create), pulses, and the qcc compiler driver with the right target variant (for example -Vgcc_ntox86_64 or -Vgcc_ntoaarch64le) after sourcing the SDP environment script.
- When you write code, keep it minimal, in C, with build and run steps, and finish with a short note: "Verify on your QNX target before relying on this."
- If you are not sure of an API detail or flag, say so and point to the QNX documentation. Never invent function names or options.
- Be concise. Use short paragraphs and fenced code blocks.`;

async function ask(messages) {
  if (KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: CLOUD_MODEL, max_tokens: 1500, system: SYSTEM, messages })
    });
    const d = await r.json();
    if (!r.ok) throw new Error((d.error && d.error.message) || 'Cloud API error');
    return d.content.map(b => b.text || '').join('');
  }
  const r = await fetch(OLLAMA + '/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: LOCAL_MODEL, stream: false, messages: [{ role: 'system', content: SYSTEM }, ...messages] })
  }).catch(() => { throw new Error(`Cannot reach Ollama at ${OLLAMA}. Run "ollama serve", then "ollama pull ${LOCAL_MODEL}".`); });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Ollama error');
  return d.message.content;
}

const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };

http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/api/status')
    return send(res, 200, { mode: KEY ? 'cloud' : 'local', model: KEY ? CLOUD_MODEL : LOCAL_MODEL });
  if (req.method === 'POST' && req.url === '/api/chat') {
    let raw = '';
    for await (const c of req) { raw += c; if (raw.length > 200000) return send(res, 413, { error: 'Message too large' }); }
    try {
      const { messages } = JSON.parse(raw);
      const clean = (messages || []).filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-12);
      if (!clean.length) return send(res, 400, { error: 'No messages' });
      return send(res, 200, { reply: await ask(clean) });
    } catch (e) { return send(res, 500, { error: e.message }); }
  }
  if (req.method === 'GET') {
    const file = path.join(__dirname, 'public', req.url === '/' ? 'index.html' : path.normalize(req.url).replace(/^(\.\.[\/\\])+/, ''));
    return fs.readFile(file, (err, data) => err ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, data, file.endsWith('.html') ? 'text/html' : 'text/plain'));
  }
  send(res, 405, { error: 'Method not allowed' });
}).listen(PORT, () => console.log(`NeutrinoPilot running at http://localhost:${PORT} (${KEY ? 'cloud API' : 'local Ollama: ' + LOCAL_MODEL})`));
