/* ========== عناصر DOM ========== */
const resultBox     = document.getElementById('resultBox');
const copyBtn       = document.getElementById('copyBtn');
const copyToast     = document.getElementById('copyToast');

const receiverName  = document.getElementById('receiverName');
const receiverCode  = document.getElementById('receiverCode');
const deputyName    = document.getElementById('deputyName');
const deputyCode    = document.getElementById('deputyCode');
const receiverErr   = document.getElementById('receiverErr');
const deputyErr     = document.getElementById('deputyErr');

const dropArea      = document.getElementById('dropArea');
const imgInput      = document.getElementById('imgInput');

const rowsEl        = document.getElementById('rows');
const addRowBtn     = document.getElementById('addRowBtn');

const clearBtn      = document.getElementById('clearBtn');

const drawer        = document.getElementById('drawer');
const drawerBackdrop= document.getElementById('drawerBackdrop');
const drawerClose   = document.getElementById('drawerClose');
const drawerSave    = document.getElementById('drawerSave');
const dName         = document.getElementById('dName');
const dCode         = document.getElementById('dCode');
const dLoc          = document.getElementById('dLoc');

let editingIndex = null;   // null = إضافة، رقم = تعديل

/* ========== بيانات ========== */
let rows = []; // {name, code, loc}


/* ========== انترو ========== */
window.addEventListener('load', () => {
  // مجرد تحميل، الانترو يختفي بأنيميشن CSS
});

/* ========== التوست ========== */
function showToast() {
  copyToast.style.opacity = '1';
  setTimeout(() => copyToast.style.opacity = '0', 1200);
}

/* ========== نسخ النتيجة ========== */
copyBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(resultBox.value || '')
    .then(showToast);
});

/* ========== التحقق من المستلم/النائب ========== */
function checkNames() {
  const rOk = receiverName.value.trim() && receiverCode.value.trim();
  const dOk = deputyName.value.trim()   && deputyCode.value.trim();
  receiverErr.style.display = rOk ? 'none' : 'block';
  deputyErr.style.display   = dOk ? 'none' : 'block';
  return rOk && dOk;
}

/* ========== توليد النتيجة ========== */


function buildResult() {
  if (!checkNames()) return;

  const recCode = normalizeCode(receiverCode.value || '');

  // تنظيف وترتيب
  const cleaned = (rows || []).map(r => ({
    ...r,
    name: (r.name || '').trim(),
    code: normalizeCode(r.code || ''),
    loc:  (r.loc || 'لوس').trim(),
    status: (r.status || 'active')
  }))
  .filter(r => r.name && r.code && isAllowedCode(r.code) && r.code !== recCode);

  // افصل خارج الخدمة/نشط
  const active = cleaned.filter(r => r.status !== 'out');
  const outSvc = cleaned.filter(r => r.status === 'out');

  // إزالة التكرار حسب الكود
  function uniqByCode(list){
    const m = new Map();
    list.forEach(r => { if (!m.has(r.code)) m.set(r.code, r); });
    return Array.from(m.values());
  }
  const activeUniq = uniqByCode(active);
  const outUniq    = uniqByCode(outSvc);

  const groups = { 'لوس': [], 'ساندي': [], 'بوليتو': [] };

  activeUniq.forEach(r => {
    const loc = (r.loc === 'لوس' || r.loc === 'ساندي' || r.loc === 'بوليتو') ? r.loc : 'لوس';
    groups[loc].push(fmtNameCode(r.name, r.code));
  });

  const recLine = `المستلم : ${fmtNameCode(receiverName.value.trim(), normalizeCode(receiverCode.value))}`;
  const depLine = `النائب : ${fmtNameCode(deputyName.value.trim(), normalizeCode(deputyCode.value))}`;

  const countActive = activeUniq.length;
  const outCount = outUniq.length;

  const out = [
    '📌 استلام العمليات 📌',
    '',
    recLine,
    '',
    depLine,
    '',
    `عدد و اسماء الوحدات الاسعافيه في الميدان :{${countActive}}`,
    '',
    '🏥 مستشفى لوس',
    ...(groups['لوس'].length ? groups['لوس'] : ['—']),
    '',
    '🏥 مستشفى ساندي',
    ...(groups['ساندي'].length ? groups['ساندي'] : ['—']),
    '',
    '🏥 مستشفى بوليتو',
    ...(groups['بوليتو'].length ? groups['بوليتو'] : ['—']),
    '',
    `خارج الخدمة : (${outCount})`,
    '',
    '🎙️ تم استلام العمليات و جاهزون للتعامل مع البلاغات',
    '',
    'الملاحظات : تحديث'
  ].join('\n');

  resultBox.value = out;
}



