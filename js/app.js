/* ============================================================
   app.js — واجهة المعالج التفاعلي
   ============================================================ */

const DEFS = {
  separation: {
    t: 'المقصود بالانفصال',
    b: 'الانفصال هنا: الخلع أو الفسخ أو الطلاق وكل انتهاءٍ لرابطة الزوجية، لا مجرد الافتراق في المسكن.'
  },
  goneDef: {
    t: 'الغائب والمفقود',
    b: 'الغائب: من لا يُعرف موطنه ولا محل إقامته، وتعذرت إدارة شؤونه المالية بنفسه أو بوكيل عنه مدة تقدرها المحكمة، وترتب على ذلك تعطيل مصالحه أو مصالح غيره. والمفقود: هو الغائب الذي لا تُعرف حياته ولا وفاته.'
  },
  capacity: {
    t: 'نقص أو فقد الأهلية',
    b: 'يُقصد به ما يُخل بكمال العقل، مثل الجنون أو العته أو فقدان العقل.'
  },
  care: {
    t: 'تربية المحضون وحفظه ورعايته',
    b: 'وفق المادة (124) من النظام: حفظ المحضون عما يضره، وتربيته والقيام على مصالحه، بما في ذلك التعليم والعلاج.'
  },
  stranger: {
    t: 'من لا يُعد أجنبيًا عن المحضون',
    b: 'هم العصبة بالنفس: الوارثون من الرجال بالقرابة إلا الأخ لأم، وترتيب جهاتهم: (1) الأبوة: أب المحضون وجده لأب وإن علا. (2) الأخوة: الإخوة الأشقاء أو لأب وبنوهم وإن نزلوا. (3) العمومة: الأعمام لأبوين أو لأب، وأعمام الأب وأعمام الجد لأب وإن علا، وأبناؤهم وإن نزلوا.'
  },
};

const CAND_KEYS = ['mother', 'father', 'matGM', 'patGM'];

const state = {
  step: 0,
  children: [newChild()],
  section1: { separated: null, sameHouse: null },
  cands: {
    mother: blankCand(), father: blankCand(),
    matGM: blankCand(), patGM: blankCand(),
  },
  claims: { someoneClaims: null, someoneAccepts: null },
  lawyerFlag: false,
  results: null,
};

function newChild() {
  return { name: '', gender: '', by: '', bm: '', bd: '', age: null, healthy18: null, convinced: null, objection: '', analysis: null, analyzing: false };
}
function blankCand() {
  return { gone: null, capacity: null, care: null, disease: null,
           badPlace: null, silentYear: null, marriedStranger: null, hasWomen: null };
}

/* ---------- أدوات عامة ---------- */
const panel = document.getElementById('panel');
const $ = sel => document.querySelector(sel);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function defBtn(key) {
  return `<button type="button" class="def-btn" data-def="${key}" title="تعريف">؟</button>`;
}

/** أزرار نعم / لا / غير متأكد */
function triBtns(name, value, withUnsure = true) {
  const opts = [['yes', 'نعم'], ['no', 'لا']];
  if (withUnsure) opts.push(['unsure', 'غير متأكد']);
  return `<div class="tri" data-name="${name}">` + opts.map(([v, l]) =>
    `<button type="button" class="tri-btn ${value === v ? 'on' : ''}" data-val="${v}">${l}</button>`
  ).join('') + `</div>`;
}

function flagUnsure() {
  if (!state.lawyerFlag) {
    state.lawyerFlag = true;
    $('#lawyerBanner').classList.remove('hidden');
  }
}

