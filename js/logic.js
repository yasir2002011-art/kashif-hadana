/* ============================================================
   logic.js — محرك قواعد كاشف مستحق الحضانة
   مبني على نظام الأحوال الشخصية السعودي وفق منطق المستند:
   - الفئات العمرية (سنتان فأقل / فوق سنتين إلى 15 / 15 إلى 18 / 18 فأكثر)
   - الشروط الأساسية (الأهلية، القدرة على التربية، السلامة من الأمراض)
   - شروط الأولوية (مكان الإقامة، السكوت سنة، زواج الأنثى من أجنبي،
     وجود نساء صالحات عند الأب)
   - المادة (131): إلزام الأم أو الأب عند عدم مطالبة أحد بالحضانة
   - اختيار المحكمة عند فقد الوالدين وعدم قبول أحد بالحضانة
   ============================================================ */

const CANDIDATES = {
  mother: { key: 'mother', label: 'الأم',          female: true  },
  father: { key: 'father', label: 'الأب',          female: false },
  matGM:  { key: 'matGM',  label: 'الجدة أم الأم', female: true  },
  patGM:  { key: 'patGM',  label: 'الجدة أم الأب', female: true  },
};

/* الترتيب النظامي للفئة فوق سنتين إلى 15 سنة:
   الأم ثم الأب ثم أم الأم ثم أم الأب ثم تقدير المحكمة */
const BASE_ORDER = ['mother', 'father', 'matGM', 'patGM'];

