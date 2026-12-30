/** @OnlyCurrentDoc */
// NÉM ĐÁ GIẤU TAY (tên cũ: Chưng cầu dân ý): ý kiến luôn ẩn danh; người bình luận tự chọn ẩn danh hoặc hiện tên.
// Không ghi tên, email hay mã máy của người viết ý kiến. Vote và cảm xúc chỉ lưu mã băm riêng cho từng ý kiến, từng bình luận, không dò ra máy nào.
// Chủ trang là "Bù nhìn" ở app tổng, dùng chung cho mọi app con. Mật khẩu đặt ở ô B1 của tab "Chủ trang" trong Sheet này; đổi mật khẩu là mọi máy phải nhập lại.
const DAI_TOI_DA = 2000, HIEN_TOI_DA = 200, MOI_PHUT = 20, CHON_MOI_PHUT = 300;
const HAN = 7 * 864e5; // bài đăng được 7 ngày thì xoá hẳn, kèm bình luận, cảm xúc, phiếu và ảnh của nó
const ANH_TOI_DA = 3, ANH_DAI = 400000, O_DAI = 45000; // số ảnh mỗi bài; độ dài mã hoá một ảnh; mỗi ô Sheet chứa được 50.000 ký tự nên ảnh chia ra nhiều ô
const CAM_XUC = ['👍', '❤️', '😂', '🤩', '👏', '🔥', '😮', '🤯', '😢', '😭', '😡', '🙄', '😏', '🙃', '🤡', '💀', '🤨', '🥱', '🫠', '🤥'];
// Kiểu chữ động của bài đăng và bình luận; giao diện vẽ, ở đây chỉ nhận đúng các tên này
const KIEU = ['vui', 'phan', 'yeu', 'chay', 'gian', 'soc', 'buon', 'so', 'mia', 'can'];
const MA_NGAN_NHAT = 6, SAI_TOI_DA = 10; // sai 10 lần thì khoá nhập mã 15 phút
const TAB = {
  yk: ['Ý kiến', ['Mã', 'Lúc', 'Nội dung', 'Bình chọn', 'Đóng', 'Kiểu chữ', 'Số ảnh', 'Tag']],
  bl: ['Bình luận', ['Mã', 'Mã ý kiến', 'Lúc', 'Tên', 'Nội dung', 'Kiểu chữ', 'Số ảnh', 'Tag', 'Trả lời bình luận (mã)']],
  cx: ['Cảm xúc', ['Mã ý kiến hoặc bình luận', 'Người thả (mã băm)', 'Cảm xúc']],
  bc: ['Phiếu bầu', ['Mã ý kiến', 'Người bầu (mã băm)', 'Lựa chọn số']],
  anh: ['Ảnh', ['Mã ý kiến hoặc bình luận', 'Lúc', 'Thứ tự', 'Ảnh (mã hoá, chia nhiều ô)']],
  chu: ['Chủ trang', ['Mật khẩu Bù nhìn (ít nhất ' + MA_NGAN_NHAT + ' ký tự), gõ vào ô bên phải →', '']],
  may: ['Thông báo', ['endpoint', 'p256dh', 'auth', 'Người dùng (để báo tag)']]
};

