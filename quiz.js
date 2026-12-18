/* ============================================================
   HSK4 Bài Tập — quiz.js dùng chung cho mọi bai*.html
   Mỗi bài chỉ cần khai báo window.LESSON (xem bai1.html) rồi
   gọi HSK4.mount().
   ============================================================ */
(function(){
'use strict';

/* Audio bài khoá (nguyên file, không cắt). Thử lần lượt: thư mục audio/ của
   repo này, rồi web giáo trình newhsk4 (GitHub Pages), rồi raw GitHub. */
var AUDIO_BASES = [
  'audio/',
  'https://quethu-chiuchiu.github.io/newhsk4/audio/',
  'https://raw.githubusercontent.com/quethu-chiuchiu/newhsk4/main/audio/'
];
if (window.HSK4_AUDIO_BASES) AUDIO_BASES = window.HSK4_AUDIO_BASES;

var L, players = {}, stopTimer = null, playingBtn = null;
var registry = { listening: [], reading: [], writing: [] };

function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function el(tag, cls, html){ var e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; return e; }
function fmt(t){ t = Math.max(0, Math.floor(t)); return Math.floor(t/60) + ':' + ('0' + (t%60)).slice(-2); }
function norm(s){ return String(s || '').replace(/[\s，,。.！!？?、；;：:“”"'‘’（）()]/g, ''); }

/* ---------------- AUDIO ---------------- */
function getPlayer(key){
  if (players[key]) return players[key];
  var a = new Audio();
  a.preload = 'auto';
  a._baseIdx = 0;
  a.src = AUDIO_BASES[0] + L.audio[key];
  a.addEventListener('error', function(){
    if (a._baseIdx < AUDIO_BASES.length - 1){
      a._baseIdx++;
      var pending = a._pending;
      a.src = AUDIO_BASES[a._baseIdx] + L.audio[key];
      if (pending) startAt(a, pending.s, pending.e, pending.btn);
    } else if (playingBtn){
      playingBtn.classList.remove('playing');
      alert('Không tải được file nghe ' + L.audio[key] + '. Anh/chị kiểm tra mạng rồi thử lại nhé.');
    }
  });
  players[key] = a;
  return a;
}
function stopAll(){
  clearInterval(stopTimer);
  Object.keys(players).forEach(function(k){ players[k].pause(); });
  if (playingBtn){ playingBtn.classList.remove('playing'); playingBtn = null; }
}
function startAt(a, s, e, btn){
  a._pending = { s: s, e: e, btn: btn };
  var go = function(){
    try { a.currentTime = s; } catch(err){}
    a.play().then(function(){ a._pending = null; }).catch(function(){});
    clearInterval(stopTimer);
    stopTimer = setInterval(function(){
      if (a.currentTime >= e || a.ended){ stopAll(); }
    }, 80);
  };
  if (a.readyState >= 1) go();
  else a.addEventListener('loadedmetadata', go, { once: true });
}
function playSeg(seg, btn){
  if (playingBtn === btn){ stopAll(); return; }
  stopAll();
  var a = getPlayer(seg.f);
  playingBtn = btn; btn.classList.add('playing');
  startAt(a, seg.s, seg.e, btn);
}
function segButton(seg, label){
  var b = el('button', 'seg-btn', '▶ ' + esc(label || 'Nghe đoạn') + ' <small>(' + fmt(seg.s) + '–' + fmt(seg.e) + ')</small>');
  b.type = 'button';
  b.addEventListener('click', function(){ playSeg(seg, b); });
  return b;
}
function scriptHtml(seg){
  if (!seg || !seg.script) return '';
  return '<div class="script zh">' + seg.script.map(function(line){
    return line[0] ? '<p><span class="who">' + esc(line[0]) + '：</span>' + esc(line[1]) + '</p>' : '<p>' + esc(line[1]) + '</p>';
  }).join('') + '</div>';
}

/* ---------------- QUESTION BUILDERS ---------------- */
var counter = 0;

function qShell(item){
  counter++;
  var box = el('div', 'q');
  var head = el('div', 'q-head');
  head.appendChild(el('div', 'q-num', String(counter)));
  var body = el('div', 'q-body');
  head.appendChild(body);
  box.appendChild(head);
  var fb = el('div', 'fb');
  body._fb = fb;
  return { box: box, body: body, fb: fb, num: counter };
}

function optButtons(opts, onPick, oneCol){
  var wrap = el('div', 'opts' + (oneCol ? ' one-col' : ''));
  var btns = opts.map(function(o){
    var b = el('button', 'opt', '<span class="k">' + o.k + '</span><span class="zh">' + esc(o.t) + '</span>');
    b.type = 'button';
    b.dataset.k = o.k;
    b.addEventListener('click', function(){
      if (wrap.classList.contains('graded')) return;
      btns.forEach(function(x){ x.classList.toggle('sel', x === b); });
      onPick(o.k);
    });
    wrap.appendChild(b);
    return b;
  });
  wrap._btns = btns;
  return wrap;
}

function markOpts(wrap, picked, ans){
  wrap.classList.add('graded');
  wrap._btns.forEach(function(b){
    b.classList.remove('sel');
    if (b.dataset.k === ans) b.classList.add('right');
    else if (b.dataset.k === picked) b.classList.add('bad');
  });
}
function clearOpts(wrap){
  wrap.classList.remove('graded');
  wrap._btns.forEach(function(b){ b.classList.remove('sel', 'right', 'bad'); });
}

function feedback(fb, ok, html){
  fb.className = 'fb show ' + (ok === true ? 'ok' : ok === false ? 'no' : 'info');
  fb.innerHTML = html;
}

/* Đúng / Sai */
function buildTF(item, tab){
  var s = qShell(item), picked = null;
  if (item.seg) s.body.appendChild(segButton(item.seg));
  s.body.appendChild(el('div', 'q-text zh', '<span class="star">★</span>' + esc(item.stmt)));
  var wrap = optButtons([{k:'✓', t:'Đúng（对）'}, {k:'✗', t:'Sai（错）'}], function(k){ picked = k; });
  s.body.appendChild(wrap);
  s.body.appendChild(s.fb);
  var ans = item.ans ? '✓' : '✗';
  registry[tab].push({
    auto: true, box: s.box, num: s.num,
    info: function(){ return { q: '★ ' + item.stmt, mine: picked ? (picked === '✓' ? 'Đúng' : 'Sai') : '', ans: item.ans ? 'Đúng' : 'Sai' }; },
    grade: function(){
      var ok = picked === ans;
      markOpts(wrap, picked, ans);
      feedback(s.fb, ok, (ok ? '✔ Chính xác. ' : '✘ Đáp án: <b>' + (item.ans ? 'Đúng' : 'Sai') + '</b>. ') + esc(item.vi || '') + scriptHtml(item.seg));
      return ok;
    },
    reset: function(){ picked = null; clearOpts(wrap); }
  });
  return s.box;
}

/* Trắc nghiệm A-D */
function buildMC(item, tab, showSeg){
  var s = qShell(item), picked = null;
  if (item.seg && showSeg !== false) s.body.appendChild(segButton(item.seg));
  if (item.passage) s.body.appendChild(el('div', 'passage zh', esc(item.passage)));
  if (item.q) s.body.appendChild(el('div', 'q-text zh', (item.star ? '<span class="star">★</span>' : '') + esc(item.q)));
  var long = item.opts.some(function(o){ return o.t.length > 9; });
  var wrap = optButtons(item.opts, function(k){ picked = k; }, long);
  s.body.appendChild(wrap);
  s.body.appendChild(s.fb);
  registry[tab].push({
    auto: true, box: s.box, num: s.num,
    info: function(){ var t = function(k){ var o = item.opts.filter(function(x){ return x.k === k; })[0]; return o ? k + '. ' + o.t : ''; }; return { q: (item.q || '').replace(/^问：/, ''), mine: t(picked), ans: t(item.ans) }; },
    grade: function(){
      var ok = picked === item.ans;
      markOpts(wrap, picked, item.ans);
      feedback(s.fb, ok, (ok ? '✔ Chính xác. ' : '✘ Đáp án đúng: <b>' + item.ans + '</b>. ') + esc(item.vi || '') + (showSeg === false ? '' : scriptHtml(item.seg)));
      return ok;
    },
    reset: function(){ picked = null; clearOpts(wrap); }
  });
  return s.box;
}

/* Nhóm nhiều câu chung 1 đoạn nghe / 1 bài đọc */
function buildGroup(g, tab, builder){
  var frag = el('div', 'group');
  var first = counter + 1, last = counter + g.items.length;
  if (g.seg) frag.appendChild(segButton(g.seg, 'Nghe đoạn cho câu ' + first + '–' + last));
  if (g.passage) frag.appendChild(el('div', 'passage zh', esc(g.passage)));
  g.items.forEach(function(it){ frag.appendChild(builder(it, tab, false)); });
  if (g.seg){
    var sc = el('div', 'fb info', '<b>Lời thoại đoạn nghe:</b>' + scriptHtml(g.seg));
    frag.appendChild(sc);
    registry[tab].push({ auto: false, extra: true,
      grade: function(){ sc.classList.add('show'); },
      reset: function(){ sc.classList.remove('show'); } });
  }
  return frag;
}

/* Chọn từ điền chỗ trống (ngân hàng từ chung) */
function buildFill(item, tab, bank){
  var s = qShell(item);
  var sel = el('select', 'blank-sel zh');
  sel.innerHTML = '<option value="">（ ? ）</option>' + bank.map(function(b){ return '<option value="' + b.k + '">' + b.k + ' ' + esc(b.w) + '</option>'; }).join('');
  var parts = item.text.split('＿＿');
  var line = el('div', 'q-text zh');
  line.appendChild(document.createTextNode(parts[0]));
  line.appendChild(sel);
  line.appendChild(document.createTextNode(parts[1] || ''));
  s.body.appendChild(line);
  s.body.appendChild(s.fb);
  registry[tab].push({
    auto: true, box: s.box, num: s.num,
    info: function(){ var t = function(k){ var o = bank.filter(function(x){ return x.k === k; })[0]; return o ? k + '. ' + o.w : ''; }; return { q: item.text.replace('＿＿', '（ ）'), mine: t(sel.value), ans: t(item.ans) }; },
    grade: function(){
      var ok = sel.value === item.ans;
      sel.disabled = true;
      var w = bank.filter(function(b){ return b.k === item.ans; })[0];
      feedback(s.fb, ok, (ok ? '✔ Chính xác. ' : '✘ Đáp án đúng: <b>' + item.ans + ' ' + esc(w.w) + '</b>. ') + esc(item.vi || ''));
      return ok;
    },
    reset: function(){ sel.disabled = false; sel.value = ''; }
  });
  return s.box;
}

/* Bấm lần lượt các mảnh để xếp thứ tự (dùng cho ABC và sắp xếp từ) */
function buildSequencer(body, pieces, showKey){
  var order = [];
  var chips = el('div', 'chips');
  var line = el('div', 'answer-line zh');
  var api = { locked: false };
  var chipBtns = pieces.map(function(p, i){
    var b = el('button', 'chip zh', (showKey ? '<span class="k">' + p.k + '</span>' : '') + esc(p.t));
    b.type = 'button';
    b.addEventListener('click', function(){
      if (api.locked || order.indexOf(i) >= 0) return;
      order.push(i); render();
    });
    chips.appendChild(b);
    return b;
  });
  function render(){
    line.innerHTML = '';
    if (!order.length) line.appendChild(el('span', 'placeholder', 'Bấm lần lượt vào các mảnh ở trên để xếp câu…'));
    order.forEach(function(i, pos){
      var piece = el('span', 'piece', (showKey ? '<b>' + pieces[i].k + '</b> ' : '') + esc(pieces[i].t));
      piece.title = 'Bấm để bỏ mảnh này';
      piece.addEventListener('click', function(){ if (api.locked) return; order.splice(pos, 1); render(); });
      line.appendChild(piece);
    });
    chipBtns.forEach(function(b, i){ b.classList.toggle('used', order.indexOf(i) >= 0); });
  }
  var clear = el('button', 'mini-btn', '↺ Xếp lại');
  clear.type = 'button';
  clear.addEventListener('click', function(){ if (!api.locked){ order = []; render(); } });
  body.appendChild(chips); body.appendChild(line); body.appendChild(clear);
  render();
  api.keys = function(){ return order.map(function(i){ return pieces[i].k; }).join(''); };
  api.text = function(){ return order.map(function(i){ return pieces[i].t; }).join(''); };
  api.reset = function(){ order = []; api.locked = false; render(); };
  return api;
}

/* Sắp xếp A B C */
function buildOrder(item, tab){
  var s = qShell(item);
  var seq = buildSequencer(s.body, item.pieces, true);
  s.body.appendChild(s.fb);
  registry[tab].push({
    auto: true, box: s.box, num: s.num,
    info: function(){ return { q: item.pieces.map(function(p){ return p.k + '. ' + p.t; }).join('　'), mine: seq.keys(), ans: item.ans }; },
    grade: function(){
      seq.locked = true;
      var ok = seq.keys() === item.ans;
      var full = item.ans.split('').map(function(k){ return item.pieces.filter(function(p){ return p.k === k; })[0].t; }).join('');
      feedback(s.fb, ok, (ok ? '✔ Chính xác: <b>' + item.ans + '</b>. ' : '✘ Thứ tự đúng: <b>' + item.ans + '</b>. ') + '<div class="zh-line zh">' + esc(full) + '</div>' + esc(item.vi || ''));
      return ok;
    },
    reset: function(){ seq.reset(); }
  });
  return s.box;
}

/* Viết phần 1: sắp xếp từ thành câu */
function buildArrange(item, tab){
  var s = qShell(item);
  var pieces = item.words.map(function(w, i){ return { k: String(i), t: w }; });
  var seq = buildSequencer(s.body, pieces, false);
  s.body.appendChild(s.fb);
  registry[tab].push({
    auto: true, box: s.box, num: s.num,
    info: function(){ return { q: item.words.join(' / '), mine: seq.text(), ans: item.ans[0] }; },
    grade: function(){
      seq.locked = true;
      var mine = norm(seq.text());
      var ok = item.ans.some(function(a){ return norm(a) === mine; });
      feedback(s.fb, ok, (ok ? '✔ Chính xác. ' : '✘ Câu đúng: ') + '<div class="zh-line zh"><b>' + esc(item.ans[0]) + '</b></div>' + esc(item.vi || ''));
      return ok;
    },
    reset: function(){ seq.reset(); }
  });
  return s.box;
}

/* Viết phần 2: nhìn tranh, dùng từ đặt câu (tự đối chiếu câu mẫu) */
function buildPicture(item, tab){
  var s = qShell(item);
  var wrap = el('div', 'pic-wrap');
  var pic = el('div', 'pic');
  var img = new Image();
  img.alt = 'Tranh câu ' + s.num;
  img.onerror = function(){ pic.innerHTML = 'Chưa có ảnh<br><code>' + esc(item.img) + '</code>'; };
  img.src = item.img;
  pic.appendChild(img);
  var side = el('div', 'pic-side');
  side.appendChild(el('div', 'given-word zh', esc(item.word)));
  var inp = el('input', 'sent-input zh');
  inp.type = 'text';
  inp.placeholder = 'Dùng từ “' + item.word + '” viết một câu…';
  side.appendChild(inp);
  wrap.appendChild(pic); wrap.appendChild(side);
  s.body.appendChild(wrap);
  s.body.appendChild(s.fb);
  registry[tab].push({
    auto: false, box: s.box, num: s.num,
    info: function(){ return { q: 'Từ: ' + item.word, mine: inp.value.trim(), ans: item.samples[0] }; },
    grade: function(){
      var v = inp.value.trim();
      var msg;
      if (!v) msg = '✎ Chưa viết câu. ';
      else if (v.indexOf(item.word) < 0) msg = '⚠ Câu chưa dùng từ <b class="zh">' + esc(item.word) + '</b>. ';
      else if (norm(v).length < 5) msg = '⚠ Câu hơi ngắn, thử viết đầy đủ hơn. ';
      else msg = '✔ Đã dùng đúng từ cho sẵn. Anh/chị tự so với câu mẫu nhé. ';
      feedback(s.fb, null, msg + '<div class="zh-line zh">Câu mẫu: <b>' + item.samples.map(esc).join('</b> / <b>') + '</b></div>' + esc(item.vi || ''));
    },
    reset: function(){ inp.value = ''; }
  });
  return s.box;
}

/* ---------------- PARTS / TABS ---------------- */
function buildPart(part, tab){
  var box = el('section', 'part');
  box.appendChild(el('h3', 'part-title', esc(part.title)));
  box.appendChild(el('p', 'part-inst', '<span class="zh">' + esc(part.inst) + '</span><span class="vi">' + esc(part.instVi) + '</span>'));
  if (part.example && part.type === 'picture'){
    var ex = part.example;
    var exBox = el('div', 'q example');
    exBox.innerHTML = '<div class="q-head"><div class="q-num ex-num">例</div><div class="q-body">' +
      '<div class="pic-wrap"><div class="pic"></div><div class="pic-side">' +
      '<div class="given-word zh">' + esc(ex.word) + '</div>' +
      '<div class="ex-answer zh">' + esc(ex.sample) + '</div>' +
      (ex.vi ? '<div class="ex-vi">' + esc(ex.vi) + '</div>' : '') + '</div></div></div></div>';
    var exPic = exBox.querySelector('.pic'), exImg = new Image();
    exImg.alt = 'Tranh ví dụ';
    exImg.onerror = function(){ exPic.innerHTML = 'Chưa có ảnh<br><code>' + esc(ex.img) + '</code>'; };
    exImg.src = ex.img; exPic.appendChild(exImg);
    box.appendChild(exBox);
  }
  if (part.type === 'fill'){
    box.appendChild(el('div', 'bank zh', part.bank.map(function(b){ return '<span><b>' + b.k + '</b> ' + esc(b.w) + '</span>'; }).join('')));
  }
  part.items.forEach(function(it){
    if (it.items){ box.appendChild(buildGroup(it, tab, buildMC)); return; }
    switch (part.type){
      case 'tf': box.appendChild(buildTF(it, tab)); break;
      case 'mc': box.appendChild(buildMC(it, tab)); break;
      case 'fill': box.appendChild(buildFill(it, tab, part.bank)); break;
      case 'order': box.appendChild(buildOrder(it, tab)); break;
      case 'arrange': box.appendChild(buildArrange(it, tab)); break;
      case 'picture': box.appendChild(buildPicture(it, tab)); break;
    }
  });
  return box;
}

var scoreEls = {};
function gradeTab(tab){
  var right = 0, total = 0, manual = 0;
  registry[tab].forEach(function(x){
    var ok = x.grade();
    if (x.auto){
      total++; x.ok = ok; if (ok) right++;
      x.box.classList.remove('correct', 'wrong');
      x.box.classList.add(ok ? 'correct' : 'wrong');
    } else if (!x.extra) manual++;
  });
  var sc = scoreEls[tab];
  if (sc) sc.textContent = 'Đúng ' + right + '/' + total + ' câu' + (manual ? ' (+' + manual + ' câu tự đối chiếu)' : '');
  return { right: right, total: total, manual: manual };
}

function buildToolbar(tab, label){
  var bar = el('div', 'toolbar');
  var g = el('button', 'btn btn-primary', 'Chấm điểm phần ' + label); g.type = 'button';
  var r = el('button', 'btn btn-ghost', 'Làm lại'); r.type = 'button';
  var sc = el('span', 'score');
  scoreEls[tab] = sc;
  g.addEventListener('click', function(){ stopAll(); gradeTab(tab); });
  r.addEventListener('click', function(){
    stopAll();
    registry[tab].forEach(function(x){
      x.reset(); x.ok = undefined;
      if (x.box) x.box.classList.remove('correct', 'wrong');
      if (x.box) x.box.querySelectorAll('.fb').forEach(function(f){ f.className = 'fb'; f.innerHTML = ''; });
    });
    sc.textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  bar.appendChild(g); bar.appendChild(r); bar.appendChild(sc);
  return bar;
}

/* ---------------- TÊN HỌC VIÊN + XUẤT PDF ---------------- */
var NAME_KEY = 'hsk4_baitap_hocvien';
var HOCVIEN_FILE = 'hocvien/danhsachhocvien.txt';
function buildStudentBar(){
  var bar = el('div', 'student-bar');
  bar.innerHTML = '<label for="hv-name">Tên học viên:</label>';
  var saved = '';
  try { saved = localStorage.getItem(NAME_KEY) || ''; } catch(e){}
  var save = function(v){ try { localStorage.setItem(NAME_KEY, v); } catch(e){} };

  /* Mặc định: danh sách thả xuống lấy từ file txt (1 tên/dòng).
     Không tải được file (vd. mở file trên máy) thì đổi sang ô gõ tên. */
  var sel = el('select', 'hv-input'); sel.id = 'hv-name';
  sel.innerHTML = '<option value="">— Đang tải danh sách… —</option>';
  var field = sel;
  bar.appendChild(sel);
  var getName = function(){ return field.value.trim(); };

  function useTextInput(){
    var inp = el('input', 'hv-input'); inp.id = 'hv-name'; inp.type = 'text';
    inp.placeholder = 'Nhập họ tên…'; inp.value = saved;
    inp.addEventListener('input', function(){ save(inp.value.trim()); });
    bar.replaceChild(inp, sel); field = inp;
  }
  fetch(HOCVIEN_FILE, { cache: 'no-cache' })
    .then(function(r){ return r.ok ? r.text() : Promise.reject(); })
    .then(function(text){
      var names = text.split(/\r?\n/).map(function(x){ return x.trim(); })
        .filter(function(x){ return x && x.charAt(0) !== '#'; });
      if (!names.length) return useTextInput();
      sel.innerHTML = '<option value="">— Chọn tên —</option>' + names.map(function(n){
        return '<option' + (n === saved ? ' selected' : '') + '>' + esc(n) + '</option>';
      }).join('');
      sel.addEventListener('change', function(){ save(sel.value); });
    })
    .catch(useTextInput);

  var b = el('button', 'btn btn-primary', '📄 Nộp bài & xuất PDF'); b.type = 'button';
  b.addEventListener('click', function(){
    var name = getName();
    if (!name){ alert('Vui lòng chọn tên học viên trước khi xuất PDF.'); field.focus(); return; }
    exportPdf(name);
  });
  bar.appendChild(b);
  return bar;
}

function GRADED_TABS(){ return TABS.filter(function(t){ return t.id !== 'vocab'; }); }
function exportPdf(name){
  /* Tab Từ vựng (trò chơi) không tính vào bài nộp */
  stopAll();
  var sum = {};
  GRADED_TABS().forEach(function(t){ sum[t.id] = gradeTab(t.id); });
  var allR = 0, allT = 0;
  GRADED_TABS().forEach(function(t){ allR += sum[t.id].right; allT += sum[t.id].total; });
  var now = new Date();
  var d = ('0' + now.getDate()).slice(-2) + '/' + ('0' + (now.getMonth() + 1)).slice(-2) + '/' + now.getFullYear() +
          ' ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
  var html = '<div class="pr-head"><div class="pr-title">Kết quả bài tập HSK4 · ' + esc(L.num) + '</div>' +
    '<div class="zh pr-sub">' + esc(L.titleZh) + ' — ' + esc(L.titleVi) + '</div>' +
    '<table class="pr-info"><tr><td><b>Học viên:</b> ' + esc(name) + '</td><td><b>Ngày làm:</b> ' + d + '</td></tr>' +
    '<tr><td colspan="2"><b>Kết quả:</b> ' +
    GRADED_TABS().map(function(t){ return t.label + ' ' + sum[t.id].right + '/' + sum[t.id].total; }).join(' · ') +
    ' · <b>Tổng ' + allR + '/' + allT + '</b>' +
    (sum.writing.manual ? ' (+ ' + sum.writing.manual + ' câu nhìn tranh giáo viên chấm)' : '') + '</td></tr></table></div>';
  GRADED_TABS().forEach(function(t){
    html += '<h3 class="pr-sec">' + t.label + '</h3><table class="pr-table"><colgroup><col style="width:7%"><col style="width:37%"><col style="width:21%"><col style="width:21%"><col style="width:14%"></colgroup>' +
      '<tr><th>Câu</th><th>Câu hỏi</th><th>Bài làm</th><th>Đáp án</th><th>Kết quả</th></tr>';
    registry[t.id].forEach(function(x){
      if (x.extra || !x.info) return;
      var inf = x.info();
      var res = x.auto ? (x.ok ? '<span class="pr-ok">✔</span>' : '<span class="pr-no">✘</span>') : '<span class="pr-gv">GV chấm: ___</span>';
      html += '<tr><td>' + x.num + '</td><td class="zh">' + esc(inf.q) + '</td><td class="zh">' + (inf.mine ? esc(inf.mine) : '<i>(bỏ trống)</i>') +
        '</td><td class="zh">' + esc(inf.ans) + (x.auto ? '' : ' <small>(câu mẫu)</small>') + '</td><td>' + res + '</td></tr>';
    });
    html += '</table>';
  });
  var sheet = document.getElementById('print-sheet');
  if (!sheet){ sheet = el('div', 'print-sheet'); sheet.id = 'print-sheet'; document.body.appendChild(sheet); }
  sheet.innerHTML = html;
  var oldTitle = document.title;
  document.title = 'KetQua_' + L.id + '_' + name.replace(/\s+/g, '_');
  setTimeout(function(){
    window.print();
    setTimeout(function(){ document.title = oldTitle; }, 500);
  }, 100);
}

/* ---------- Trò chơi Từ vựng "Đố vui tốc độ" (giống site HSK3) ----------
   Mỗi câu hiện 1 từ chữ Hán (ẩn pinyin), chọn nghĩa tiếng Việt trong 4 đáp án,
   8 giây/câu. Đúng liên tiếp được combo. Chọn xong hiện pinyin + nghĩa đúng.
   Điểm cao nhất lưu theo từng bài (localStorage). KHÔNG tính vào Nộp bài/PDF.
   Dữ liệu: L.vocab = [{hz, py, vi}, ...] (生词 của 4 bài khoá, đã bỏ tên riêng). */
var vocabGame = { stop: function(){} };
function buildVocabGame(list){
  var root = el('div', 'part vocab-root');
  var HS_KEY = 'hsk4_vocab_highscore_' + L.id;
  var TIME_MS = 8000;
  list = (list || []).filter(function(w){ return w && w.hz && w.vi; });
  if (list.length < 4){
    root.innerHTML = '<div class="vocab-start"><div class="vocab-icon">📚</div>Từ vựng bài này đang được cập nhật.</div>';
    return root;
  }
  var order = [], qi = 0, score = 0, streak = 0, correct = 0, timer = null, nextT = null, answered = false;
  function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function getHS(){ try { return parseInt(localStorage.getItem(HS_KEY) || '0', 10) || 0; } catch(e){ return 0; } }
  function setHS(v){ try { localStorage.setItem(HS_KEY, String(v)); } catch(e){} }
  function stop(){ clearInterval(timer); clearTimeout(nextT); }
  function renderStart(){
    stop();
    var hs = getHS();
    root.innerHTML = '<div class="vocab-start"><div class="vocab-icon">🎮</div>' +
      '<h3>Đố vui từ vựng tốc độ</h3>' +
      '<p>' + list.length + ' từ · Chọn đúng nghĩa tiếng Việt trước khi hết giờ (8 giây/câu). Đúng liên tiếp được combo điểm thưởng!</p>' +
      (hs > 0 ? '<div class="vocab-hs">🏆 Điểm cao nhất: <b>' + hs + '</b></div>' : '') +
      '<button type="button" class="btn btn-primary vocab-go">Bắt đầu chơi</button></div>';
    root.querySelector('.vocab-go').addEventListener('click', start);
  }
  function start(){ order = shuffle(list); qi = 0; score = 0; streak = 0; correct = 0; renderQ(); }
  function options(w){
    var seen = {}; seen[w.vi] = 1;
    var pool = shuffle(list).filter(function(x){ if (seen[x.vi]) return false; seen[x.vi] = 1; return true; });
    return shuffle(pool.slice(0, 3).map(function(x){ return x.vi; }).concat([w.vi]));
  }
  function renderQ(){
    stop(); answered = false;
    if (qi >= order.length){ renderEnd(); return; }
    var w = order[qi];
    root.innerHTML = '<div class="vocab-game">' +
      '<div class="vocab-hud"><span>Câu ' + (qi + 1) + ' / ' + order.length + '</span>' +
      '<span class="vocab-score">Điểm: ' + score + '</span>' +
      (streak >= 2 ? '<span class="vocab-streak">🔥 Combo x' + streak + '</span>' : '') + '</div>' +
      '<div class="vocab-timer"><div class="vocab-timer-fill"></div></div>' +
      '<div class="vocab-word zh">' + esc(w.hz) + '</div>' +
      '<div class="vocab-reveal"></div>' +
      '<div class="vocab-opts">' + options(w).map(function(o){ return '<button type="button" class="vocab-opt">' + esc(o) + '</button>'; }).join('') + '</div></div>';
    var fill = root.querySelector('.vocab-timer-fill'), t0 = Date.now();
    timer = setInterval(function(){
      var el2 = Date.now() - t0;
      fill.style.width = Math.max(0, 100 - el2 / TIME_MS * 100) + '%';
      if (el2 >= TIME_MS && !answered) answer(null, w);
    }, 50);
    root.querySelectorAll('.vocab-opt').forEach(function(b){
      b.addEventListener('click', function(){ if (!answered) answer(b, w); });
    });
  }
  function answer(btn, w){
    answered = true; clearInterval(timer);
    var ok = !!btn && btn.textContent === w.vi;
    root.querySelectorAll('.vocab-opt').forEach(function(b){
      b.disabled = true;
      if (b.textContent === w.vi) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
    });
    if (ok){ streak++; correct++; score += 10 + (streak > 1 ? Math.min(streak, 5) * 2 : 0); }
    else streak = 0;
    root.querySelector('.vocab-score').textContent = 'Điểm: ' + score;
    var rv = root.querySelector('.vocab-reveal');
    rv.innerHTML = '<b>' + esc(w.py) + '</b> · ' + esc(w.vi) + (btn ? '' : ' <span class="vocab-late">⏰ Hết giờ</span>');
    rv.classList.add(ok ? 'ok' : 'bad');
    nextT = setTimeout(function(){ qi++; renderQ(); }, ok ? 1100 : 1700);
  }
  function renderEnd(){
    stop();
    var hs = getHS(), isNew = score > hs;
    if (isNew) setHS(score);
    root.innerHTML = '<div class="vocab-start"><div class="vocab-icon">' + (isNew ? '🏆' : '🎉') + '</div>' +
      '<h3>' + (isNew ? 'Kỷ lục mới!' : 'Hoàn thành!') + '</h3>' +
      '<div class="vocab-final">' + score + ' điểm</div>' +
      '<p>Đúng ' + correct + ' / ' + order.length + ' câu' + (isNew ? '' : ' · Điểm cao nhất: ' + hs) + '</p>' +
      '<button type="button" class="btn btn-primary vocab-go">Chơi lại</button></div>';
    root.querySelector('.vocab-go').addEventListener('click', start);
  }
  vocabGame = { stop: renderStart, start: start, list: list };
  renderStart();
  return root;
}

var TABS = [
  { id: 'listening', label: 'Nghe', icon: '🎧' },
  { id: 'reading',   label: 'Đọc',  icon: '📖' },
  { id: 'writing',   label: 'Viết', icon: '✍️' },
  { id: 'vocab',     label: 'Từ vựng', icon: '🎮' }
];

function showTab(id){
  if (!TABS.some(function(t){ return t.id === id; })) id = 'listening';
  stopAll();
  if (id !== 'vocab') vocabGame.stop();
  document.querySelectorAll('.tab-panel').forEach(function(p){ p.classList.toggle('active', p.id === 'tab-' + id); });
  document.querySelectorAll('.tabs button').forEach(function(b){ b.classList.toggle('active', b.dataset.tab === id); });
}

function mount(){
  L = window.LESSON;
  var root = document.getElementById('app');
  document.title = L.num + ' · ' + L.titleZh + ' | HSK4 Bài tập';
  var head = el('header', 'lesson-head',
    '<span class="badge">' + esc(L.num) + ' · 练习 Bài tập</span>' +
    '<h1 class="zh">' + esc(L.titleZh) + '</h1>' +
    '<div class="vi">' + esc(L.titleVi) + '</div>');
  root.appendChild(head);
  root.appendChild(buildStudentBar());

  var tabs = el('nav', 'tabs');
  TABS.forEach(function(t){
    var b = el('button', '', t.icon + ' ' + t.label); b.type = 'button'; b.dataset.tab = t.id;
    b.addEventListener('click', function(){ history.replaceState(null, '', '#' + t.id); showTab(t.id); });
    tabs.appendChild(b);
  });
  root.appendChild(tabs);

  TABS.forEach(function(t){
    var panel = el('div', 'tab-panel'); panel.id = 'tab-' + t.id;
    if (t.id === 'vocab'){ panel.appendChild(buildVocabGame(L.vocab)); root.appendChild(panel); return; }
    (L[t.id] || []).forEach(function(p){ panel.appendChild(buildPart(p, t.id)); });
    panel.appendChild(buildToolbar(t.id, t.label));
    root.appendChild(panel);
  });

  showTab(location.hash.slice(1));
  window.addEventListener('hashchange', function(){ showTab(location.hash.slice(1)); });
}

window.HSK4 = { mount: mount, showTab: showTab, _registry: registry, _players: players, exportPdf: exportPdf, _vocab: function(){ return vocabGame; } };
})();