/* ========== رسم صف ========== */
function renderRows(){
  rowsEl.innerHTML = '';
  rows.forEach((r, i) => {
    const row = document.createElement('div');
    row.className = 'row-item';

    const chipCode = document.createElement('div');
    chipCode.className = 'chip';
    chipCode.textContent = r.code || '—';

    const nameBox = document.createElement('div');
    nameBox.className = 'chip';
    nameBox.textContent = r.name;

    const chipLoc = document.createElement('div');
    chipLoc.className = 'chip';
    chipLoc.textContent = r.loc;

    const editBtn = document.createElement('button');
    editBtn.className = 'btn';
    editBtn.textContent = 'تعديل';
    editBtn.addEventListener('click', ()=> openDrawer(i));

    const delBtn = document.createElement('button');
    delBtn.className = 'btn del';
    delBtn.textContent = 'حذف';
    delBtn.addEventListener('click', ()=>{
      rows.splice(i,1);
      renderRows();
      buildResult();
    });

    row.append(chipCode, nameBox, chipLoc, editBtn, delBtn);
    rowsEl.appendChild(row);
  });
}

/* ========== إضافة سطر (زر) ========== */
addRowBtn.addEventListener('click', ()=> openDrawer(null));

/* ========== الدروار: فتح/إغلاق ========== */
function openDrawer(index){
  editingIndex = index;
  if (index == null){
    dName.value = ''; dCode.value = '';
    dLoc.value  = 'لوس';
  } else{
    const r = rows[index];
    dName.value = r.name;
    dCode.value = r.code;    dLoc.value  = r.loc;
  }
  drawer.classList.add('open');
  drawerBackdrop.classList.add('show');
}
function closeDrawer(){
  drawer.classList.remove('open');
  drawerBackdrop.classList.remove('show');
}
drawerClose.addEventListener('click', closeDrawer);
drawerBackdrop.addEventListener('click', closeDrawer);

/* ========== حفظ من الدروار ========== */
drawerSave.addEventListener('click', ()=>{
  const prevStatus = (editingIndex != null && rows[editingIndex] && rows[editingIndex].status) ? rows[editingIndex].status : 'active';
  const r = {
    name: dName.value.trim(),
    code: normalizeCode(dCode.value),
    loc:  dLoc.value,
    status: prevStatus
  };
  if(!r.name){ dName.focus(); return; }
  if(!r.code || !isAllowedCode(r.code)){ dCode.focus(); return; }

  if (editingIndex == null) rows.push(r);
  else rows[editingIndex] = r;

  closeDrawer();
  renderRows();
  buildResult();
});

/* ========== تفريغ الكل ========== */
clearBtn.addEventListener('click', ()=>{
  if (!confirm('سيتم مسح جميع البيانات والنتيجة. هل أنت متأكد؟')) return;
  receiverName.value = '';
  receiverCode.value = '';
  deputyName.value   = '';
  deputyCode.value   = '';
  rows = [];
  renderRows();
  resultBox.value = '';
});

/* ========== OCR: لصق/رفع/سحب ========== */
function handleFiles(files){
  const f = files?.[0];
  if (f) runOCR(f);
}
imgInput.addEventListener('change', e=> handleFiles(e.target.files));

/* لصق */
window.addEventListener('paste', e=>{
  const items = e.clipboardData?.items || [];
  for (const it of items){
    if (it.type?.startsWith('image/')){
      handleFiles([it.getAsFile()]);
      e.preventDefault();
      break;
    }
  }
});

/* سحب وإفلات */
;['dragenter','dragover'].forEach(ev=>{
  dropArea.addEventListener(ev, e=>{
    e.preventDefault(); e.stopPropagation();
    dropArea.classList.add('dragging');
  }, false);
});
;['dragleave','drop'].forEach(ev=>{
  dropArea.addEventListener(ev, e=>{
    e.preventDefault(); e.stopPropagation();
    dropArea.classList.remove('dragging');
  }, false);
});
dropArea.addEventListener('drop', e=>{
  handleFiles(e.dataTransfer?.files);
});

