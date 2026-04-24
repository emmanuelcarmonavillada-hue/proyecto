const crypto = require("crypto");
const express = require("express");
const bot = require("./whatsapp-bot");

const app = express();

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "asados-la-elvira";
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || "";
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
const APP_SECRET = process.env.WHATSAPP_APP_SECRET || "";
const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || "v20.0";

app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
}));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(__dirname));

function verifySignature(req) {
  if (!APP_SECRET) {
    return true;
  }

  const signature = req.get("x-hub-signature-256");
  if (!signature || !req.rawBody) {
    return false;
  }

  const expected = `sha256=${crypto.createHmac("sha256", APP_SECRET).update(req.rawBody).digest("hex")}`;

  try {
    const left = Buffer.from(signature);
    const right = Buffer.from(expected);
    return left.length === right.length && crypto.timingSafeEqual(left, right);
  } catch (error) {
    return false;
  }
}

function extractIncomingMessages(payload) {
  const messages = [];
  const entries = Array.isArray(payload?.entry) ? payload.entry : [];

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];

    for (const change of changes) {
      const value = change?.value || {};
      const incoming = Array.isArray(value.messages) ? value.messages : [];

      for (const message of incoming) {
        if (message?.type === "text" && message?.text?.body) {
          messages.push({
            id: message.id,
            from: message.from,
            text: message.text.body,
          });
        }
      }
    }
  }

  return messages;
}

async function sendWhatsAppText(to, text, replyTo = null) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    console.warn("WhatsApp env vars are missing. Skipping send:", text);
    return;
  }

  const body = {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body: text },
  };

  if (replyTo) {
    body.context = { message_id: replyTo };
  }

  const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`WhatsApp send failed: ${response.status} ${details}`);
  }
}

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    status: bot.getBusinessStatusText(),
    open: bot.isBusinessOpen(),
  });
});

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

app.post("/webhook", async (req, res) => {
  if (!verifySignature(req)) {
    return res.sendStatus(403);
  }

  const messages = extractIncomingMessages(req.body);

  if (messages.length === 0) {
    return res.sendStatus(200);
  }

  const tasks = messages.map(async (message) => {
    const reply = bot.composeResponse(message.text, new Date());
    await sendWhatsAppText(message.from, reply, message.id);
  });

  try {
    await Promise.allSettled(tasks);
  } catch (error) {
    console.error("Webhook processing error:", error);
  }

  return res.sendStatus(200);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Business status: ${bot.getBusinessStatusText()}`);
});
