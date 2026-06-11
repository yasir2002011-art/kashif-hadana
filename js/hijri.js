/* ============================================================
   hijri.js — أدوات التاريخ الهجري
   يعتمد على تقويم أم القرى المدمج في المتصفح (Intl)
   ============================================================ */

const Hijri = (() => {

  /** يرجع التاريخ الهجري الحالي {y, m, d} حسب تقويم أم القرى */
  function today() {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      year: 'numeric', month: 'numeric', day: 'numeric'
    });
    const parts = fmt.formatToParts(new Date());
    const get = t => parseInt(parts.find(p => p.type === t).value, 10);
    return { y: get('year'), m: get('month'), d: get('day') };
  }

  /**
   * يحسب العمر بالسنوات الهجرية الكاملة
   * @param {number} by سنة الميلاد الهجرية
   * @param {number} bm شهر الميلاد الهجري
   * @param {number} bd يوم الميلاد الهجري
   */
  function ageInHijriYears(by, bm, bd) {
    const t = today();
    let age = t.y - by;
    // إن لم يحل شهر/يوم الميلاد بعد هذه السنة ننقص سنة
    if (t.m < bm || (t.m === bm && t.d < bd)) age--;
    return age;
  }

  /** تحقق مبدئي من صحة تاريخ هجري مُدخل */
  function isValid(by, bm, bd) {
    const t = today();
    if (!by || !bm || !bd) return false;
    if (bm < 1 || bm > 12) return false;
    if (bd < 1 || bd > 30) return false;
    if (by < 1300 || by > t.y) return false;
    // لا يكون التاريخ في المستقبل
    if (by === t.y && (bm > t.m || (bm === t.m && bd > t.d))) return false;
    return true;
  }

  const monthNames = [
    'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
  ];

  return { today, ageInHijriYears, isValid, monthNames };
})();
