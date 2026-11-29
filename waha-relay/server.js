"use strict";

const http = require("http");

const PORT = parseInt(process.env.PORT || "3100", 10);
const GAS_WEBAPP_URL = String(process.env.GAS_WEBAPP_URL || "").trim();
const GAS_WEBHOOK_SECRET = String(process.env.GAS_WEBHOOK_SECRET || "").trim();
const RELAY_SECRET = String(process.env.RELAY_SECRET || "").trim();
const PASSTHROUGH_WEBHOOK_URL = String(process.env.PASSTHROUGH_WEBHOOK_URL || "").trim();
const WAHA_BASE_URL = String(process.env.WAHA_BASE_URL || "").trim().replace(/\/+$/, "");
const WAHA_API_KEY = String(process.env.WAHA_API_KEY || "").trim();

const ALLOWED_SESSIONS = String(process.env.ALLOWED_SESSIONS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const DEBOUNCE_MIN_MS = parseInt(process.env.DEBOUNCE_MIN_MS || "20000", 10);
const DEBOUNCE_MAX_MS = parseInt(process.env.DEBOUNCE_MAX_MS || "35000", 10);
const MAX_WAIT_MS = parseInt(process.env.MAX_WAIT_MS || "45000", 10);
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB

/** @type {Map<string, { session: string, chatId: string, senderPhone: string, pushName: string, messages: string[], firstAt: number, timer: NodeJS.Timeout }>} */
const pendingBuffers = new Map();

function logInfo(msg, extra) {
  const ts = new Date().toISOString();
  if (extra !== undefined) {
    console.log(`[${ts}] [INFO] ${msg}`, extra);
  } else {
    console.log(`[${ts}] [INFO] ${msg}`);
  }
}

function logError(msg, err) {
  const ts = new Date().toISOString();
  console.error(`[${ts}] [ERROR] ${msg}`, err && err.message ? err.message : err);
}

function randomDebounceMs() {
  const min = Math.min(DEBOUNCE_MIN_MS, DEBOUNCE_MAX_MS);
  const max = Math.max(DEBOUNCE_MIN_MS, DEBOUNCE_MAX_MS);
  return min + Math.floor(Math.random() * (max - min + 1));
}

function normalizePhoneFromChatId(chatId) {
  return String(chatId || "").split("@")[0].replace(/[^0-9]/g, "");
}

async function resolveRealPhoneIfLid(session, chatId, payload) {
  if (!chatId.endsWith("@lid")) {
    return { resolvedChatId: chatId, senderPhone: normalizePhoneFromChatId(chatId) };
  }

  // 1. Cek apakah payload._data sudah menyertakan nomor HP asli
  const altJid =
    (payload._data && payload._data.key && payload._data.key.remoteJidAlt) ||
    (payload._data && payload._data.senderPn) ||
    "";
  if (altJid && !String(altJid).endsWith("@lid")) {
    const digits = normalizePhoneFromChatId(altJid);
    if (digits) {
      return { resolvedChatId: `${digits}@c.us`, senderPhone: digits };
    }
  }

  // 2. Query WAHA /api/{session}/lids/{lid}
  if (WAHA_BASE_URL && WAHA_API_KEY) {
    try {
      const url = `${WAHA_BASE_URL}/api/${encodeURIComponent(session)}/lids/${encodeURIComponent(chatId)}`;
      const res = await fetch(url, {
        method: "GET",
        headers: { "X-Api-Key": WAHA_API_KEY }
      });
      if (res.ok) {
        const data = await res.json();
        const pn = String((data && data.pn) || "").trim();
        const digits = normalizePhoneFromChatId(pn);
        if (digits) {
          logInfo(`Resolved LID ${chatId} -> ${digits}@c.us`);
          return { resolvedChatId: `${digits}@c.us`, senderPhone: digits };
        }
      } else {
        logError(`WAHA LID lookup HTTP ${res.status} untuk ${chatId}`);
      }
    } catch (err) {
      logError(`WAHA LID lookup gagal untuk ${chatId}`, err);
    }
  }

  return { resolvedChatId: chatId, senderPhone: normalizePhoneFromChatId(chatId) };
}

function isAllowedPrivateChat(payload) {
  if (!payload || payload.fromMe === true) return false;
  const chatId = String(payload.from || payload.chatId || "").trim();
  if (!chatId) return false;
  if (chatId.endsWith("@g.us")) return false;
  if (chatId === "status@broadcast") return false;
  if (chatId.endsWith("@newsletter")) return false;
  return true;
}

function extractMessageText(payload) {
  if (!payload) return "";
  if (typeof payload.body === "string" && payload.body.trim()) {
    return payload.body.trim();
  }
  if (payload._data && typeof payload._data.caption === "string" && payload._data.caption.trim()) {
    return payload._data.caption.trim();
  }
  return "";
}

async function forwardPassthrough(rawBody) {
  if (!PASSTHROUGH_WEBHOOK_URL) return;
  try {
    const res = await fetch(PASSTHROUGH_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rawBody,
      redirect: "follow"
    });
    if (!res.ok) {
      logError(`Passthrough HTTP ${res.status}`);
    }
  } catch (err) {
    logError("Passthrough forward failed", err);
  }
}

