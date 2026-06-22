// api/analyze.js — دالة خادم تحلل كلام العميل عبر Gemini
// المفتاح يبقى سريًا في متغيرات بيئة Vercel ولا يظهر في الموقع إطلاقًا.

export default async function handler(req, res) {
  // السماح فقط بطلبات POST
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'لم يتم ضبط مفتاح Gemini في إعدادات الخادم.' });
    return;
  }

  try {
    // قراءة الجسم بشكل آمن (قد يصل كنص أو ككائن حسب البيئة)
    let body = req.body;
    if (!body || typeof body === 'string') {
      try {
        body = body ? JSON.parse(body) : {};
      } catch {
        body = {};
      }
    }
    const { objection, childName, currentWinner, age } = body || {};

    if (!objection || objection.trim().length < 10) {
      res.status(400).json({ error: 'النص قصير جدًا للتحليل.' });
      return;
    }

    const systemPrompt =
`أنت مساعد قانوني متخصص في قضايا الحضانة وفق نظام الأحوال الشخصية السعودي.
سيعرض عليك أحد الوالدين أسبابه لعدم اقتناعه بأن مصلحة المحضون تتحقق مع الحاضن الذي رجّحه النظام.
حلّل كلامه باختصار ووضوح وبلغة عربية مهنية، ولا تتجاوز 180 كلمة، ووفق هذا الهيكل:
1. تلخيص المصالح التي ذكرها (تعليمية/صحية/نفسية/استقرار سكن/غير ذلك).
2. مدى قوتها قانونيًا كمسوّغ لعدول المحكمة عن الترتيب النظامي وفق معيار «مصلحة المحضون».
3. الأدلة التي ينبغي عليه تجهيزها لإثبات كل مصلحة (تقارير، شهود، مستندات).
4. تنبيه ختامي بأن التحليل استرشادي وأن القرار النهائي للمحكمة، مع نصحه بعرض حالته على محامٍ مختص.
لا تَعِد بنتيجة مضمونة، ولا تُفتِ بحكم قطعي، وكن موضوعيًا.`;

    const userPrompt =
`بيانات الحالة:
- اسم المحضون: ${childName || 'غير مذكور'}
- العمر: ${age || 'غير مذكور'} سنة هجرية
- الحاضن الذي رجّحه النظام: ${currentWinner || 'غير مذكور'}

نص الوالد:
"${objection}"`;

    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const gemRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!gemRes.ok) {
      const errText = await gemRes.text();
      res.status(502).json({ error: 'تعذّر الاتصال بخدمة التحليل.', detail: errText.slice(0, 300) });
      return;
    }

    const data = await gemRes.json();
    const cand = data?.candidates?.[0];
    const analysis = cand?.content?.parts?.map(p => p.text).filter(Boolean).join('').trim();

    if (!analysis) {
      const reason = cand?.finishReason || 'UNKNOWN';
      res.status(200).json({
        analysis: 'تعذّر إنتاج تحليل كافٍ هذه المرة. حاول كتابة أسبابك بتفصيل أوضح (المصالح التعليمية أو الصحية أو الاستقرار)، أو تواصل مع المحامي مباشرة.',
        note: 'finish: ' + reason,
      });
      return;
    }

    res.status(200).json({ analysis });
  } catch (e) {
    res.status(500).json({ error: 'حدث خطأ غير متوقع أثناء التحليل.', detail: String(e).slice(0, 300) });
  }
}