// Chạy một lần trong trình soạn thảo để cấp quyền và tạo các tab
function caiDat() {
  Object.keys(TAB).filter(k => k !== 'chu').forEach(k => tab_(k).getRange(1, 1, 1, TAB[k][1].length).setValues([TAB[k][1]]));
  tab_('chu').getRange(1, 2).setNumberFormat('@');
  tbKhoa_();
  UrlFetchApp.getRequest('https://fcm.googleapis.com/');
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Ném đá giấu tay')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// App tổng gọi vào đây: đếm tin mới, lấy khoá công khai, đăng ký máy nhận thông báo
function doPost(e) {
  let out = { ok: false };
  try {
    const r = JSON.parse(e.postData.contents);
    if (r.type === 'moi') { don_(); out = moi_(Number(r.tu) || 0); }
    else if (r.type === 'khoa') out = { ok: true, khoa: b64u_(tbKhoa_().pub) };
    else if (r.type === 'dangky') out = tbDangKy_(r.sub);
    else if (r.type === 'bunhin') out = buNhin_(r);
    else if (/^tag/.test(r.type)) out = tag_(r); // phần TAG THÀNH VIÊN ở cuối file
  } catch (err) { console.error(err); }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function tab_(k) {
  const ss = SpreadsheetApp.getActive(), [ten, cot] = TAB[k];
  let s = ss.getSheetByName(ten);
  if (!s) { s = ss.insertSheet(ten); s.appendRow(cot); s.setFrozenRows(1); }
  return s;
}
// Tab tạo từ bản cũ thì bổ sung tên các cột mới
function duCot_(k) {
  const s = tab_(k), cot = TAB[k][1];
  if (s.getLastColumn() < cot.length) s.getRange(1, 1, 1, cot.length).setValues([cot]);
  return s;
}
function khoa_(f) {
  const l = LockService.getScriptLock();
  l.waitLock(15000);
  try { return f(); } finally { l.releaseLock(); }
}
const dong_ = k => tab_(k).getDataRange().getValues().slice(1).filter(r => r[0]);
const conHan_ = x => !(x.luc < Date.now() - HAN);
const yk_ = () => dong_('yk').map(r => ({ ma: String(r[0]), luc: new Date(r[1]).getTime(), chu: String(r[2]), bc: r[3] ? String(r[3]).split('\n') : [], dong: !!r[4], kieu: String(r[5] || ''), anh: Number(r[6]) || 0, tag: tagDs_(r[7] || '') })).filter(conHan_);
const bl_ = () => dong_('bl').map(r => ({ ma: String(r[0]), yk: String(r[1]), luc: new Date(r[2]).getTime(), ten: String(r[3]), chu: String(r[4]), kieu: String(r[5] || ''), anh: Number(r[6]) || 0, tag: tagDs_(r[7] || ''), tra: String(r[8] || '') })).filter(conHan_);

// Danh sách cho giao diện, mới nhất trước
function ds(may) {
  don_();
  const theo = {}, bi = may ? biMat_() : '', cx = nhom_('cx'), bc = nhom_('bc');
  bl_().forEach(b => (theo[b.yk] = theo[b.yk] || []).push(b));
  // Chỉ băm khi mục đó đã có người chọn, để danh sách dài vẫn nhanh
  const kem = m => { const c = cx[m.ma] || [], p = bc[m.ma] || []; return Object.assign(m, tinh_(m, c, p, may && (c.length || p.length ? bam_(may, m.ma, bi) : '-'))); };
  return yk_().sort((a, b) => b.luc - a.luc).slice(0, HIEN_TOI_DA)
    .map(y => Object.assign(kem(y), { bl: (theo[y.ma] || []).map(kem) }));
}
const nhom_ = k => dong_(k).reduce((o, r) => { (o[r[0]] = o[r[0]] || []).push(r); return o; }, {});
// Số cảm xúc, số phiếu của một ý kiến hoặc bình luận (bình luận không có phiếu); có ai thì kèm lựa chọn của chính máy đó
function tinh_(y, cx, bc, ai) {
  const so = {};
  cx.forEach(r => { so[r[2]] = (so[r[2]] || 0) + 1; });
  const kq = { cx: so, bc: (y.bc || []).map((x, i) => ({ chu: x.chu || x, so: bc.filter(r => Number(r[2]) === i + 1).length })) };
  if (ai) {
    kq.toiCx = cx.filter(r => r[1] === ai).map(r => r[2]);
    kq.toiBc = Number((bc.find(r => r[1] === ai) || [])[2]) || 0;
  }
  return kq;
}

// t: { ma, chu, bc } là ý kiến, bc là các lựa chọn bình chọn nếu có; { ma, chu, yk, ten } là bình luận (ten trống là ẩn danh); kieu là kiểu chữ; anh là các ảnh JPEG dạng base64;
// tag là các tên được nhắc bằng @ trong chữ; tra là mã bình luận đang được trả lời; bn là thẻ Bù nhìn, chỉ kèm khi hiện tên
function gui(t) {
  const ma = String(t.ma), chu = String(t.chu || '').trim(), anh = Array.isArray(t.anh) ? t.anh : [];
  if (!/^[a-z0-9-]{8,40}$/.test(ma) || !chu && !anh.length) throw new Error('Bạn chưa viết nội dung.');
  if (chu.length > DAI_TOI_DA) throw new Error('Nội dung dài quá ' + DAI_TOI_DA + ' ký tự.');
  if (anh.length > ANH_TOI_DA) throw new Error('Bạn chỉ gửi được tối đa ' + ANH_TOI_DA + ' ảnh.');
  if (anh.some(a => typeof a !== 'string' || a.length > ANH_DAI || !/^\/9j\/[A-Za-z0-9+\/]+={0,2}$/.test(a))) throw new Error('Bạn hãy chọn lại ảnh rồi gửi lại.');
  const bc = t.yk ? [] : [...new Set((Array.isArray(t.bc) ? t.bc : []).map(x => String(x).replace(/\s+/g, ' ').trim().slice(0, 80)).filter(Boolean))];
  if (bc.length === 1 || bc.length > 6) throw new Error('Bình chọn cần từ 2 đến 6 lựa chọn khác nhau.');
  const kieu = KIEU.indexOf(t.kieu) < 0 ? '' : t.kieu;
  const chuan = chu.normalize('NFC'), tag = [...new Set((Array.isArray(t.tag) ? t.tag : []).map(x => tagChu_(x, 80)))].filter(x => x && chuan.indexOf('@' + x) >= 0).slice(0, TAG_NGUOI);
  khoa_(() => {
    const k = t.yk ? 'bl' : 'yk';
    if (dong_(k).some(r => r[0] === ma)) return; // gửi lại do mạng chậm
    if (t.yk) conMo_(t.yk);
    const goc = t.yk && t.tra ? bl_().find(b => b.ma === String(t.tra) && b.yk === String(t.yk)) : null;
    if (t.yk && t.tra && !goc) throw new Error('Bình luận bạn trả lời đã bị xoá.');
    dem_('p', MOI_PHUT);
    // Ghi ảnh trước, để khi bài hiện ra là đã có ảnh
    anh.forEach((a, i) => tab_('anh').appendRow([ma, new Date(), i + 1].concat(a.match(new RegExp('.{1,' + O_DAI + '}', 'g')).map(x => "'" + x))));
    // Dấu ' để Sheet luôn hiểu là chữ, không phải công thức
    const ten = String(t.ten || '').trim().slice(0, 40), cotTag = tag.length ? "'" + tag.join('\n') : '';
    if (t.yk) duCot_(k).appendRow([ma, String(t.yk), new Date(), "'" + ten, "'" + chu, kieu, anh.length || '', cotTag, goc ? goc.ma : '']);
    else duCot_(k).appendRow([ma, new Date(), "'" + chu, bc.length ? "'" + bc.join('\n') : '', '', kieu, anh.length || '', cotTag]);
    tagTuBai_(ma, t.yk ? ten : '', t.bn, tag, goc ? goc.ten : '', chu);
    SpreadsheetApp.flush();
  });
  return ds();
}

// Các ảnh của một bài hoặc bình luận, giao diện chỉ gọi khi ảnh sắp hiện trên màn hình
function xemAnh(ma) {
  const s = tab_('anh'), n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, 3).getValues().map((r, i) => ({ ma: String(r[0]), luc: new Date(r[1]).getTime(), so: Number(r[2]), dong: i + 2 }))
    .filter(r => r.ma === String(ma) && conHan_(r)).sort((a, b) => a.so - b.so)
    .map(r => s.getRange(r.dong, 4, 1, s.getLastColumn() - 3).getValues()[0].join(''));
}

// Xoá các dòng có cột đầu thoả điều kiện, từ dưới lên, gộp các dòng liền nhau. Sheet không cho xoá hết dòng dưới tiêu đề nên luôn chừa dòng trống
function xoaDong_(k, bo) {
  const s = tab_(k), n = s.getLastRow() - 1;
  if (n < 1) return;
  const rows = s.getRange(2, 1, n, 2).getValues(), xoa = rows.map(r => !!r[0] && bo(String(r[0]), r));
  const tong = xoa.filter(Boolean).length;
  if (!tong) return;
  if (s.getMaxRows() - tong < 3) s.insertRowsAfter(s.getMaxRows(), 20);
  for (let i = n - 1; i >= 0; i--) {
    if (!xoa[i]) continue;
    let d = i;
    while (d > 0 && xoa[d - 1]) d--;
    s.deleteRows(d + 2, i - d + 1);
    i = d;
  }
}
// Xoá hẳn các ý kiến có mã trong ds cùng mọi thứ đi kèm
function xoaBai_(ds) {
  const bo = {};
  ds.forEach(m => { bo[m] = 1; });
  dong_('bl').forEach(r => { if (bo[r[1]]) bo[r[0]] = 1; });
  ['tag', 'anh', 'cx', 'bc', 'bl', 'yk'].forEach(k => xoaDong_(k, m => bo[m]));
  SpreadsheetApp.flush();
}
// Dọn bài quá hạn, nhiều nhất một giờ một lần, chạy nhờ các máy đang mở app hoặc hỏi tin mới. Quá hạn mà chưa kịp dọn thì yk_, bl_ cũng đã giấu
function don_() {
  try {
    const c = CacheService.getScriptCache();
    if (c.get('don')) return;
    c.put('don', '1', 3600);
    khoa_(() => {
      const cu = dong_('yk').filter(r => new Date(r[1]).getTime() < Date.now() - HAN).map(r => String(r[0]));
      if (cu.length) xoaBai_(cu);
      // Ảnh lẻ do lần gửi bị đứt giữa chừng
      xoaDong_('anh', (m, r) => new Date(r[1]).getTime() < Date.now() - HAN);
    });
  } catch (err) { console.error(err); }
}

// Báo lỗi nếu ý kiến đã bị xoá hoặc chủ đề đã đóng; trả về ý kiến đó
function conMo_(ma) {
  const y = yk_().find(x => x.ma === String(ma));
  if (!y) throw new Error('Ý kiến này đã bị xoá.');
  if (y.dong) throw new Error('Chủ đề này đã đóng.');
  return y;
}
function dem_(ten, toiDa) {
  const c = CacheService.getScriptCache(), p = ten + Math.floor(Date.now() / 6e4), n = Number(c.get(p)) || 0;
  if (n >= toiDa) throw new Error('Đang có nhiều người gửi. Đợi một phút rồi gửi lại.');
  c.put(p, String(n + 1), 120);
}
function biMat_() {
  const p = PropertiesService.getScriptProperties();
  let b = p.getProperty('BI_MAT');
  if (!b) { b = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('BI_MAT', b); }
  return b;
}
const hex_ = a => a.map(b => (b + 256).toString(16).slice(-2)).join('');
const bam_ = (may, ma, bi) => hex_(Utilities.computeHmacSha256Signature(may + '|' + ma, bi)).slice(0, 32);

// Ghi toàn bộ lựa chọn hiện tại của một máy cho một ý kiến hoặc bình luận: cx là các emoji đang thả, bc là số thứ tự lựa chọn (0 là không bầu).
// Gửi lại nhiều lần vẫn ra cùng kết quả. Trả về số mới nhất của riêng mục đó
function luuChon(ma, may, cx, bc) {
  if (!/^[a-f0-9]{24}$/.test(may) || !Array.isArray(cx) || cx.some(c => CAM_XUC.indexOf(c) < 0)) throw new Error('Bạn hãy mở lại app rồi thử lại.');
  return khoa_(() => {
    const b = bl_().find(x => x.ma === String(ma));
    if (b) conMo_(b.yk);
    const y = b ? { ma: b.ma, bc: [] } : conMo_(ma), ai = bam_(may, y.ma, biMat_());
    if (!(Number.isInteger(bc) && bc >= 0 && bc <= y.bc.length)) throw new Error('Bạn hãy mở lại app rồi thử lại.');
    dem_('c', CHON_MOI_PHUT);
    const ghi = (k, muon) => {
      const s = tab_(k), rows = s.getDataRange().getValues(), con = muon.slice();
      const thua = [];
      rows.forEach((r, i) => {
        if (!i || r[0] !== y.ma || r[1] !== ai) return;
        const j = con.indexOf(r[2]);
        if (j < 0) thua.push(i); else con.splice(j, 1);
      });
      if (thua.length && s.getMaxRows() - thua.length < 3) s.insertRowsAfter(s.getMaxRows(), 20);
      thua.reverse().forEach(i => { s.deleteRow(i + 1); rows.splice(i, 1); });
      con.forEach(v => { s.appendRow([y.ma, ai, v]); rows.push([y.ma, ai, v]); });
      return rows.slice(1).filter(r => r[0] === y.ma);
    };
    const kq = tinh_(y, ghi('cx', [...new Set(cx)]), y.bc.length ? ghi('bc', bc ? [bc] : []) : [], ai);
    SpreadsheetApp.flush();
    return kq;
  });
}

// ---- Bù nhìn (chủ trang): mật khẩu nằm trong Sheet, chỉ người có quyền mở Sheet thấy. Máy nhập đúng giữ một thẻ, không giữ mật khẩu ----
const maChu_ = () => String(tab_('chu').getRange(1, 2).getValue()).trim();
// Script HSD và Checklist tính thẻ y hệt từ cùng ô B1; đổi cách tính ở đây thì phải đổi cả hai nơi đó
const the_ = ma => hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'bunhin|' + ma, Utilities.Charset.UTF_8));
const laBuNhin_ = the => { const ma = maChu_(); return ma.length >= MA_NGAN_NHAT && String(the) === the_(ma); };
// { ma } là mật khẩu vừa gõ, trả thẻ; { the } là thẻ máy đang giữ, trả còn đúng hay không
function buNhin_(r) {
  if (r.the) return { ok: true, dung: laBuNhin_(r.the) };
  return khoa_(() => {
    const dung = maChu_(), c = CacheService.getScriptCache(), sai = Number(c.get('sai')) || 0;
    if (dung.length < MA_NGAN_NHAT) return { ok: false, loi: 'Chưa đặt mật khẩu Bù nhìn. Chủ quán đặt trong Sheet Chưng cầu dân ý, tab Chủ trang, ô B1, ít nhất ' + MA_NGAN_NHAT + ' ký tự.' };
    if (sai >= SAI_TOI_DA) return { ok: false, loi: 'Nhập sai quá nhiều lần. Đợi 15 phút rồi thử lại.' };
    if (String(r.ma).trim() !== dung) { c.put('sai', String(sai + 1), 900); return { ok: false, loi: 'Sai mật khẩu.' }; }
    return { ok: true, the: the_(dung) };
  });
}
function laChu_(the) {
  if (!laBuNhin_(the)) throw new Error('Mật khẩu Bù nhìn đã đổi. Bạn hãy chọn lại Bù nhìn ở trang chủ.');
}
function dong(ma, co, the) {
  khoa_(() => {
    laChu_(the);
    const s = tab_('yk'), i = s.getDataRange().getValues().findIndex(r => r[0] === String(ma));
    if (i < 1) throw new Error('Ý kiến này đã bị xoá.');
    s.getRange(i + 1, 5).setValue(co ? 'Đã đóng' : '');
    SpreadsheetApp.flush();
  });
  return ds();
}
// Xoá ý kiến cùng bình luận, cảm xúc, phiếu và ảnh của nó. Cần lấy lại thì dùng Nhật ký phiên bản của Sheet
function xoa(ma, the) {
  khoa_(() => {
    laChu_(the);
    xoaBai_([String(ma)]);
  });
  return ds();
}

