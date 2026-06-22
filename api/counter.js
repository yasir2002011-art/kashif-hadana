// api/counter.js — عداد مستخدمين حقيقي مشترك
// يعتمد على Upstash Redis عبر REST (طبقة مجانية)، ويبقى سرّ الاتصال في متغيرات بيئة Vercel.
//
// متغيرات البيئة المطلوبة (تُضبط في Vercel):
//   UPSTASH_REDIS_REST_URL
//   UPSTASH_REDIS_REST_TOKEN
//
// السلوك:
//   POST  → يزيد العداد بمقدار 1 ويرجع القيمة الجديدة (يُستدعى مرة لكل جلسة)
//   GET   → يرجع القيمة الحالية فقط دون زيادة

export default async function handler(req, res) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  // إن لم تُضبط الإعدادات بعد، نرجع قيمة آمنة بدل تعطّل الموقع
  if (!url || !token) {
    res.status(200).json({ count: null, note: 'العداد غير مُفعّل بعد.' });
    return;
  }

  const key = 'kashif_visits';
  const cmd = req.method === 'POST' ? `incr/${key}` : `get/${key}`;

  try {
    const r = await fetch(`${url}/${cmd}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await r.json();
    const count = Number(data.result) || 0;
    res.status(200).json({ count });
  } catch (e) {
    res.status(200).json({ count: null, note: 'تعذّر قراءة العداد.' });
  }
}
