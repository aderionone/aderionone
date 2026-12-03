// ADerionOne - WhatsApp AI Bot Webhook - Vercel Serverless Function
// File location in GitHub repo: api/webhook.js
// Webhook URL in Meta Dashboard: https://www.aderionone.in/api/webhook
// Vercel Env Vars needed: WHATSAPP_TOKEN, PHONE_NUMBER_ID, VERIFY_TOKEN

const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'aderionone-verify-75979';
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || '';
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID || '';

async function sendWhatsApp(to, text) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    console.log('Missing WHATSAPP_TOKEN or PHONE_NUMBER_ID');
    return;
  }
  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: to, type: 'text', text: { body: text } })
  });
  const data = await res.text();
  console.log('Send result:', data);
}

function makeAIReply(name, msg) {
  const m = (msg || '').toLowerCase();
  const n = name ? name.split(' ')[0] : 'there';
  if (m.includes('hi') || m.includes('hello') || m.includes('hey') || m.includes('namaste')) {
    return `Hi ${n}, Welcome to ADerionOne. How can I help you today? You can ask about SaaS Panel Pricing, Demo, or Support.`;
  }
  if (m.includes('price') || m.includes('pricing') || m.includes('cost') || m.includes('rate') || m.includes('kitne')) {
    return `Hi ${n}, Our SaaS Panel Pricing is: Starter Rs 599 / Month, Growth Rs 999 / Month, Scale Rs 1999 / Month. Which plan would you like? Reply with 1 for Starter, 2 for Growth, 3 for Scale.`;
  }
  if (m.includes('demo') || m.includes('trial') || m.includes('free')) {
    return `Hi ${n}, Yes! We offer 3 Days Free Trial. Please share your Business Name and we will activate your demo panel. Or visit www.aderionone.in and click Start Free Trial.`;
  }
  if (m.includes('human') || m.includes('agent') || m.includes('person') || m.includes('call') || m.includes('support')) {
    return `Hi ${n}, Connecting you to our team. Our team will reply to you shortly on this same WhatsApp. You can also call us at +91 75979 19748.`;
  }
  if (m.includes('payment') || m.includes('pay') || m.includes('upi')) {
    return `Hi ${n}, You can pay via UPI: 7414050319@axl. After payment, please share your UTR and screenshot here. Our team will verify and activate your panel.`;
  }
  if (m.includes('thank')) {
    return `You're welcome ${n}! Anything else? Type Pricing, Demo, or Support.`;
  }
  return `Hi ${n}, Thanks for your message: "${msg}". I can help you with Pricing, Demo, or Support. Please type one of these words, or type HUMAN to talk to our team.`;
}

export default async function handler(req, res) {
  // 1. Meta Verification - GET
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('Webhook Verified');
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Verification Failed');
  }

  // 2. Incoming Message - POST
  if (req.method === 'POST') {
    try {
      const body = req.body;
      const entry = body?.entry?.[0];
      const change = entry?.changes?.[0];
      const value = change?.value;
      const messages = value?.messages;
      if (messages && messages.length > 0) {
        for (const msg of messages) {
          const from = msg.from;
          const text = msg.text?.body || '';
          const contact = value?.contacts?.[0];
          const name = contact?.profile?.name || '';
          console.log('Incoming from', from, name, text);
          const reply = makeAIReply(name, text);
          await sendWhatsApp(from, reply);
        }
      }
      return res.status(200).send('EVENT_RECEIVED');
    } catch (e) {
      console.error(e);
      return res.status(200).send('EVENT_RECEIVED');
    }
  }
  return res.status(405).send('Method Not Allowed');
}