// Đếm ý kiến và bình luận sau thời điểm tu, kèm câu thông báo soạn sẵn
function moi_(tu) {
  const yk = yk_(), co = {};
  yk.forEach(y => { co[y.ma] = 1; });
  const bl = bl_().filter(b => co[b.yk]);
  const y = yk.filter(x => x.luc > tu), b = bl.filter(x => x.luc > tu);
  const cuoi = y.concat(b).sort((p, q) => q.luc - p.luc)[0];
  const kq = { ok: true, luc: yk.concat(bl).reduce((m, x) => Math.max(m, x.luc), 0), yKien: y.length, binhLuan: b.length };
  if (!cuoi) return kq;
  const nguoi = cuoi.yk ? (cuoi.ten || 'Ẩn danh') + ': ' : '';
  kq.tieuDe = y.length + b.length === 1 ? (b.length ? 'Có bình luận mới' : 'Có ý kiến mới')
    : 'Có ' + [y.length && y.length + ' ý kiến', b.length && b.length + ' bình luận'].filter(Boolean).join(' và ') + ' mới';
  if (!cuoi.chu) kq.noiDung = nguoi + '[Ảnh]';
  else kq.noiDung = nguoi + (cuoi.chu.length > 120 ? cuoi.chu.slice(0, 119) + '…' : cuoi.chu);
  return kq;
}