/* ---------- عرض الخطوات ---------- */
let _lastStep = -1;
function render(opts = {}) {
  document.querySelectorAll('#stepper li').forEach(li => {
    const s = +li.dataset.step;
    li.classList.toggle('active', s === state.step);
    li.classList.toggle('done', s < state.step);
  });

  // حفظ موضع التمرير الحالي قبل إعادة الرسم
  const prevScroll = window.scrollY;
  const stepChanged = state.step !== _lastStep;

  const steps = [stepIntro, stepChildren, stepSection1, stepEssentials, stepPriority, stepClaims, stepResults];
  panel.innerHTML = steps[state.step]();
  bindPanel();

  if (stepChanged && !opts.noScroll) {
    // ننتقل لأعلى اللوحة فقط عند تغيّر الخطوة فعليًا
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    // إعادة رسم داخل نفس الخطوة: نُبقي الشاشة ثابتة في مكانها
    window.scrollTo({ top: prevScroll, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
  _lastStep = state.step;
}

function navBtns(backOk = true, nextLabel = 'التالي') {
  return `<div class="nav-row">
    ${backOk ? '<button class="btn btn-ghost" data-nav="back">السابق</button>' : '<span></span>'}
    <button class="btn btn-primary" data-nav="next">${nextLabel}</button>
  </div>`;
}

/* ===== كتلة مشتركة: فيديو التصويت + تيك توك + الشكاوى ===== */
function communityBlock(place) {
  return `
  <div class="community">
    <div class="vote-card">
      <div class="vote-head"><span aria-hidden="true">🗳️</span> شاهد طريقة التصويت لدعم الموقع في هاكاثون قبيلة</div>
      <p class="muted small">شاهد الفيديو لمعرفة خطوات التصويت، ودعمك يهمّنا.</p>
      <video class="vote-video" controls preload="none"
             poster="${CONFIG.VOTING_POSTER}" playsinline>
        <source src="${CONFIG.VOTING_VIDEO}" type="video/mp4" />
        متصفحك لا يدعم تشغيل الفيديو.
      </video>
    </div>
    <div class="community-links">
      <a class="btn btn-tiktok" href="${CONFIG.TIKTOK_URL}" target="_blank" rel="noopener">
        <span aria-hidden="true">🎵</span> حساب المحامي فايز العاسمي في تيك توك
      </a>
      <a class="btn btn-feedback" href="${CONFIG.FEEDBACK_FORM}" target="_blank" rel="noopener">
        <span aria-hidden="true">✍️</span> الشكاوى والمقترحات
      </a>
    </div>
  </div>`;
}

/* ===== 0) البداية ===== */
function stepIntro() {
  return `
  <div class="intro">
    <h2>إلى من تؤول حضانة أبنائك نظامًا؟</h2>
    <p>يأخذك هذا الكاشف في خطوات قصيرة للتحقق من المحضونين والحاضنين، ثم يعرض لك المستحق للحضانة <strong>غالبًا</strong> لكل محضون على حدة، مع بيان سبب النتيجة ومن استُبعد ولماذا.</p>
    <ul class="intro-list">
      <li>التحقق من المحضونين وأعمارهم بالهجري</li>
      <li>التحقق من الشروط الأساسية في الأم والأب والجدتين</li>
      <li>التحقق من شروط الأولوية</li>
      <li>فحص وجود من يطالب بالحضانة أو يقبل بها</li>
    </ul>
    <p class="muted">النتيجة استرشادية، وللمحكمة العدول عنها إذا اقتضت مصلحة المحضون خلاف ذلك.</p>
    ${navBtns(false, 'ابدأ الكاشف')}
    ${communityBlock('intro')}
  </div>`;
}

/* ===== 1) المحضونون ===== */
function stepChildren() {
  const t = Hijri.today();
  const rows = state.children.map((c, i) => {
    const age = (Hijri.isValid(+c.by, +c.bm, +c.bd)) ? Hijri.ageInHijriYears(+c.by, +c.bm, +c.bd) : null;
    c.age = age;
    return `
    <div class="card child-card" data-idx="${i}">
      <div class="card-head">
        <h3>المحضون ${['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن'][i] || (i + 1)}</h3>
        ${state.children.length > 1 ? `<button class="icon-btn" data-del="${i}" title="حذف">حذف</button>` : ''}
      </div>
      <div class="grid">
        <label>الاسم (اختياري)
          <input type="text" data-f="name" value="${esc(c.name)}" placeholder="مثال: محمد" />
        </label>
        <label>الجنس
          <select data-f="gender">
            <option value="">— اختر —</option>
            <option value="m" ${c.gender === 'm' ? 'selected' : ''}>ذكر</option>
            <option value="f" ${c.gender === 'f' ? 'selected' : ''}>أنثى</option>
          </select>
        </label>
        <label>اليوم (هجري)
          <input type="number" min="1" max="30" data-f="bd" value="${esc(c.bd)}" placeholder="1-30" />
        </label>
        <label>الشهر (هجري)
          <select data-f="bm">
            <option value="">— الشهر —</option>
            ${Hijri.monthNames.map((m, j) => `<option value="${j + 1}" ${+c.bm === j + 1 ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </label>
        <label>السنة (هجري)
          <input type="number" min="1300" max="${t.y}" data-f="by" value="${esc(c.by)}" placeholder="مثال: 1440" />
        </label>
      </div>
      ${age !== null ? `<p class="age-pill">العمر: <strong>${age}</strong> سنة هجرية — ${Logic.ageCategory(age).label}</p>` : ''}
      ${age !== null && age >= 18 ? `
        <div class="q-row">
          <span>هل أتم الثامنة عشرة وهو صحيح سليم (غير مجنون أو معتوه أو مريض مرضًا مُقعدًا)؟</span>
          ${triBtns('healthy18:' + i, c.healthy18)}
        </div>` : ''}
    </div>`;
  }).join('');

  return `
    <h2>التحقق من المحضونين</h2>
    <p class="muted">المحضونون هم من تُطلب حضانتهم. التاريخ الهجري اليوم: ${t.d} ${Hijri.monthNames[t.m - 1]} ${t.y}هـ.</p>
    ${rows}
    <button class="btn btn-add" id="addChild">+ إضافة محضون آخر</button>
    ${navBtns(true)}
  `;
}

/* ===== 2) حالة الوالدين ===== */
function stepSection1() {
  return `
    <h2>القسم الأول: حالة الوالدين</h2>
    <div class="card">
      <div class="q-row">
        <span>هل الزوجان منفصلان؟ ${defBtn('separation')}</span>
        ${triBtns('s1:separated', state.section1.separated, false)}
      </div>
      <div class="q-row">
        <span>هل الزوجان يعيشان في نفس البيت؟</span>
        ${triBtns('s1:sameHouse', state.section1.sameHouse)}
      </div>
      ${state.section1.separated === 'no' ? `
        <p class="note">مسائل الحضانة تُثار غالبًا عند انتهاء رابطة الزوجية (طلاق أو خلع أو فسخ). يمكنك المتابعة استرشادًا.</p>` : ''}
    </div>
    ${navBtns(true)}
  `;
}

/* ===== 3) الشروط الأساسية ===== */
function stepEssentials() {
  const cards = CAND_KEYS.map(k => {
    const c = state.cands[k];
    const L = Logic.CANDIDATES[k].label;
    const isF = Logic.CANDIDATES[k].female;
    const goneQ = isF
      ? `هل ${L} متوفاة أو غائبة أو مفقودة؟`
      : `هل ${L} متوفى أو غائب أو مفقود؟`;
    return `
    <div class="card">
      <h3>${L}</h3>
      <div class="q-row">
        <span>${goneQ} ${defBtn('goneDef')}</span>
        ${triBtns('c:' + k + ':gone', c.gone)}
      </div>
      ${c.gone === 'no' ? `
        <div class="q-row">
          <span>هل ${isF ? 'هي كاملة' : 'هو كامل'} الأهلية؟ ${defBtn('capacity')}</span>
          ${triBtns('c:' + k + ':capacity', c.capacity)}
        </div>
        <div class="q-row">
          <span>هل ${isF ? 'هي قادرة' : 'هو قادر'} على تربية المحضون وحفظه ورعايته؟ ${defBtn('care')}</span>
          ${triBtns('c:' + k + ':care', c.care)}
        </div>
        <div class="q-row">
          <span>هل ${isF ? 'هي سليمة' : 'هو سليم'} من الأمراض المعدية والخطيرة؟</span>
          ${triBtns('c:' + k + ':disease', c.disease)}
        </div>` : ''}
      ${c.gone === 'yes' ? `<p class="note danger">يُستبعد من الحضانة بسبب الوفاة أو الغياب أو الفقد.</p>` : ''}
    </div>`;
  }).join('');

  return `
    <h2>القسم الثاني: الشروط الأساسية</h2>
    <p class="muted">فقدان أحد الشروط الأساسية لا تصلح معه الحضانة إطلاقًا.</p>
    ${cards}
    ${navBtns(true)}
  `;
}

/* ===== 4) شروط الأولوية ===== */
function stepPriority() {
  const passing = CAND_KEYS.filter(k => {
    const c = state.cands[k];
    return c.gone === 'no' && c.capacity !== 'no' && c.care !== 'no' && c.disease !== 'no';
  });

  if (passing.length === 0) {
    return `
      <h2>القسم الثالث: شروط الأولوية</h2>
      <p class="note danger">جميع المرشحين الأربعة فقدوا الشروط الأساسية، فيُنتقل مباشرة إلى تقدير المحكمة.</p>
      ${navBtns(true)}
    `;
  }

  const cards = passing.map(k => {
    const c = state.cands[k];
    const L = Logic.CANDIDATES[k].label;
    const isF = Logic.CANDIDATES[k].female;
    return `
    <div class="card">
      <h3>${L}</h3>
      <div class="q-row">
        <span>هل ${isF ? 'تقيم' : 'يقيم'} بشكل دائم في مكان تفوت به مصلحة المحضون؟</span>
        ${triBtns('c:' + k + ':badPlace', c.badPlace, false)}
      </div>
      <div class="q-row">
        <span>هل ${isF ? 'سكتت' : 'سكت'} عن الحضانة ولم ${isF ? 'تطالب' : 'يطالب'} بها مدة سنة من غير عذر؟</span>
        ${triBtns('c:' + k + ':silentYear', c.silentYear)}
      </div>
      ${k === 'father' ? `
        <div class="q-row">
          <span>هل عند الأب من يصلح للحضانة من النساء؟</span>
          ${triBtns('c:father:hasWomen', c.hasWomen)}
        </div>` : ''}
      ${isF ? `
        <div class="q-row">
          <span>هل ${L} متزوجة من رجل أجنبي عن المحضون؟ ${defBtn('stranger')}</span>
          ${triBtns('c:' + k + ':marriedStranger', c.marriedStranger)}
        </div>` : ''}
    </div>`;
  }).join('');

  return `
    <h2>القسم الثالث: شروط الأولوية</h2>
    <p class="muted">من لم تتوفر فيه شروط الأولوية يفقد الأولوية غالبًا، مع بقاء إمكانية ترجيحه إذا اقتضت مصلحة المحضون ذلك.</p>
    ${cards}
    ${navBtns(true)}
  `;
}

/* ===== 5) المطالبة بالحضانة ===== */
function stepClaims() {
  const bothGone = state.cands.mother.gone === 'yes' && state.cands.father.gone === 'yes';
  return `
    <h2>فحص وجود من يطالب بالحضانة أو يقبل بها</h2>
    <div class="card">
      <div class="q-row">
        <span>هل يوجد أي مستحق للحضانة يطالب بها؟</span>
        ${triBtns('claims:someoneClaims', state.claims.someoneClaims)}
      </div>
      ${state.claims.someoneClaims === 'no' ? `
        <p class="note">لم يطالب أحد بالحضانة، فتُطبق المادة (131): إن كان سن المحضون لا يتجاوز العامين تُلزم بها الأم إن وُجدت وإلا الأب، وإن تجاوز العامين يُلزم بها الأب إن وُجد وإلا الأم.</p>` : ''}
      ${bothGone ? `
        <div class="q-row">
          <span>الوالدان غير موجودين: هل يوجد مستحق للحضانة يقبل بها؟</span>
          ${triBtns('claims:someoneAccepts', state.claims.someoneAccepts)}
        </div>
        ${state.claims.someoneAccepts === 'no' ? `
          <p class="note">تختار المحكمة من تراه صالحًا من أقارب المحضون أو غيرهم أو إحدى الجهات المؤهلة لهذا الغرض.</p>` : ''}
      ` : ''}
    </div>
    ${navBtns(true, 'عرض النتيجة')}
  `;
}

/* ===== 6) النتيجة ===== */
function stepResults() {
  state.results = state.children.map(c => Logic.decide(c, state.cands, state.claims));

  const cards = state.children.map((c, i) => {
    const r = state.results[i];
    const cls = { mother: 'win-mother', father: 'win-father', choice: 'win-choice', court: 'win-court', ended: 'win-ended' }[r.winner] || 'win-other';
    return `
    <article class="result-card ${cls}">
      <header class="result-head">
        <span class="result-num">النتيجة النهائية للمحضون رقم (${i + 1})</span>
        <span class="result-seal" aria-hidden="true">⚖</span>
      </header>
      <dl class="result-meta">
        <div><dt>الاسم</dt><dd>${esc(c.name) || '—'}</dd></div>
        <div><dt>العمر</dt><dd>${c.age} سنة هجرية</dd></div>
        <div><dt>الفئة العمرية</dt><dd>${r.category.label}</dd></div>
      </dl>
      <div class="result-winner">
        <span>المستحق للحضانة غالبًا</span>
        <strong>${r.winnerLabel}</strong>
      </div>
      <p class="result-reason"><strong>سبب النتيجة:</strong> ${r.reason}</p>
      ${r.notes.length ? r.notes.map(n => `<p class="note">${n}</p>`).join('') : ''}
      ${r.excluded.length ? `
        <h4>الأشخاص الذين تم استبعادهم</h4>
        <ul class="x-list">${r.excluded.map(e => `<li><strong>${e.label}:</strong> بسبب ${e.reasons.join('، ')}.</li>`).join('')}</ul>` : ''}
      ${r.lostPriority.length ? `
        <h4>الأشخاص الذين فقدوا الأولوية</h4>
        <ul class="x-list warn">${r.lostPriority.map(e => `<li><strong>${e.label}:</strong> بسبب ${e.reasons.join('، ')}.</li>`).join('')}</ul>` : ''}
      ${r.needsLawyer ? `<p class="note danger">وردت إجابة «غير متأكد» في نقاط مؤثرة، وننصح بعرض الحالة على محامٍ مختص.</p>` : ''}
      <p class="muted small">ملاحظة: يمكن للمحكمة العدول عن هذه النتيجة إذا اقتضت مصلحة المحضون خلاف ذلك.</p>

      <div class="convince">
        <div class="q-row">
          <span>هل أنت مقتنع بالنتيجة، بمعنى أنك ترى أن مصلحة المحضون تتحقق مع الحاضن المذكور؟</span>
          ${triBtns('conv:' + i, c.convinced, false)}
        </div>
        ${c.convinced === 'no' ? `
          <label class="objection">بيّن أسباب ذلك، ومن تراه أصلح للحضانة، والمصالح التي تتحقق للمحضون ببقائه معه:
            <textarea data-obj="${i}" rows="4" placeholder="مثال: أرى أن مصلحة المحضون التعليمية والصحية تتحقق مع ... للأسباب الآتية ...">${esc(c.objection)}</textarea>
          </label>
          <div class="analyze-row">
            <button class="btn btn-primary btn-analyze" data-analyze="${i}" ${c.objection.trim().length < 10 ? 'disabled' : ''}>
              تحليل أسبابي بالذكاء الاصطناعي
            </button>
            <span class="analyze-hint">اكتب 10 أحرف على الأقل لتفعيل التحليل</span>
          </div>
          <div class="analyze-out" id="analyzeOut-${i}">${c.analysis ? renderAnalysis(c.analysis) : ''}</div>
        ` : ''}
        ${c.convinced === 'yes' ? `<p class="note ok">تم اعتماد النتيجة لهذا المحضون.</p>` : ''}
      </div>

      <!-- خدمة الاستئناف -->
      <div class="appeal-box">
        <div class="appeal-head"><span aria-hidden="true">📄</span> خدمة رفع استئناف على حكم الحضانة</div>
        <p>إن صدر بحقك حكم حضانة وترى أن مصلحة المحضون تقتضي خلافه، يمكنك طلب خدمة إعداد ورفع لائحة استئناف عبر محامٍ مختص.</p>
        <a class="btn btn-appeal" target="_blank" rel="noopener"
           href="${waLink('أرغب في خدمة رفع استئناف على حكم حضانة بخصوص المحضون: ' + (esc(c.name) || 'رقم ' + (i + 1)))}">
          اطلب خدمة الاستئناف عبر واتساب
        </a>
      </div>
    </article>`;
  }).join('');

  return `
    <h2>النتيجة</h2>
    ${cards}
    ${summaryBlock()}
    ${communityBlock('results')}
    <div class="nav-row">
      <button class="btn btn-ghost" data-nav="back">السابق</button>
      <button class="btn btn-primary" id="restart">بدء كاشف جديد</button>
    </div>
  `;
}

/** الملخص العام عند تعدد المحضونين */
function summaryBlock() {
  if (state.children.length < 2) return '';
  const groups = { mother: [], father: [], choice: [], ended: [], court: [] };
  state.results.forEach((r, i) => {
    const k = groups[r.winner] ? r.winner : 'court';
    groups[k].push(i + 1);
  });
  const row = (label, arr) => arr.length
    ? `<li><strong>${label}:</strong> ${arr.map(n => `المحضون رقم (${n})`).join('، ')}</li>` : '';
  return `
  <div class="card summary">
    <h3>ملخص عام</h3>
    <ul class="x-list">
      ${row('المحضونون الذين استحقت حضانتهم الأم غالبًا', groups.mother)}
      ${row('المحضونون الذين استحق حضانتهم الأب غالبًا', groups.father)}
      ${row('المحضونون الذين لهم حق الاختيار', groups.choice)}
      ${row('المحضونون الذين انتهت حضانتهم', groups.ended)}
      ${row('المحضونون الذين تحتاج حالاتهم لتقدير قضائي', groups.court)}
    </ul>
  </div>`;
}

/* ---------- التحقق قبل الانتقال ---------- */
function validateStep() {
  if (state.step === 1) {
    for (const [i, c] of state.children.entries()) {
      if (!c.gender) return `حدد جنس المحضون رقم (${i + 1}).`;
      if (!Hijri.isValid(+c.by, +c.bm, +c.bd)) return `أدخل تاريخ ميلاد هجري صحيح للمحضون رقم (${i + 1}).`;
      if (c.age >= 18 && !c.healthy18) return `أجب عن سؤال سلامة المحضون رقم (${i + 1}) البالغ.`;
    }
  }
  if (state.step === 2) {
    if (!state.section1.separated || !state.section1.sameHouse) return 'أجب عن جميع أسئلة هذا القسم.';
  }
  if (state.step === 3) {
    for (const k of CAND_KEYS) {
      const c = state.cands[k];
      const L = Logic.CANDIDATES[k].label;
      if (!c.gone) return `أجب عن سؤال وجود ${L}.`;
      if (c.gone === 'no' && (!c.capacity || !c.care || !c.disease))
        return `أكمل أسئلة الشروط الأساسية الخاصة بـ${L}.`;
    }
  }
  if (state.step === 4) {
    for (const k of CAND_KEYS) {
      const c = state.cands[k];
      const pass = c.gone === 'no' && c.capacity !== 'no' && c.care !== 'no' && c.disease !== 'no';
      if (!pass) continue;
      const L = Logic.CANDIDATES[k].label;
      if (!c.badPlace || !c.silentYear) return `أكمل أسئلة الأولوية الخاصة بـ${L}.`;
      if (k === 'father' && !c.hasWomen) return 'أجب عن سؤال وجود نساء صالحات للحضانة عند الأب.';
      if (Logic.CANDIDATES[k].female && !c.marriedStranger) return `أجب عن سؤال زواج ${L}.`;
    }
  }
  if (state.step === 5) {
    if (!state.claims.someoneClaims) return 'أجب عن سؤال المطالبة بالحضانة.';
    const bothGone = state.cands.mother.gone === 'yes' && state.cands.father.gone === 'yes';
    if (bothGone && !state.claims.someoneAccepts) return 'أجب عن سؤال قبول الحضانة.';
  }
  return null;
}

/* ---------- ربط الأحداث ---------- */
function bindPanel() {
  // تنقل
  panel.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.nav === 'back') { state.step = Math.max(0, state.step - 1); render(); return; }
    const err = validateStep();
    if (err) { showToast(err); return; }
    state.step = Math.min(6, state.step + 1);
    render();
  }));

  // إعادة البدء
  const rs = $('#restart');
  if (rs) rs.addEventListener('click', () => location.reload());

  // إضافة / حذف محضون
  const add = $('#addChild');
  if (add) add.addEventListener('click', () => { state.children.push(newChild()); render(); });
  panel.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    state.children.splice(+b.dataset.del, 1); render();
  }));

  // حقول المحضونين
  panel.querySelectorAll('.child-card').forEach(card => {
    const i = +card.dataset.idx;
    card.querySelectorAll('[data-f]').forEach(inp => {
      inp.addEventListener('change', () => {
        state.children[i][inp.dataset.f] = inp.value;
        if (['by', 'bm', 'bd'].includes(inp.dataset.f)) render();
      });
    });
  });

  // أزرار نعم/لا/غير متأكد
  panel.querySelectorAll('.tri').forEach(group => {
    group.querySelectorAll('.tri-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const name = group.dataset.name;
        const val = btn.dataset.val;
        setTri(name, val);
        if (val === 'unsure') flagUnsure();
        render();
      });
    });
  });

  // سبب عدم الاقتناع — تحديث حي دون إعادة رسم كامل (حتى لا يقفز المؤشر)
  panel.querySelectorAll('[data-obj]').forEach(t => {
    t.addEventListener('input', () => {
      const i = +t.dataset.obj;
      state.children[i].objection = t.value;
      const btn = panel.querySelector(`[data-analyze="${i}"]`);
      if (btn) btn.disabled = t.value.trim().length < 10;
    });
  });

  // زر تحليل الذكاء الاصطناعي
  panel.querySelectorAll('[data-analyze]').forEach(b => b.addEventListener('click', () => {
    runAnalysis(+b.dataset.analyze);
  }));

  // أزرار التعريف
  panel.querySelectorAll('.def-btn').forEach(b => b.addEventListener('click', () => {
    const d = DEFS[b.dataset.def];
    $('#defTitle').textContent = d.t;
    $('#defBody').textContent = d.b;
    $('#defModal').classList.remove('hidden');
  }));
}

function setTri(name, val) {
  const [a, b, c] = name.split(':');
  if (a === 's1') state.section1[b] = val;
  else if (a === 'c') state.cands[b][c] = val;
  else if (a === 'claims') state.claims[b] = val;
  else if (a === 'healthy18') state.children[+b].healthy18 = val;
  else if (a === 'conv') state.children[+b].convinced = val;
}

/* ---------- توست بسيط ---------- */
let toastTimer;
function showToast(msg) {
  let t = $('#toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast'; t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

/* ---------- نافذة التعريف والتنبيه ---------- */
$('#defClose').addEventListener('click', () => $('#defModal').classList.add('hidden'));
$('#defModal').addEventListener('click', e => { if (e.target.id === 'defModal') e.target.classList.add('hidden'); });
$('#closeBanner').addEventListener('click', () => $('#lawyerBanner').classList.add('hidden'));

/* ============================================================
   تحليل الذكاء الاصطناعي (Gemini عبر خادم Vercel)
   ============================================================ */
function renderAnalysis(text) {
  return `<div class="ai-card">
    <div class="ai-card-head"><span aria-hidden="true">🤖</span> تحليل استرشادي</div>
    <div class="ai-card-body">${esc(text).replace(/\n/g, '<br>')}</div>
    <a class="btn btn-appeal ai-wa" target="_blank" rel="noopener"
       href="${waLink('أرغب في مناقشة تحليل حالتي مع محامٍ مختص.')}">
      ناقش هذا مع محامٍ مختص
    </a>
  </div>`;
}

async function runAnalysis(i) {
  const c = state.children[i];
  const out = document.getElementById('analyzeOut-' + i);
  const btn = panel.querySelector(`[data-analyze="${i}"]`);
  if (!c.objection || c.objection.trim().length < 10) { showToast('اكتب أسبابك أولًا (10 أحرف على الأقل).'); return; }

  if (out) out.innerHTML = `<div class="ai-loading">جارٍ التحليل…</div>`;
  if (btn) btn.disabled = true;

  try {
    const r = state.results[i];
    const res = await fetch(CONFIG.ANALYZE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        objection: c.objection,
        childName: c.name || ('المحضون رقم ' + (i + 1)),
        currentWinner: r ? r.winnerLabel : '',
        age: c.age,
      }),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      if (out) out.innerHTML = `<p class="note danger">${esc(data.error || 'تعذّر التحليل حاليًا.')} يمكنك التواصل مع المحامي مباشرة.</p>`;
    } else {
      c.analysis = data.analysis;
      if (out) out.innerHTML = renderAnalysis(data.analysis);
    }
  } catch (e) {
    if (out) out.innerHTML = `<p class="note danger">تعذّر الاتصال بخدمة التحليل. تأكد من نشر الموقع على Vercel، أو تواصل مع المحامي مباشرة.</p>`;
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ============================================================
   ربط أزرار واتساب الثابتة
   ============================================================ */
(function wireWhatsApp() {
  const fab = document.getElementById('waFab');
  if (fab) fab.href = waLink();
  const banner = document.getElementById('bannerWa');
  if (banner) banner.href = waLink('وصلتني إحالة من الكاشف لوجود نقطة تحتاج تحققًا (غير متأكد).');
})();

/* ============================================================
   عداد المستخدمين الحقيقي
   ============================================================ */
(async function visitorCounter() {
  const el = document.getElementById('vcNum');
  if (!el) return;
  try {
    // نزيد العداد مرة واحدة لكل جلسة متصفح
    const isNew = !sessionStorage.getItem('kashif_counted');
    const method = isNew ? 'POST' : 'GET';
    const res = await fetch(CONFIG.COUNTER_ENDPOINT, { method });
    const data = await res.json();
    if (isNew) sessionStorage.setItem('kashif_counted', '1');
    if (data && typeof data.count === 'number') {
      el.textContent = data.count.toLocaleString('ar-EG');
    } else {
      // العداد غير مفعّل بعد
      document.getElementById('visitorCounter').style.display = 'none';
    }
  } catch (e) {
    document.getElementById('visitorCounter').style.display = 'none';
  }
})();

render();