/* ========== OCR ========== */

async function runOCR(file){
  dropArea.textContent = '... جاري استخراج النص ...';
  const mode = document.querySelector('input[name="mergeMode"]:checked')?.value || 'replace';

  try{
    // صورة ملوّنة بنفس القياس لفحص النقاط
    const colorCanvas = await loadScaledCanvas(file);

    // صورة رمادية لـ OCR (كما هو)
    const pre = await preprocessImage(file);

    const attemptRecognize = async (psm)=>{
      const opts = {
        logger: m => {
          if (m.status==='recognizing text'){
            dropArea.textContent = `... جاري الاستخراج ${Math.round((m.progress||0)*100)}%`;
          }
        }
      };
      if (psm != null){
        opts.tessedit_pageseg_mode = psm;
        opts.preserve_interword_spaces = 1;
      }

      const { data } = await Tesseract.recognize(pre, 'ara+eng', opts);

      const statusMap = buildStatusMap(data.words || [], colorCanvas);

      const lines = (data.text||'').split('\n')
        .map(cleanLine)
        .filter(Boolean);

      // استخراج من النص (غالباً يعطي كل الأسطر بدون نقص)
      const parsedText = lines
        .map(line => parseLine(line, statusMap))
        .filter(p => p && p.name && p.code && isAllowedCode(p.code));

      // استخراج إضافي من words (لزيادة الالتقاط عند بعض الصور)
      const parsedWords = parseFromWords(data.words || [], statusMap, colorCanvas);

      // دمج بدون تكرار
      const mMap = new Map();
      [...parsedText, ...parsedWords].forEach(p=>{
        const k = p.code + '::' + p.name;
        if (!mMap.has(k)) mMap.set(k, p);
      });

      return { count: parsedText.length, parsed: Array.from(mMap.values()) };
    };

    // محاولة ذكية: جرّب وضع افتراضي ثم PSM عند الحاجة واختر الأفضل
    let best = await attemptRecognize(null);
    if (best.count < 10){
      const a6 = await attemptRecognize(6);
      if (a6.count > best.count) best = a6;
      const a4 = await attemptRecognize(4);
      if (a4.count > best.count) best = a4;
      const a11 = await attemptRecognize(11);
      if (a11.count > best.count) best = a11;
    }

    const parsed = best.parsed;

    if (mode==='replace') rows = parsed;
    else rows = rows.concat(parsed);

    renderRows();
    buildResult();
  } catch(e){
    console.error(e);
    alert('تعذّر استخراج النص. جرّب صورة أوضح.');
  } finally{
    dropArea.innerHTML = `اسحب وأفلت صورة هنا، أو الصقها بـ <b>Ctrl+V</b>`;
  }
}


