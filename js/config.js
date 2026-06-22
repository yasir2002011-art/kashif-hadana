/* ============================================================
   config.js — إعدادات عامة قابلة للتعديل بسهولة
   ============================================================ */

const CONFIG = {
  // اسم المحامي (يظهر على الأزرار)
  LAWYER_NAME: 'المحامي فايز العاسمي',

  // رقم واتساب المحامي (صيغة دولية بدون + أو مسافات أو أصفار بادئة)
  LAWYER_WHATSAPP: '966539018886',

  // الرسالة الافتتاحية الجاهزة عند فتح واتساب
  WHATSAPP_GREETING: 'السلام عليكم، جيتك من كاشف مستحق الحضانة',

  // رابط حساب المحامي في تيك توك
  TIKTOK_URL: 'https://vt.tiktok.com/ZSC1FwLer/',

  // رابط نموذج الشكاوى والمقترحات (Google Form)
  FEEDBACK_FORM: 'https://docs.google.com/forms/d/e/1FAIpQLScO-SbMIek7AJXtPp5p5AfamJUo6ecxNSvVBkrSixNYDB9nhw/viewform',

  // فيديو طريقة التصويت في هاكاثون قبيلة
  VOTING_VIDEO: 'media/voting-guide.mp4',
  VOTING_POSTER: 'media/voting-poster.jpg',

  // مسار دالة تحليل الذكاء الاصطناعي على Vercel
  ANALYZE_ENDPOINT: '/api/analyze',

  // مسار دالة العداد على Vercel
  COUNTER_ENDPOINT: '/api/counter',
};

/** يبني رابط واتساب مع رسالة جاهزة (مع إمكانية إضافة سياق) */
function waLink(extra = '') {
  const msg = CONFIG.WHATSAPP_GREETING + (extra ? '\n\n' + extra : '');
  return `https://wa.me/${CONFIG.LAWYER_WHATSAPP}?text=${encodeURIComponent(msg)}`;
}