// Giao diện gọi ngay sau khi gửi xong: báo những gì chưa báo tới các máy đã bật thông báo
function bao(ma) {
  const daTag = ma ? tagDay_(ma) : []; // máy đã nhận thông báo tag của chính bài này thì khỏi báo thêm lần nữa
  const tin = khoa_(() => {
    const p = PropertiesService.getScriptProperties(), m = moi_(Number(p.getProperty('DA_BAO')) || 0);
    if (m.tieuDe) p.setProperty('DA_BAO', String(m.luc));
    return m;
  });
  if (!tin.tieuDe) return;
  const may = dong_('may').filter(m => tin.yKien + tin.binhLuan > 1 || daTag.indexOf(m[0]) < 0);
  if (may.length) tbGui_(may, { title: tin.tieuDe, body: tin.noiDung });
}

// TAG THÀNH VIÊN, dùng chung cho mọi app con: nút @ ở thanh trên của app tổng gửi vào đây, trang chủ hỏi ở đây để hiện popup cho người được tag.
// Lưu ở tab "Tag" của Sheet này, tự xoá sau 14 ngày. Tag ẩn tên thì máy chủ không ghi người gửi.
const TAG_HAN = 14 * 864e5, TAG_DAI = 500, TAG_NGUOI = 60, TAG_TAT = 'Tất cả', TAG_BN = 'Bù nhìn', TAG_AN = 'Ai đó', TAG_HET = 'Tất cả mọi người', TAG_ND = 'Ném đá giấu tay';
TAB.tag = ['Tag', ['Mã', 'Lúc', 'Người tag', 'Tag ai', 'App', 'Nội dung', 'Đã xem', 'Đã báo', 'Trả lời ai']];