async function flushBufferToGas(bufferKey) {
  const entry = pendingBuffers.get(bufferKey);
  if (!entry) return;
  pendingBuffers.delete(bufferKey);

  if (!GAS_WEBAPP_URL) {
    logError("GAS_WEBAPP_URL belum disetel; pesan tidak diteruskan.", bufferKey);
    return;
  }

  const combinedText = entry.messages.join("\n").trim();
  if (!combinedText) return;

  const gasPayload = {
    action: "raditWaInbound",
    webhookSecret: GAS_WEBHOOK_SECRET,
    session: entry.session,
    chatId: entry.chatId,
    senderPhone: entry.senderPhone,
    pushName: entry.pushName,
    text: combinedText,
    messageCount: entry.messages.length,
    timestamp: new Date().toISOString()
  };

  try {
    logInfo(`Mengirim ${entry.messages.length} pesan tergabung dari ${entry.senderPhone} ke Code.gs`);
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gasPayload),
      redirect: "follow"
    });
    const textResp = await res.text();
    logInfo(`Respon Code.gs (${res.status}) untuk ${entry.senderPhone}: ${textResp.slice(0, 200)}`);
  } catch (err) {
    logError(`Gagal mengirim ke Code.gs untuk ${entry.senderPhone}`, err);
  }
}

async function enqueueMessage(session, payload) {
  const rawChatId = String(payload.from || payload.chatId || "").trim();
  const { resolvedChatId, senderPhone } = await resolveRealPhoneIfLid(session, rawChatId, payload);
  const pushName = String((payload._data && payload._data.notifyName) || payload.pushName || "").trim();
  const text = extractMessageText(payload);

  if (!senderPhone || !text) return;

  const bufferKey = `${session}:${resolvedChatId}`;
  const now = Date.now();
  let entry = pendingBuffers.get(bufferKey);

  if (!entry) {
    entry = {
      session,
      chatId: resolvedChatId,
      senderPhone,
      pushName,
      messages: [text],
      firstAt: now,
      timer: null
    };
    pendingBuffers.set(bufferKey, entry);
  } else {
    clearTimeout(entry.timer);
    entry.messages.push(text);
    if (pushName && !entry.pushName) entry.pushName = pushName;
  }

  const elapsed = now - entry.firstAt;
  const remainingMax = Math.max(1000, MAX_WAIT_MS - elapsed);
  const delayMs = Math.min(randomDebounceMs(), remainingMax);

  entry.timer = setTimeout(() => {
    flushBufferToGas(bufferKey);
  }, delayMs);

  logInfo(`Buffer [${bufferKey}] (${entry.messages.length} pesan), akan diproses dalam ${Math.round(delayMs / 1000)}s`);
}

function handleWebhook(req, res) {
  if (RELAY_SECRET) {
    const incomingSecret = String(req.headers["x-relay-secret"] || "").trim();
    if (incomingSecret !== RELAY_SECRET) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, message: "Unauthorized" }));
      return;
    }
  }

  let body = "";
  let totalBytes = 0;

  req.on("data", (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      res.writeHead(413, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, message: "Payload too large" }));
      req.destroy();
      return;
    }
    body += chunk.toString("utf8");
  });

  req.on("end", () => {
    // Balas 200 OK secepat mungkin agar WAHA tidak melakukan retry
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, status: "accepted" }));

    let parsed;
    try {
      parsed = JSON.parse(body || "{}");
    } catch (err) {
      logError("JSON webhook tidak valid", err);
      return;
    }

    const eventName = String(parsed.event || "").trim();
    const session = String(parsed.session || "default").trim();
    const payload = parsed.payload || {};

    // Jika session bukan milik R.A.D.I.T., teruskan langsung tanpa debounce (jika PASSTHROUGH_WEBHOOK_URL diisi)
    if (ALLOWED_SESSIONS.length > 0 && !ALLOWED_SESSIONS.includes(session)) {
      forwardPassthrough(body);
      return;
    }

    if (eventName !== "message" && eventName !== "message.any") {
      return;
    }

    if (!isAllowedPrivateChat(payload)) {
      return;
    }

    enqueueMessage(session, payload);
  });
}

const server = http.createServer((req, res) => {
  const reqPath = String(req.url || "/").split("?")[0];

  if (req.method === "GET" && reqPath === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        ok: true,
        service: "radit-waha-relay",
        activeBuffers: pendingBuffers.size,
        uptimeSec: Math.round(process.uptime())
      })
    );
    return;
  }

  if (req.method === "POST" && (reqPath === "/webhook" || reqPath === "/")) {
    handleWebhook(req, res);
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, message: "Not found" }));
});

server.listen(PORT, () => {
  logInfo(`R.A.D.I.T. WAHA Relay berjalan di port ${PORT}`);
  logInfo(
    `Debounce: ${DEBOUNCE_MIN_MS}ms - ${DEBOUNCE_MAX_MS}ms (max wait ${MAX_WAIT_MS}ms) | Sessions: ${
      ALLOWED_SESSIONS.length ? ALLOWED_SESSIONS.join(", ") : "ALL"
    }`
  );
});
