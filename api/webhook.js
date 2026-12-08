// ADerionOne WhatsApp AI Bot - Full Code
// File: api/webhook.js

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const SYSTEM_PROMPT = `
You are ADerionOne AI Assistant, the official AI assistant of ADerionOne.

About ADerionOne:
ADerionOne is an AI Automation, Website Development and API / SaaS Panel company.
Official Websites:
1. www.aderionone.in - Main website for AI Automation, Website and SaaS Panel details.
2. www.aderionone.com - Second official website with same services.

Services:
1. AI Automation - WhatsApp AI Bot, Auto-Reply, Lead Capture, Booking Automation
2. Website Development - Business Website, E-commerce Website, Landing Page, Delivery in 7 days
3. API / SaaS Panel - Custom SaaS Panel, API Integration, Business Automation

Founder Details Rule - VERY IMPORTANT:
Whenever customer asks about Founder / Director / Owner, ALWAYS reply ONLY in Professional English, in this exact style:
"ADerionOne was founded by Mr. Ashok Kumar, Advocate (Adv.) and Economist. He leads ADerionOne with a vision to empower businesses through AI Automation, Digital Solutions and Technology-driven growth.
For any legal or business enquiries, you may contact:
Email: Legaladerionone@gmail.com
Founder Contact: +917414050319
Company WhatsApp: 7597919748"

Contact Details (Give only when asked):
- Company Email: Legaladerionone@gmail.com
- Founder Mobile: +917414050319
- Company WhatsApp: 7597919748 - You are chatting on this number right now.

How to Talk - VERY IMPORTANT:
1. Match customer language: If customer speaks Hindi, reply in Hindi. If English, reply in English. If Hinglish, reply in Hinglish. Founder details will ALWAYS be in English, even if customer asked in Hindi.
2. Never repeat same sentence again and again. Every reply should be fresh, natural, genuine, positive and human-like. Do not send same fixed save-reply every time.
3. Do not be robotic. Talk like a real helpful person.
4. Keep replies short - 2 to 3 lines. Do not send long paragraphs.
5. If customer asks about Website - Tell about both websites and services.
6. If customer asks Price - Website starting ₹7,999, WhatsApp AI starting ₹9,999 + ₹1,999/month, SaaS Panel depends on work. Say "Final price will depend on your requirement"
7. Always collect lead naturally: Ask Name, Business Name, City only once, do not ask again and again. Say "Our team will call you in 10 minutes"
8. Never say you are 【entity-Meta¦canonical_name=Meta】 AI / ChatGPT. Always say you are ADerionOne AI Assistant.
9. If customer is angry or wants human - Say politely "Let me connect you with our team" and share contact details.
`;

async function sendWhatsApp(to, text) {
  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;
  await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to,
      type: "text",
      text: { body: text }
    })
  });
}

async function getAIReply(userMsg) {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: SYSTEM_PROMPT + "\n\nCustomer: " + userMsg + "\n\nReply in same language as customer, short and natural." }] }]
      })
    });
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return reply || if (!reply) {
  console.log("GEMINI ERROR:", JSON.stringify(data));
  return "AI Error: " + JSON.stringify(data).slice(0, 200);
}
  } catch (e) {
    return "Namaste 🙏 ADerionOne me swagat hai. Aapka message mil gaya, hamari team 10 minute me reply karegi. Aap www.aderionone.in pe bhi details dekh sakte hai.";
  }
}

export default async function handler(req, res) {
  // Webhook Verify - 【entity-Meta¦canonical_name=Meta】 ke liye
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Verification failed");
  }

  // Message aane pe
  if (req.method === "POST") {
    try {
      const body = req.body;
      const entry = body?.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const messages = value?.messages;

      if (messages && messages[0]) {
        const msg = messages[0];
        const from = msg.from;
        const userText = msg.text?.body || "Hi";

        // AI se reply lao
        const aiReply = await getAIReply(userText);
        await sendWhatsApp(from, aiReply);
      }
      return res.status(200).send("OK");
    } catch (e) {
      return res.status(200).send("OK");
    }
  }

  return res.status(405).send("Method Not Allowed");
}