/* تنظيف سطر */
function cleanLine(s){
  s = s.replace(/[\u200E\u200F\u202A-\u202E]/g,''); // علامات اتجاه
  s = s.replace(/[“”\"';:،؛]/g,' ').replace(/\s+/g,' ').trim();
  return s;
}

/* تطبيع الكود */
function normalizeCode(t){
  if (!t) return '';
  t = String(t).toUpperCase().replace(/[Oo]/g,'0').replace(/[Il]/g,'1').trim();
  t = t.replace(/\s+/g,'');
  const m = t.match(/^([A-Z]{1,3})-?(\d{1,4})$/);
  if (m) return m[1] + m[2];
  return t;
}

/* ========== أدوات الأكواد/اتجاه النص ========== */
const RLI = '\u2067', LRI = '\u2066', PDI = '\u2069'; // isolates (تمنع انقلاب العربي مع الأكواد)
function fmtNameCode(name, code){
  const n = (name||'').trim();
  const c = (code||'').trim();
  return `${RLI}${n}${PDI} | ${LRI}${c}${PDI}`;
}

// الأكواد المسموحة فقط
const ALLOWED_CODE_RE = /\b(DS|DA|AD|D|N|C|T|V|A)\s*[-–—]?\s*([0-9IlOo]{1,3})\b/i;

function extractAllowedCode(s){
  if(!s) return '';
  const t = String(s).replace(/\s+/g,' ').trim();
  const m = t.match(ALLOWED_CODE_RE);
  if (!m) return '';
  return normalizeCode((m[1]||'').toUpperCase() + (m[2]||''));
}
function isAllowedCode(code){
  return !!extractAllowedCode(code);
}

/* ========== تحميل صورة ملوّنة بنفس القياس (للتحقق من النقاط) ========== */
function loadScaledCanvas(file){
  return new Promise((resolve, reject)=>{
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = ()=>{
      const maxW = 2400;
      const minW = 1100;
      let w=img.width, h=img.height;
      // تكبير الصور الصغيرة (مثل قصّ القائمة الضيق) لتحسين OCR
      if (w < minW){ h=Math.round(h*(minW/w)); w=minW; }
      if (w>maxW){ h=Math.round(h*(maxW/w)); w=maxW; }
      const c = document.createElement('canvas'); c.width=w; c.height=h;
      const ctx = c.getContext('2d', { willReadFrequently:true });
      ctx.drawImage(img,0,0,w,h);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = e=>{ URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

function sampleDotStatus(colorCanvas, y){
  const ctx = colorCanvas.getContext('2d', { willReadFrequently:true });
  const w = colorCanvas.width, h = colorCanvas.height;

  const cx = Math.floor(w * 0.94);
  const cy = Math.max(0, Math.min(h-1, Math.floor(y)));
  const r = 8;

  const x0 = Math.max(0, cx - r);
  const y0 = Math.max(0, cy - r);
  const x1 = Math.min(w, cx + r);
  const y1 = Math.min(h, cy + r);

  const img = ctx.getImageData(x0, y0, x1-x0, y1-y0);
  const d = img.data;

  let R=0,G=0,B=0, n=0;
  for (let i=0;i<d.length;i+=4){
    const rr=d[i], gg=d[i+1], bb=d[i+2], a=d[i+3];
    if (a<200) continue;
    const lum = 0.2126*rr + 0.7152*gg + 0.0722*bb;
    if (lum < 25) continue;
    R+=rr; G+=gg; B+=bb; n++;
  }
  if (!n) return 'unknown';
  R/=n; G/=n; B/=n;

  if (G > R + 25 && G > B + 15) return 'active';
  if (R > G + 25 && R > B + 15) return 'out';
  return 'unknown';
}

function buildStatusMap(words, colorCanvas){
  const map = new Map(); // code -> status
  (words||[]).forEach(w=>{
    const txt = (w.text||'').trim();
    const code = extractAllowedCode(txt);
    if (!code) return;
    const bbox = w.bbox || {};
    const y = ((bbox.y0||0) + (bbox.y1||0)) / 2;
    const st = sampleDotStatus(colorCanvas, y);
    if (st !== 'unknown') map.set(code, st);
  });
  return map;
}


/* قراءة سطر (اسم/كود) */


function parseLine(line, statusMap){
  let name='', code='';
  line = (line||'').trim();
  if (!line) return null;

  // التقط الكود من أي مكان
  code = extractAllowedCode(line);

  // دعم "اسم | كود" أو "كود | اسم"
  if (line.includes('|')){
    const [a,b] = line.split('|').map(s=>s.trim());
    const ca = extractAllowedCode(a);
    const cb = extractAllowedCode(b);
    if (ca && !cb) { code = ca; name = b.replace(ALLOWED_CODE_RE,'').trim() || b; }
    else if (cb && !ca) { code = cb; name = a.replace(ALLOWED_CODE_RE,'').trim() || a; }
    else {
      name = (a + ' ' + b).replace(ALLOWED_CODE_RE,' ').trim();
    }
  } else {
    if (code){
      name = line.replace(ALLOWED_CODE_RE,' ').trim();
    } else {
      // fallback: آخر توكن
      const parts = line.split(/\s+/);
      const last  = parts[parts.length-1];
      const c2 = extractAllowedCode(last);
      if (c2){
        code = c2;
        name = parts.slice(0,-1).join(' ');
      } else {
        name = line;
      }
    }
  }

  name = cleanLine(name).trim();
  // إزالة أرقام/نقاط العمود الجانبي (مثل 3 أو 3.3)
  name = name.replace(/^\s*\d+(?:\.\d+)?\s+/,'').trim();
  if (!name && line) name = cleanLine(line);

  const status = (statusMap && code && statusMap.get(code)) ? statusMap.get(code) : 'active';

  return { name, code, loc:'لوس', status };
}





/* ========== استخراج أدق من words (بدون حد ثابت) ========== */
function buildWordLines(words){
  const tol = 30;
  const buckets = [];
  for (const w of (words || [])){
    const t0 = (w.text || '').trim();
    if (!t0) continue;
    // تجاهل أرقام العمود الجانبي (3 / 3.3) وأي رموز منفصلة
    if (/^\d+(?:\.\d+)?$/.test(t0)) continue;

    const y = (w.bbox?.y0 ?? 0);
    let b = buckets.find(x => Math.abs(x.y - y) <= tol);
    if (!b){ b = { y, items: [] }; buckets.push(b); }
    b.items.push({ text: t0, x: (w.bbox?.x0 ?? 0) });
  }
  buckets.sort((a,b)=>a.y-b.y);
  for (const b of buckets){
    // ترتيب RTL: الكلمات العربية نقرأها من اليمين لليسار غالباً
    b.items.sort((a,b)=>b.x-a.x);
  }
  return buckets;
}

function extractCodeFromItems(items){
  if (!items || !items.length) return '';
  // جرّب من سطر كامل
  const line1 = items.map(x=>x.text).join(' ');
  let c = extractAllowedCode(line1);
  if (c) return c;

  // جرّب بدون مسافات
  const line2 = items.map(x=>x.text).join('');
  c = extractAllowedCode(line2);
  if (c) return c;

  // جرّب دمج توكنات متجاورة (لو OCR فصل DS و 2 مثلا)
  for (let i=0;i<items.length-1;i++){
    const pair = (items[i].text + items[i+1].text);
    c = extractAllowedCode(pair);
    if (c) return c;
  }
  return '';
}

function extractArabicNameFromItems(items, code){
  if (!items || !items.length) return '';
  const parts = [];
  for (const it of items){
    const t = String(it.text || '');
    if (!/[\u0600-\u06FF]/.test(t)) continue; // عربي فقط
    parts.push(t);
  }
  let name = parts.join(' ');
  // احذف الكود لو كان داخل النص
  if (code){
    name = name.replace(ALLOWED_CODE_RE, ' ');
  }
  name = cleanLine(name).trim();
  name = name.replace(/^\s*\d+(?:\.\d+)?\s+/,'').trim();
  return name;
}

function parseFromWords(words, statusMap, colorCanvas){
  const buckets = buildWordLines(words);
  const out = [];
  for (const b of buckets){
    const code = extractCodeFromItems(b.items);
    if (!code) continue;
    if (!isAllowedCode(code)) continue;

    const name = extractArabicNameFromItems(b.items, code);
    if (!name || name.length < 2) continue;

    let status = 'active';
    if (colorCanvas){
      const st = sampleDotStatus(colorCanvas, b.y);
      if (st !== 'unknown') status = st;
      else if (statusMap && statusMap.get(code)) status = statusMap.get(code);
    } else if (statusMap && statusMap.get(code)) {
      status = statusMap.get(code);
    }
    out.push({ name, code, loc:'لوس', status });
  }

  // unique by code+name
  const seen = new Set();
  return out.filter(r=>{
    const k = r.code + '::' + r.name;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}



/* تحسين صورة (رمادي/تباين بسيط) */
function preprocessImage(file){
  return new Promise((resolve, reject)=>{
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = ()=>{
      const maxW = 2400;
      const minW = 1100;
      let w=img.width, h=img.height;
      // تكبير الصور الصغيرة (مثل قصّ القائمة الضيق) لتحسين OCR
      if (w < minW){ h=Math.round(h*(minW/w)); w=minW; }
      if (w>maxW){ h=Math.round(h*(maxW/w)); w=maxW; }
      const c = document.createElement('canvas'); c.width=w; c.height=h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img,0,0,w,h);
      const data = ctx.getImageData(0,0,w,h);
      const d = data.data;
      for (let i=0;i<d.length;i+=4){
        const g = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
        d[i]=d[i+1]=d[i+2]=g;
      }
      ctx.putImageData(data,0,0);
      c.toBlob(b=>{ URL.revokeObjectURL(url); resolve(b); }, 'image/png', 0.95);
    };
    img.onerror = e=>{ URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

/* تحديث النتيجة عند تغيّر حقول الأسماء */
[receiverName,receiverCode,deputyName,deputyCode]
  .forEach(el=> el.addEventListener('input', buildResult));