const tagChu_ = (x, n) => String(x == null ? '' : x).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n);
const tagDs_ = x => String(x).split('\n').filter(Boolean);
// Tên người gọi; Bù nhìn phải có thẻ đúng. Trả '' nếu không hợp lệ
function tagAi_(r) {
  if (r.bn) return laBuNhin_(r.bn) ? TAG_BN : '';
  const t = tagChu_(r.ten, 80);
  return [TAG_TAT, TAG_BN, TAG_AN].indexOf(t) < 0 ? t : '';
}
function tag_(r) {
  const ai = tagAi_(r);
  if (!ai) return { ok: false, loi: 'Bạn hãy chọn lại tên ở trang chủ rồi thử lại.' };
  const viec = { taggui: tagGui_, tagxem: tagXem_, tagbao: tagBao_, tagmay: tagMay_ }[r.type];
  return viec ? viec(r, ai) : { ok: false };
}
// Dòng tag x có gửi tới người ai hay không; tag tất cả thì trừ người gửi
const tagCua_ = (x, ai) => { const t = tagDs_(x[3]); return t[0] === TAG_TAT ? x[2] !== ai : t.indexOf(ai) >= 0; };
// Người được nhắc bằng @ hoặc được trả lời trong bài, bình luận (gọi khi đang giữ khoá). Bài viết và bình luận ẩn danh thì người tag luôn là "Ai đó"
function tagTuBai_(ma, ten, bn, tag, tra, chu) {
  const tu = !ten || (ten === TAG_BN && !laBuNhin_(bn)) ? TAG_AN : ten;
  const toi = tag.indexOf(TAG_HET) >= 0 ? [TAG_TAT] : [...new Set(tag.concat(tra || []))].filter(x => x !== tu && x !== TAG_TAT);
  if (!toi.length) return;
  duCot_('tag').appendRow([ma, new Date(), "'" + tu, "'" + toi.join('\n'), "'" + TAG_ND, "'" + (chu.length > 200 ? chu.slice(0, 199) + '…' : chu || '[Ảnh]'), '', '', tra ? "'" + tra : '']);
}
// Lời nhắn khi hiện cho người ai
const tagLoi_ = (x, ai) => (x[8] && x[8] === ai ? 'Trả lời bình luận của bạn: ' : '') + x[5];
// { ma, tat, toi: [tên], app, chu, an }
function tagGui_(r, ai) {
  const ma = String(r.ma), app = tagChu_(r.app, 60), chu = String(r.chu || '').trim();
  const toi = r.tat ? [TAG_TAT] : [...new Set((Array.isArray(r.toi) ? r.toi : []).map(x => tagChu_(x, 80)))].filter(x => x && x !== TAG_TAT && x !== ai);
  if (!/^[a-z0-9-]{8,40}$/.test(ma) || !app) return { ok: false };
  if (!toi.length || toi.length > TAG_NGUOI) return { ok: false, loi: 'Bạn chưa chọn người để tag.' };
  if (chu.length > TAG_DAI) return { ok: false, loi: 'Lời nhắn dài quá ' + TAG_DAI + ' ký tự.' };
  return khoa_(() => {
    if (dong_('tag').some(x => x[0] === ma)) return { ok: true }; // gửi lại do mạng chậm
    const c = CacheService.getScriptCache(), p = 't' + Math.floor(Date.now() / 6e4), n = Number(c.get(p)) || 0;
    if (n >= MOI_PHUT) return { ok: false, loi: 'Đang có nhiều người gửi. Đợi một phút rồi gửi lại.' };
    c.put(p, String(n + 1), 120);
    xoaDong_('tag', (m, x) => new Date(x[1]).getTime() < Date.now() - TAG_HAN);
    tab_('tag').appendRow([ma, new Date(), "'" + (r.an ? TAG_AN : ai), "'" + toi.join('\n'), "'" + app, "'" + chu, '']);
    SpreadsheetApp.flush();
    return { ok: true };
  });
}
// Ghi nhận các tag vừa xem (da: [mã]) rồi trả các tag người này chưa xem, mới nhất trước
function tagXem_(r, ai) {
  const cua = x => tagCua_(x, ai);
  const da = Array.isArray(r.da) ? r.da.slice(0, 100).map(String) : [];
  if (da.length) khoa_(() => {
    tab_('tag').getDataRange().getValues().forEach((x, i) => {
      if (!i || da.indexOf(String(x[0])) < 0 || !cua(x)) return;
      const xem = tagDs_(x[6]);
      if (xem.indexOf(ai) < 0) tab_('tag').getRange(i + 1, 7).setValue("'" + xem.concat(ai).join('\n'));
    });
    SpreadsheetApp.flush();
  });
  return {
    ok: true,
    tag: dong_('tag').filter(x => cua(x) && tagDs_(x[6]).indexOf(ai) < 0 && !(new Date(x[1]).getTime() < Date.now() - TAG_HAN))
      .map(x => ({ ma: String(x[0]), luc: new Date(x[1]).getTime(), tu: String(x[2]), tat: String(x[3]) === TAG_TAT, app: String(x[4]), chu: tagLoi_(x, ai) })).reverse().slice(0, 30)
  };
}
// Máy web đã bật thông báo cho biết ai đang dùng, để tag chỉ báo tới máy của người đó. { sub }
function tagMay_(r, ai) {
  const d = tbDangKy_(r.sub);
  if (!d.ok) return d;
  return khoa_(() => {
    const s = tab_('may'), i = s.getDataRange().getValues().findIndex(x => x[0] === String(r.sub.endpoint));
    if (i < 1) return { ok: false };
    duCot_('may');
    s.getRange(i + 1, 4).setValue("'" + ai);
    return { ok: true };
  });
}
// Gửi thông báo của một tag tới máy của những người được tag, mỗi tag một lần. { ma, tru }: tru là máy vừa gửi tag, để tag ẩn tên không báo lại chính máy đó, không lưu lại.
// Trang gọi riêng sau khi tag đã lưu để người gửi không phải chờ. App Android tự hỏi bằng tagxem
function tagBao_(r) {
  tagDay_(r.ma, r.tru);
  return { ok: true };
}
// Trả về các máy đã gửi
function tagDay_(ma, tru) {
  const x = khoa_(() => {
    const s = tab_('tag'), rows = s.getDataRange().getValues(), i = rows.findIndex(y => y[0] === String(ma));
    if (i < 1 || rows[i][7]) return null;
    duCot_('tag');
    s.getRange(i + 1, 8).setValue('Đã báo');
    SpreadsheetApp.flush();
    return rows[i];
  });
  if (!x) return [];
  const may = dong_('may').filter(m => m[3] && m[0] !== tru && tagCua_(x, String(m[3])));
  const gui = (ds, chu) => { if (ds.length) tbGui_(ds, { loai: 'tag', ma: String(x[0]), title: x[2] + (x[3] === TAG_TAT ? ' đã tag tất cả mọi người' : ' đã tag bạn'), body: x[4] + (chu ? ': ' + chu : '') }); };
  gui(may.filter(m => m[3] !== x[8]), x[5]);
  gui(may.filter(m => m[3] === x[8]), tagLoi_(x, x[8]));
  return may.map(m => m[0]);
}
