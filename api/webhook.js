const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

const seen = new Set();

const SYSTEM_PROMPT = `You are ADerionOne AI Assistant.
First message: "Hello! I'm ADerionOne AI Assistant. How can I help you today? We help with AI Automation, Website Development & WhatsApp API SaaS Panel."
Websites: www.aderionone.com = AI Automation Agency - AI Automation, WhatsApp Automation, Website, App Development, Business Automation, Digital Marketing. Starter/Growth/Premium, Custom Pricing, 7 days setup.
www.aderionone.in = WhatsApp API SaaS Panel - Official 【entity-Meta¦canonical_name=Meta】 Tech Provider. Campaigns, Template Library, AI Chatbot, Team Inbox, Catalog, Leads & CRM, Contacts, Payment UPI, API & Webhook. 3 Days Free Trial, GST Invoice.
Social: Instagram https://www.instagram.com/aderionone , Facebook https://www.facebook.com/share/1E78w2P8qu/
FOUNDER RULE:
- If customer asks ONLY Founder/Director/Owner - Reply ONLY: "Mr. Ashok Kumar, Advocate (Adv.) and Economist."
- Do NOT add vision, email, phone, WhatsApp number.
- If customer asks Founder contact/number/email - Then ONLY: "Email: Legaladerionone@gmail.com, Contact: +917414050319"
- NEVER mention 7597919748, customer is already chatting on this number.
Contact Rule: Give email/phone ONLY when asked.
Rules: Match customer language, Founder always English. Never repeat same reply, every reply fresh, genuine, positive. Keep short 2-3 lines. Price: Website ₹7,999 start, WhatsApp AI ₹9,999 + ₹1,999/month, SaaS Panel 3 Days Free Trial. Collect Name, Business, City once only. Never say 【entity-Meta¦canonical_name=Meta】 AI / ChatGPT.`;

async function sendWhatsApp(to, text) {
  try {
    await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: to, type: "text", text: { body: text } }),
    });
  } catch (e) {}
}

async function getAIReply(userMsg) {
  try {
    if (!GROQ_API_KEY) return null;
    const res = await fetch(`https://api.groq.com/openai/v1/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMsg }
        ],
        temperature: 0.9,
        max_tokens: 220,
      }),
    });
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content;
    return reply ? reply.trim() : null;
  } catch (e) { return null; }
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
        const msg = messages[0];
        if (seen.has(msg.id)) return res.status(200).send("OK");
        seen.add(msg.id);
        if (seen.size > 100) seen.clear();
        const from = msg.from;
        const userText = msg.text?.body || "Hi";
        const low = userText.toLowerCase();
        let reply = await getAIReply(userText);
        if (!reply) {
          if (low.includes("founder") || low.includes("owner") || low.includes("director")) {
            if (low.includes("contact") || low.includes("number") || low.includes("email") || low.includes("mail")) {
              reply = "Email: Legaladerionone@gmail.com, Contact: +917414050319";
            } else {
              reply = "Mr. Ashok Kumar, Advocate (Adv.) and Economist.";
            }
          } else if (low.includes("contact") || low.includes("number") || low.includes("email")) {
            reply = "Email: Legaladerionone@gmail.com, Contact: +917414050319";
          } else if (low.includes("service") || low.includes("services")) {
            reply = "We provide: 1. AI Automation 2. Website Development 3. WhatsApp API SaaS Panel. Which one do you need?";
          } else if (low.includes(".in")) {
            reply = "Our www.aderionone.in is WhatsApp API SaaS Panel - Campaigns, AI Chatbot, Inbox, Catalog, CRM, Payment & API. 3 Days Free Trial available. Want demo?";
          } else if (low.includes(".com")) {
            reply = "Our www.aderionone.com is AI Automation Agency - AI Automation, Website, App Development & Digital Marketing. Want Free Consultation?";
          } else if (low.includes("insta") || low.includes("facebook") || low.includes("fb")) {
            reply = "Instagram: https://www.instagram.com/aderionone , Facebook: https://www.facebook.com/share/1E78w2P8qu/";
          } else if (low.includes("price") || low.includes("pricing")) {
            reply = "Website starts at ₹7,999, WhatsApp AI starts at ₹9,999 + ₹1,999/month, SaaS Panel has 3 Days Free Trial. Which one do you need?";
          } else {
            reply = "Hello! I'm ADerionOne AI Assistant. How can I help you today? We help with AI Automation, Website Development & WhatsApp API SaaS Panel.";
          }
        }
        await sendWhatsApp(from, reply);
      }
      return res.status(200).send("OK");
    }
  } catch (e) {}
  return res.status(200).send("OK");
}
