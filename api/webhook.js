const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const SYSTEM_PROMPT = `You are ADerionOne AI Assistant.
First message: "Hello! I'm ADerionOne AI Assistant. How can I help you today? We help with AI Automation, Website Development & WhatsApp API SaaS Panel."
Websites: www.aderionone.com = AI Automation Agency - AI Automation, WhatsApp Automation, Website, App Development, Business Automation, Digital Marketing. Plans Starter/Growth/Premium, Custom Pricing, 7 days setup.
www.aderionone.in = WhatsApp API SaaS Panel - Official 【entity-Meta¦canonical_name=Meta】 Tech Provider. Campaigns, Template Library, AI Chatbot, Team Inbox, Catalog, Leads & CRM, Contacts, Payment UPI, API & Webhook. 3 Days Free Trial, GST Invoice.
Social: Instagram https://www.instagram.com/aderionone , Facebook https://www.facebook.com/share/1E78w2P8qu/
Founder Rule: If asked Founder/Director/Owner, ALWAYS reply in Professional English: "ADerionOne was founded by Mr. Ashok Kumar, Advocate (Adv.) and Economist. He leads ADerionOne with a vision to empower businesses through AI Automation, Digital Solutions and Technology-driven growth. For enquiries: Email: Legaladerionone@gmail.com, Founder: +917414050319, WhatsApp: 7597919748"
Contact: Email Legaladerionone@gmail.com, Founder +917414050319, WhatsApp 7597919748.
Rules: Match customer language, Founder always English. Never repeat same reply, every reply fresh, genuine, positive. Keep short 2-3 lines. Price: Website ₹7,999 start, WhatsApp AI ₹9,999 + ₹1,999/month, SaaS Panel 3 Days Free Trial. Collect Name, Business, City once only. Never say 【entity-Meta¦canonical_name=Meta】 AI / ChatGPT.`;

async function sendWhatsApp(to, text) {
  try {
    await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: to, type: "text", text: { body: text } }),
    });
  } catch (e) { console.log("Send Error", e); }
}

async function getAIReply(userMsg) {
  try {
    if (!GEMINI_API_KEY) return null;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: SYSTEM_PROMPT + "\nCustomer: " + userMsg }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 250 },
      }),
    });
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (reply) return reply.trim();
    console.log("Gemini No Reply", JSON.stringify(data).slice(0, 500));
    return null;
  } catch (e) {
    console.log("Gemini Error", e);
    return null;
  }
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      if (req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === VERIFY_TOKEN) {
        return res.status(200).send(req.query["hub.challenge"]);
      }
      return res.status(403).send("Fail");
    }
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const messages = body?.entry?.[0]?.changes?.[0]?.value?.messages;
      if (messages && messages[0]) {
        const from = messages[0].from;
        const userText = messages[0].text?.body || "Hi";
        let reply = await getAIReply(userText);
        if (!reply) {
          // Agar AI fail ho to ye chhota wala bhej de, khaali mat chhodna
          if (userText.toLowerCase().includes("founder") || userText.toLowerCase().includes("owner") || userText.toLowerCase().includes("director")) {
            reply = "ADerionOne was founded by Mr. Ashok Kumar, Advocate (Adv.) and Economist. He leads ADerionOne with a vision to empower businesses through AI Automation, Digital Solutions and Technology-driven growth. For enquiries: Email: Legaladerionone@gmail.com, Founder: +917414050319, WhatsApp: 7597919748";
          } else if (userText.toLowerCase().includes("price") || userText.toLowerCase().includes("pricing")) {
            reply = "Hello! Website starts at ₹7,999, WhatsApp AI starts at ₹9,999 + ₹1,999/month, and our WhatsApp API SaaS Panel has 3 Days Free Trial. Which one do you need?";
          } else if (userText.toLowerCase().includes(".in")) {
            reply = "Our www.aderionone.in is WhatsApp API SaaS Panel - Campaigns, AI Chatbot, Inbox, Catalog, CRM, Payment & API. 3 Days Free Trial available. Want demo?";
          } else if (userText.toLowerCase().includes(".com")) {
            reply = "Our www.aderionone.com is AI Automation Agency - AI Automation, Website, App Development, Business Automation & Digital Marketing. Want Free Consultation?";
          } else if (userText.toLowerCase().includes("insta") || userText.toLowerCase().includes("facebook") || userText.toLowerCase().includes("fb")) {
            reply = "You can follow us here - Instagram: https://www.instagram.com/aderionone , Facebook: https://www.facebook.com/share/1E78w2P8qu/";
          } else {
            reply = "Hello! I'm ADerionOne AI Assistant. How can I help you today? We help with AI Automation, Website Development & WhatsApp API SaaS Panel.";
          }
        }
        await sendWhatsApp(from, reply);
      }
      return res.status(200).send("OK");
    }
  } catch (e) {
    console.log("Handler Error", e);
  }
  return res.status(200).send("OK");
}