const Logic = (() => {

  /** تصنيف الفئة العمرية */
  function ageCategory(age) {
    if (age <= 2)  return { key: 'le2',   label: 'سنتان فأقل' };
    if (age <= 15) return { key: 'to15',  label: 'فوق سنتين إلى خمس عشرة سنة' };
    if (age < 18)  return { key: 'to18',  label: 'خمس عشرة سنة إلى أقل من ثماني عشرة سنة' };
    return { key: 'ge18', label: 'ثماني عشرة سنة فأكثر' };
  }

  /**
   * تقييم الشروط الأساسية لمرشح واحد
   * يرجع { excluded: bool, reasons: [..], uncertain: bool }
   */
  function evalEssentials(c) {
    const reasons = [];
    let uncertain = false;

    if (c.gone === 'yes') {
      reasons.push('الوفاة أو الغياب أو الفقد');
      return { excluded: true, reasons, uncertain };
    }
    if (c.gone === 'unsure') uncertain = true;

    if (c.capacity === 'no') reasons.push('عدم كمال الأهلية (كالجنون أو العته)');
    if (c.care === 'no')     reasons.push('عدم القدرة على تربية المحضون وحفظه ورعايته (المادة 124)');
    if (c.disease === 'no')  reasons.push('الإصابة بمرض معدٍ أو خطير');

    if (c.capacity === 'unsure' || c.care === 'unsure' || c.disease === 'unsure') uncertain = true;

    return { excluded: reasons.length > 0, reasons, uncertain };
  }

  /**
   * تقييم شروط الأولوية لمرشح غير مستبعد
   * يرجع { lost: bool, reasons: [..], uncertain: bool }
   */
  function evalPriority(key, c) {
    const reasons = [];
    let uncertain = false;
    const isFemale = CANDIDATES[key].female;

    if (c.badPlace === 'yes')
      reasons.push('الإقامة الدائمة في مكان تفوت به مصلحة المحضون');
    if (c.silentYear === 'yes')
      reasons.push('السكوت عن المطالبة بالحضانة سنة من غير عذر');
    if (isFemale && c.marriedStranger === 'yes')
      reasons.push('الزواج من رجل أجنبي عن المحضون');
    if (key === 'father' && c.hasWomen === 'no')
      reasons.push('عدم وجود من يصلح للحضانة من النساء عند الأب');

    ['badPlace', 'silentYear', 'marriedStranger', 'hasWomen'].forEach(q => {
      if (c[q] === 'unsure') uncertain = true;
    });

    return { lost: reasons.length > 0, reasons, uncertain };
  }

  /** هل المرشح موجود (ليس متوفى/غائبًا/مفقودًا)؟ */
  function exists(c) { return c.gone === 'no'; }

  /**
   * القرار النهائي لمحضون واحد
   * @param {object} child   {name, gender, age, healthy18}
   * @param {object} cands   حالة المرشحين الأربعة
   * @param {object} claims  {someoneClaims, someoneAccepts}
   */
  function decide(child, cands, claims) {
    const cat = ageCategory(child.age);
    const out = {
      category: cat,
      winner: null,        // مفتاح المرشح أو 'court' أو 'choice' أو 'ended'
      winnerLabel: '',
      reason: '',
      excluded: [],        // [{label, reasons}]
      lostPriority: [],    // [{label, reasons}]
      needsLawyer: false,
      notes: [],
    };

    // ---------- 18 فأكثر ----------
    if (cat.key === 'ge18') {
      if (child.healthy18 !== 'no') {
        out.winner = 'ended';
        out.winnerLabel = 'انتهاء الحضانة';
        out.reason = 'أتم المحضون الثامنة عشرة صحيحًا سليمًا فتنتهي الحضانة.';
        if (child.healthy18 === 'unsure') out.needsLawyer = true;
        return out;
      }
      out.notes.push('تستمر الحضانة بعد الثامنة عشرة لكون المحضون مجنونًا أو معتوهًا أو مريضًا مرضًا مُقعدًا، ويُحدد الحاضن وفق الترتيب النظامي.');
      // نُكمل بمنطق فئة 2-15
    }

    // ---------- تقييم المرشحين ----------
    const status = {};
    for (const key of BASE_ORDER) {
      const c = cands[key];
      const ess = evalEssentials(c);
      const pri = ess.excluded ? { lost: false, reasons: [], uncertain: false } : evalPriority(key, c);
      status[key] = { ess, pri };
      if (ess.excluded) out.excluded.push({ key, label: CANDIDATES[key].label, reasons: ess.reasons });
      else if (pri.lost) out.lostPriority.push({ key, label: CANDIDATES[key].label, reasons: pri.reasons });
      if (ess.uncertain || pri.uncertain) out.needsLawyer = true;
    }

    const eligible = BASE_ORDER.filter(k => !status[k].ess.excluded);
    // ترتيب: من لم يفقد الأولوية أولًا (بحسب الترتيب النظامي) ثم من فقدها
    const ranked = [
      ...eligible.filter(k => !status[k].pri.lost),
      ...eligible.filter(k => status[k].pri.lost),
    ];

    // ---------- مسار عدم المطالبة بالحضانة (المادة 131) ----------
    if (claims.someoneClaims === 'no') {
      const motherExists = exists(cands.mother);
      const fatherExists = exists(cands.father);
      if (cat.key === 'le2') {
        if (motherExists) {
          out.winner = 'mother'; out.winnerLabel = 'الأم (إلزامًا)';
          out.reason = 'لم يطلب الحضانة أحد مستحقيها وسن المحضون لا يتجاوز العامين، فتُلزم بها الأم إن وُجدت (المادة 131/1).';
        } else if (fatherExists) {
          out.winner = 'father'; out.winnerLabel = 'الأب (إلزامًا)';
          out.reason = 'لم يطلب الحضانة أحد، والأم غير موجودة، فيُلزم بها الأب (المادة 131/1).';
        }
      } else {
        if (fatherExists) {
          out.winner = 'father'; out.winnerLabel = 'الأب (إلزامًا)';
          out.reason = 'لم يطلب الحضانة أحد مستحقيها والمحضون تجاوز العامين، فيُلزم بها الأب إن وُجد (المادة 131/2).';
        } else if (motherExists) {
          out.winner = 'mother'; out.winnerLabel = 'الأم (إلزامًا)';
          out.reason = 'لم يطلب الحضانة أحد، والأب غير موجود، فتُلزم بها الأم (المادة 131/2).';
        }
      }
      if (out.winner) return out;

      // فقد الوالدين معًا وعدم قبول أحد بالحضانة
      if (claims.someoneAccepts === 'no') {
        out.winner = 'court';
        out.winnerLabel = 'تقدير المحكمة';
        out.reason = 'فُقد الوالدان ولم يقبل أحد من المستحقين بالحضانة، فتختار المحكمة من تراه صالحًا من أقارب المحضون أو غيرهم أو إحدى الجهات المؤهلة لهذا الغرض.';
        return out;
      }
      if (claims.someoneAccepts === 'unsure') out.needsLawyer = true;
      // إن قبل أحد بها نعود لمسار تحديد المستحق أدناه
    }
    if (claims.someoneClaims === 'unsure') out.needsLawyer = true;

    // ---------- سنتان فأقل ----------
    if (cat.key === 'le2') {
      if (!status.mother.ess.excluded) {
        out.winner = 'mother';
        out.winnerLabel = 'الأم';
        out.reason = 'المحضون عمره سنتان هجريتان فأقل، فالحضانة للأم ولو كانت متزوجة من أجنبي.';
        return out;
      }
      out.notes.push('الأم مستبعدة بفقد شرط أساسي، فيُصار إلى الترتيب النظامي بعدها.');
      return pickFromRanked(ranked.filter(k => k !== 'mother'), status, out,
        'استُبعدت الأم بفقد شرط أساسي، فانتقل الحق إلى من يليها في الترتيب.');
    }

    // ---------- 15 إلى أقل من 18: الاختيار ----------
    if (cat.key === 'to18') {
      const parents = ['mother', 'father'].filter(k => !status[k].ess.excluded);
      if (parents.length === 2) {
        out.winner = 'choice';
        out.winnerLabel = 'اختيار المحضون';
        out.reason = 'المحضون أتم الخامسة عشرة ولم يبلغ الثامنة عشرة، فله الاختيار في الإقامة لدى أحد والديه.';
        return out;
      }
      if (parents.length === 1) {
        out.winner = parents[0];
        out.winnerLabel = CANDIDATES[parents[0]].label;
        out.reason = 'المحضون في سن الاختيار، لكن أحد الوالدين مستبعد بفقد شرط أساسي، فيقيم لدى الوالد الآخر.';
        return out;
      }
      out.notes.push('الوالدان مستبعدان معًا، فيُصار إلى الترتيب النظامي ثم تقدير المحكمة.');
      return pickFromRanked(ranked, status, out, 'استُبعد الوالدان بفقد الشروط الأساسية.');
    }

    // ---------- فوق سنتين إلى 15 (والمُقعد فوق 18) ----------
    return pickFromRanked(ranked, status, out,
      'وفق الترتيب النظامي: الأم، ثم الأب، ثم أم الأم، ثم أم الأب، ثم ما تراه المحكمة محققًا لمصلحة المحضون.');
  }

  /** اختيار أول مرشح من القائمة المرتبة أو إحالة الأمر للمحكمة */
  function pickFromRanked(ranked, status, out, baseReason) {
    if (ranked.length === 0) {
      out.winner = 'court';
      out.winnerLabel = 'تقدير المحكمة';
      out.reason = 'لم تتوفر الشروط في أيٍّ من المستحقين، فتقرر المحكمة ما ترى فيه مصلحة المحضون.';
      return out;
    }
    const first = ranked[0];
    out.winner = first;
    out.winnerLabel = CANDIDATES[first].label;
    out.reason = baseReason;
    if (status[first].pri.lost) {
      out.notes.push('جميع من تقدّمه فقدوا الشروط، وهو نفسه فاقد لأحد شروط الأولوية، فيخضع ترجيحه لتقدير المحكمة بحسب مصلحة المحضون.');
    }
    return out;
  }

  return { decide, ageCategory, CANDIDATES, BASE_ORDER };
})();
