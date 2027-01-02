/**
 * EZDTHO - Aplikasi Memudahkan Guru, SMK Desa Tun Hussein Onn
 *   · Destho OPR            → pautan ke aplikasi Destho OPR sedia ada (projek berasingan, tidak diubah)
 *   · Sijil Berhenti Sekolah & Testimonial (borang Excel → jana sijil satu kelas; data tidak disimpan)
 *   · Surat Kebenaran Ibu Bapa
 *   · Jadual Guru (templat Excel → AI penyusun jadual → PDF jadual guru & kelas)
 *   · Jadual Relief (import jadual aSc → guru tidak hadir → relief automatik)
 *   · Jadual Saya (setiap guru: jadual hari ini, relief & jadual seminggu)
 *   · Dokumen Lawatan (kertas kerja + senarai nama → surat, senarai nama, Lampiran A SPI 9/2023)
 *
 * © 2026 Dibangunkan oleh Abdul Muhaimin bin Abirerah, Guru SMK Desa Tun Hussein Onn
 *
 * Versi: 3.36 (2 Jan 2027)
 *
 * Fail: Code.gs (bahagian server Google Apps Script)
 */

/**
 * URL Web App Destho OPR yang SEDIA ADA (berakhir dengan /exec).
 * Jubin "Destho OPR" di halaman utama EZDTHO akan membuka pautan ini.
 * Cth: 'https://script.google.com/macros/s/AKfycb.../exec'
 */
var URL_OPR = 'https://script.google.com/macros/s/AKfycbwrvGsfeQkarMrk2BgYXg6TO_xavY7DW_CrId-c2PTlG-gS4N_esfTry20AXSP8bLah/exec';

/**
 * Ikon aplikasi (pilihan): muat naik "ikon-ezdtho-512.png" ke Google Drive,
 * kongsi "Sesiapa yang ada pautan" (Pelihat), tampal ID fail di bawah.
 */
var IKON_ID = '1pMkwIDdlqRSj79aKfFvFu-HoXKzNTVjn';   // EZDTHO-ikon-512.png di Google Drive (kongsi: sesiapa yang ada pautan)

/** Halaman EZDTHO: ?p=berhenti | kebenaran | jadual | relief | lawatan | saya | dokumentasi  (tanpa p = halaman utama) */
var HALAMAN = {
  '':        { fail: 'Utama',     tajuk: 'EZDTHO' },
  berhenti:  { fail: 'Sbs',       tajuk: 'Sijil Berhenti Sekolah & Testimonial · EZDTHO' },
  kebenaran: { fail: 'Kebenaran', tajuk: 'Surat Kebenaran Ibu Bapa · EZDTHO' },
  jadual:    { fail: 'Jadual',    tajuk: 'Jadual Guru · EZDTHO' },
  relief:    { fail: 'Relief',    tajuk: 'Jadual Relief · EZDTHO' },
  lawatan:   { fail: 'Lawatan',   tajuk: 'Dokumen Lawatan · EZDTHO' },
  saya:      { fail: 'Saya',      tajuk: 'Jadual Saya · EZDTHO' },
  dokumentasi: { fail: 'Dokumentasi', tajuk: 'Dokumentasi Program · EZDTHO' },
  rph: { fail: 'Rph', tajuk: 'RPH Mingguan (AI) · EZDTHO' },
  surat: { fail: 'Surat', tajuk: 'Surat Rasmi · EZDTHO' },
  sijil: { fail: 'Sijil', tajuk: 'Sijil Pukal · EZDTHO' },
  minit: { fail: 'Minit', tajuk: 'Minit Mesyuarat · EZDTHO' },
  tempah: { fail: 'Tempah', tajuk: 'Tempahan Bilik · EZDTHO' },
  pm: { fail: 'PostMortem', tajuk: 'Post-Mortem · EZDTHO' },
  ulasan: { fail: 'Ulasan', tajuk: 'Ulasan Murid · EZDTHO' },
  program: { fail: 'Program', tajuk: 'Pakej Program · EZDTHO' },
  cadangan: { fail: 'Cadangan', tajuk: 'Cadangan Guru · EZDTHO' },
  admin: { fail: 'Admin', tajuk: 'Admin · EZDTHO' },
  rpt: { fail: 'Rpt', tajuk: 'RPT (AI) · EZDTHO' },
  curai: { fail: 'Curai', tajuk: 'e-Minit Curai · EZDTHO' }
};

/** Kira penggunaan setiap aplikasi (untuk "Kerap digunakan" di laman utama). Senyap jika sibuk. */
function kiraGuna_(k) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(800)) return;
  try { var p = PropertiesService.getScriptProperties(), d = JSON.parse(p.getProperty('GUNA') || '{}'); d[k] = (d[k] || 0) + 1; p.setProperty('GUNA', JSON.stringify(d)); }
  catch (e) {} finally { lock.releaseLock(); }
}
function popular_() {
  try { var d = JSON.parse(PropertiesService.getScriptProperties().getProperty('GUNA') || '{}');
    return Object.keys(d).sort(function (a, b) { return d[b] - d[a]; }).slice(0, 6); } catch (e) { return []; }
}
/** OPR (projek berasingan) dikira apabila jubin ditekan. */
function catatGuna(k) { if (/^[a-z]{2,20}$/.test(k)) kiraGuna_(k); return true; }

function doGet(e) {
  var kunci = (e && e.parameter && e.parameter.p) || '';
  var h = HALAMAN[kunci] || HALAMAN[''];
  var t = HtmlService.createTemplateFromFile(h.fail);
  var aset = {
    url: ScriptApp.getService().getUrl(),                       // pautan antara halaman EZDTHO
    urlOpr: /^https:\/\//.test(URL_OPR) ? URL_OPR : '',         // pautan Destho OPR sedia ada
    param: { nama: String((e && e.parameter && e.parameter.nama) || '').slice(0, 120) }   // nama guru dalam pautan peribadi
  };
  if (kunci && HALAMAN[kunci]) kiraGuna_(kunci); else { aset.popular = popular_(); try { aset.hariJadi = hariJadiKini_(); } catch (e) {} }   // kiraan penggunaan (aplikasi paling popular)
  t.asetJson = JSON.stringify(aset).replace(/</g, '\\u003c');   // elak "</script>" dalam data
  var out = t.evaluate()
    .setTitle(h.tajuk)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  if (IKON_ID) {
    try {
      out.setFaviconUrl('https://drive.google.com/thumbnail?id=' + IKON_ID + '&sz=w512&.png');
    } catch (err) {
      console.warn('Ikon tidak dapat ditetapkan: ' + err);      // aplikasi tetap berjalan tanpa ikon
    }
  }
  return out;
}

/** Gabungkan fail HTML bersama (Gaya, Bersama, Word, SbsTemplat, JadualData, JadualEnjin) ke dalam halaman. */
function include(nama) {
  return HtmlService.createHtmlOutputFromFile(nama).getContent();
}

/* =====================================================================
 * JADUAL RELIEF – segerak data penyelaras (PIN) ke Script Properties akaun pemilik.
 * Data: jadual guru (nama/subjek/kelas), sejarah relief, tetapan. Tiada data murid.
 * ===================================================================== */
var RELIEF_KUNCI = 'RELIEF_DATA_';

function reliefBacaSimpanan_() {
  var p = PropertiesService.getScriptProperties(), n = +(p.getProperty(RELIEF_KUNCI + 'N') || 0), s = '';
  for (var i = 0; i < n; i++) s += p.getProperty(RELIEF_KUNCI + i) || '';
  return s ? JSON.parse(s) : null;
}

function reliefTulisSimpanan_(json) {
  var p = PropertiesService.getScriptProperties(), lama = +(p.getProperty(RELIEF_KUNCI + 'N') || 0), SAIZ = 8000, n = Math.ceil(json.length / SAIZ), o = {};
  for (var i = 0; i < n; i++) o[RELIEF_KUNCI + i] = json.substr(i * SAIZ, SAIZ);
  o[RELIEF_KUNCI + 'N'] = String(n);
  p.setProperties(o);
  for (var j = n; j < lama; j++) p.deleteProperty(RELIEF_KUNCI + j);
}

/**
 * Dipanggil dari halaman Relief. PIN pertama yang digunakan menjadi PIN penyelaras.
 * Jika data pelayan lebih baharu → dipulangkan kepada peranti; jika tidak → data peranti disimpan.
 */
function reliefSegerak(pin, dataJson) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var p = PropertiesService.getScriptProperties(), pinSah = p.getProperty('RELIEF_PIN'), pesanPin = '';
    pin = String(pin || '').trim();
    // Untuk kegunaan guru DTHO sahaja: segerak automatik tanpa PIN (PIN hanya disemak jika pernah ditetapkan)
    if (pinSah && pin !== pinSah) throw new Error('PIN salah.');
    var klien = JSON.parse(dataJson || '{}'), pelayan = reliefBacaSimpanan_();
    if (pelayan && pelayan.masa > (klien.masa || 0)) return { pesan: pesanPin + 'Data pelayan lebih baharu – dimuat ke peranti ini.', data: pelayan };
    // tetapan (termasuk senarai guru dikecualikan tetap) juga disimpan walaupun jadual rasmi & sejarah kosong – supaya sama pada semua peranti
    if (klien.jadual || klien.jadualPetang || (klien.sejarah && klien.sejarah.length) || (klien.tetapan && Object.keys(klien.tetapan).length)) {
      var json = JSON.stringify(klien);
      if (json.length > 450000) throw new Error('Data terlalu besar untuk disegerak (' + Math.round(json.length / 1000) + ' KB). Simpan sandaran fail.');
      reliefTulisSimpanan_(json);
      return { pesan: pesanPin + 'Disimpan ke akaun Google sekolah (' + Math.round(json.length / 1000) + ' KB).' };
    }
    return { pesan: pesanPin + 'Tiada data untuk disegerak.' };
  } finally { lock.releaseLock(); }
}

/* =====================================================================
 * DOKUMEN LAWATAN – AI (Claude) untuk: ekstrak kertas kerja, baca surat imbasan, cadang 10 soalan.
 * Kunci API: Project Settings → Script Properties → ANTHROPIC_API_KEY (sama seperti Destho OPR).
 * Data murid TIDAK dihantar – hanya teks kertas kerja / surat / ringkasan program.
 * ===================================================================== */
var AI_MODEL = 'claude-opus-5-5';

function lawatanAIStatus() {
  return { ada: !!PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY') };
}

function aiPanggil_(kandungan, skema, sistem) {
  var kunci = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!kunci) throw new Error('Kunci AI belum ditetapkan (Script Properties: ANTHROPIC_API_KEY).');
  var badan = {
    model: AI_MODEL, max_tokens: 16000,
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: skema } },
    system: sistem,
    messages: [{ role: 'user', content: kandungan }]
  };
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': kunci, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' },
    payload: JSON.stringify(badan)
  });
  var kod = r.getResponseCode(), j = JSON.parse(r.getContentText() || '{}');
  if (kod !== 200) throw new Error('AI tidak dapat dihubungi (' + kod + '): ' + ((j.error && j.error.message) || '').slice(0, 160));
  if (j.stop_reason === 'refusal') throw new Error('AI menolak permintaan ini. Sila isi secara manual.');
  if (j.stop_reason === 'max_tokens') throw new Error('Jawapan AI terpotong. Cuba lagi.');
  var teks = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  return JSON.parse(teks);
}

var AI_SISTEM_ = 'Anda membantu guru SMK Desa Tun Hussein Onn (Kuala Lumpur) menyediakan dokumen permohonan lawatan murid mengikut SPI Bil. 9/2023. ' +
  'Jawab dalam Bahasa Melayu baku. Ambil maklumat HANYA daripada dokumen yang diberi; jika tiada, beri rentetan kosong (atau 0 / "tidak pasti"). Jangan reka maklumat.';

/** tugas: 'ekstrak' | 'imbasan' | 'soalan' | 'kebenaran' (Lawatan/Kebenaran) · 'senaraiGuru' | 'isuJadual' (Jadual Guru) · 'reliefMesej' (Relief) */
function lawatanAI(tugas, data) {
  var s = function (p) { return { type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }; };
  var STR = { type: 'string' };
  if (tugas === 'ekstrak') {
    var skema = s({
      nama: STR, penganjur: STR, tempat: STR,
      tarikhMula: { type: 'string', description: 'YYYY-MM-DD atau kosong' }, tarikhTamat: { type: 'string', description: 'YYYY-MM-DD atau kosong' },
      masa: { type: 'string', description: 'cth 7.30 pagi – 4.00 petang' },
      tujuan: { type: 'string', description: 'satu ayat tujuan lawatan bagi murid sekolah' },
      objektif: { type: 'array', items: STR },
      tentatif: { type: 'array', items: s({ masa: STR, aktiviti: STR }) },
      penginapan: s({ ada: { type: 'boolean' }, nama: STR, alamat: STR }),
      pengangkutan: STR,
      hariSekolah: { type: 'string', enum: ['ya', 'tidak', 'tidak pasti'], description: 'adakah tarikh program hari persekolahan (Isnin–Jumaat bukan cuti)' },
      yuranMurid: { type: 'number' }, yuranGuru: { type: 'number' },
      sumberKewangan: { type: 'string', enum: ['Penganjur', 'PIBG', 'Peruntukan sekolah', 'Penaja', 'Bayaran murid', 'tidak pasti'] },
      rujukanSurat: s({ no: STR, tarikh: { type: 'string', description: 'YYYY-MM-DD atau kosong' } })
    });
    return aiPanggil_([{ type: 'text', text: 'Ekstrak maklumat lawatan daripada kertas kerja berikut untuk diisi dalam borang permohonan lawatan sekolah.\n\n<kertas_kerja>\n' + String(data.teks || '') + '\n</kertas_kerja>' }], skema, AI_SISTEM_);
  }
  if (tugas === 'imbasan') {
    var blok = /pdf/i.test(data.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data.b64 } }
      : { type: 'image', source: { type: 'base64', media_type: data.jenis || 'image/jpeg', data: data.b64 } };
    return aiPanggil_([blok, { type: 'text', text: 'Ini surat rasmi (imbasan). Baca nombor rujukan surat (Ruj. Kami / Ruj. Tuan pengirim), tarikh surat, nama jabatan/organisasi pengirim dan tajuk perkara.' }],
      s({ no_rujukan: STR, tarikh: { type: 'string', description: 'YYYY-MM-DD atau kosong' }, pengirim: STR, perkara: STR }), AI_SISTEM_);
  }
  if (tugas === 'soalan') {
    return aiPanggil_([{ type: 'text', text: 'Cadangkan TEPAT 10 soalan latihan (soalan subjektif ringkas, aras Tingkatan murid peserta) berkaitan program berikut, sebagai pengganti PdP untuk Sektor Pembelajaran. ' +
      'Soalan mesti khusus kepada kandungan, tempat dan aktiviti program, dari mudah ke sukar (ingat → aplikasi → refleksi).\n\n<program>\n' + JSON.stringify(data.program || {}) + '\n</program>' }],
      s({ soalan: { type: 'array', items: STR } }), AI_SISTEM_);
  }
  if (tugas === 'kebenaran') {        // Surat Kebenaran Ibu Bapa: isi borang daripada kertas kerja / surat program
    var isi = data.teks ? [{ type: 'text', text: '<dokumen>\n' + String(data.teks) + '\n</dokumen>' }]
      : [/pdf/i.test(data.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data.b64 } }
        : { type: 'image', source: { type: 'base64', media_type: data.jenis || 'image/jpeg', data: data.b64 } }];
    isi.push({ type: 'text', text: 'Daripada dokumen program/aktiviti ini, sediakan maklumat untuk surat makluman & kebenaran ibu bapa sekolah. ' +
      'tajuk = nama aktiviti ringkas HURUF BESAR untuk ayat "KEBENARAN MENYERTAI …" (cth LAWATAN ILMIAH KE YAYASAN RESTU, SHAH ALAM). guru = nama guru bertugas/pengiring jika tertera.' +
      ' format: "lawatan" jika lawatan sambil belajar/ilmiah murid ke luar sekolah yang tertakluk SPI Bil. 9/2023 (perlu Lampiran B); "biasa" bagi program/aktiviti lain (tayangan, majlis, pertandingan, program anjuran pihak luar, aktiviti dalam sekolah). ' +
      'kumpul / pulang = jam murid berkumpul di sekolah dan dijangka kembali ke sekolah (cth 2.30 petang), kosong jika tiada dalam dokumen.' });
    return aiPanggil_(isi, s({
      tajuk: STR, aktiviti: STR, mula: { type: 'string', description: 'YYYY-MM-DD atau kosong' }, tamat: { type: 'string', description: 'YYYY-MM-DD atau kosong' },
      masa: { type: 'string', description: 'cth 7.30 pagi - 4.00 petang' }, tempat: STR, guru: { type: 'array', items: STR }, pengangkutan: STR,
      kategori: { type: 'string', enum: ['', 'Dalam Daerah', 'Antara Daerah', 'Antara Negeri', 'Luar Negara'], description: 'sekolah di Keramat, Kuala Lumpur; kosong jika bukan lawatan' },
      tujuan: STR, wang: { type: 'number', description: 'bayaran seorang murid (RM), 0 jika tiada' }, wangNota: STR,
      format: { type: 'string', enum: ['lawatan', 'biasa'] }, kumpul: STR, pulang: STR
    }), AI_SISTEM_);
  }
  if (tugas === 'senaraiGuru') {      // Jadual Guru: senarai subjek-guru-kelas → nama guru bagi setiap baris templat
    var blk = data.teks ? { type: 'text', text: '<senarai>\n' + String(data.teks) + '\n</senarai>' }
      : (/pdf/i.test(data.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data.b64 } }
        : { type: 'image', source: { type: 'base64', media_type: data.jenis || 'image/jpeg', data: data.b64 } });
    return aiPanggil_([blk, { type: 'text', text: 'Dokumen di atas ialah senarai subjek dan guru mengikut kelas. Bagi setiap baris templat berikut (i, kelas, subjek), nyatakan nama guru yang mengajar subjek itu di kelas itu menurut dokumen. ' +
      'Kod kelas: angka tingkatan + huruf awal nama kelas (cth 3A = 3 Amanah, 4G = 4 Gigih). Subjek ditulis nama penuh; dokumen mungkin guna singkatan (BI, PI/PM, RBT…). ' +
      'Nama dalam dokumen mungkin terpotong – padankan kepada nama penuh dalam <nama_guru_dikenali> jika jelas; jika tiada padanan jelas, salin nama seperti dalam dokumen. ' +
      'Jika baris tiada dalam dokumen, beri guru = [] (jangan teka). Pulangkan SEMUA baris yang diberi.\n\n<nama_guru_dikenali>\n' + (data.namaDikenali || []).join('\n') +
      '\n</nama_guru_dikenali>\n\n<baris_templat>\n' + (data.baris || []).map(function (b) { return b.i + ' | ' + b.kelas + ' | ' + b.subjek; }).join('\n') + '\n</baris_templat>' }],
      s({ baris: { type: 'array', items: s({ i: { type: 'integer' }, guru: { type: 'array', items: STR } }) } }), AI_SISTEM_);
  }
  if (tugas === 'isuJadual') {        // Jadual Guru: terangkan isu (tiada nama guru – hanya kod kelas, bilangan & had)
    return aiPanggil_([{ type: 'text', text: 'Penyusun jadual waktu sekolah gagal menyelesaikan beberapa isu. Terangkan punca kepada guru (bahasa mudah, ringkas) dan cadangkan perubahan konkrit pada tetapan/templat (cth naikkan had waktu hari tertentu, ubah susunan blok, kurangkan waktu, longgarkan kumpulan serentak). ' +
      'Guru dirujuk sebagai "Guru #n" (nama disembunyikan).\n\n<data>\n' + JSON.stringify(data) + '\n</data>' }],
      s({ ringkasan: STR, cadangan: { type: 'array', items: STR } }), AI_SISTEM_);
  }
  if (tugas === 'reliefMesej') {      // Relief: mesej bebas (WhatsApp) → guru tidak hadir + kelas tiada + nama tidak dipadankan
    var JAM = { type: 'string', description: 'HH:MM (24 jam) atau "" jika tidak dinyatakan' };
    return aiPanggil_([{ type: 'text', text: 'Mesej berikut daripada kumpulan WhatsApp sekolah menyatakan guru yang tidak hadir / tidak mengajar pada ' + (data.tarikh || 'hari ini') + ', ' + (data.sesi || 'sesi pagi 07:30–14:30') + '.\n' +
      'PERATURAN:\n' +
      '1. Padankan setiap guru kepada SATU nama tepat dalam <senarai_guru> (salin nama itu sepenuhnya). Jika tiada padanan, ATAU padan lebih daripada seorang guru (cth dua guru bernama Hafizah), JANGAN teka dan JANGAN abaikan: masukkan ke tidakDipadankan (teks asal + sebab, cth "tiada dalam senarai guru" / "padan 2 guru: A, B").\n' +
      '2. alasan: pilih yang paling hampir daripada <alasan> (atau tulis ringkas huruf besar).\n' +
      '3. Julat: bahagian = "penuh" (sepanjang hari / tiada masa disebut), "selepasRehat" (lepas rehat), "sebelumRehat" (pagi sahaja / sebelum rehat), atau "julat" (ada jam atau waktu).\n' +
      '   Bagi "julat": isi mula/tamat (jam 24 jam ikut sesi; "9.30" sesi pagi = 09:30, "2.30" sesi petang = 14:30) dan/atau dari/hingga (nombor waktu, cth "waktu 1-2" → dari 1 hingga 2; 0 jika tiada).\n' +
      '   "Lewat, sampai 9.30" = tidak hadir dari mula sesi hingga 09:30 → mula "", tamat "09:30". "Balik pukul 11" = dari 11:00 hingga tamat sesi → mula "11:00", tamat "".\n' +
      '4. program: setiap program/aktiviti yang melibatkan KELAS (Sentuhan Akhir, lawatan, kem, sukan, peperiksaan di dewan dll.) – kelas ini tidak perlu relief. Satu item bagi setiap program (boleh 2–3 sehari): kelas (cth ["5M","5N"]), nama program, mula/tamat HH:MM jika jam disebut ("" = sepanjang hari; "5M lawatan 8–11" → mula "08:00", tamat "11:00").\n\n<mesej>\n' + String(data.mesej || '') +
      '\n</mesej>\n<senarai_guru>\n' + (data.guru || []).join('\n') + '\n</senarai_guru>\n<alasan>\n' + (data.alasan || []).join(', ') + '\n</alasan>' }],
      s({
        tidakHadir: { type: 'array', items: s({ nama: STR, alasan: STR, bahagian: { type: 'string', enum: ['penuh', 'julat', 'selepasRehat', 'sebelumRehat'] },
          mula: JAM, tamat: JAM, dari: { type: 'integer', description: 'nombor waktu mula, 0 jika tiada' }, hingga: { type: 'integer', description: 'nombor waktu akhir, 0 jika tiada' }, catatan: STR }) },
        program: { type: 'array', items: s({ kelas: { type: 'array', items: STR }, nama: STR, mula: JAM, tamat: JAM }) },
        tidakDipadankan: { type: 'array', items: s({ teks: STR, sebab: STR }) }
      }), AI_SISTEM_);
  }
  if (tugas === 'senaraiNama') {      // Dokumen Lawatan: senarai nama guru & murid daripada PDF / gambar (termasuk tulisan tangan)
    var bk = /pdf/i.test(data.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data.b64 } }
      : { type: 'image', source: { type: 'base64', media_type: data.jenis || 'image/jpeg', data: data.b64 } };
    var org = function (p) { return s(p); };
    return aiPanggil_([bk, { type: 'text', text: 'Salin SEMUA nama dalam senarai ini, dipisahkan kepada guru (pengiring) dan murid. Salin No. KP / IC tepat seperti tertulis (digit sahaja jika boleh). ' +
      'Kelas ditulis seperti "4 AMANAH" / "4A". Jantina: LELAKI / PEREMPUAN jika tertera atau jelas daripada BIN/BINTI, jika tidak kosong. Jangan tinggalkan mana-mana baris, termasuk nama berulang.' }],
      s({ guru: { type: 'array', items: org({ nama: STR, ic: STR, jantina: STR, jawatan: STR, tel: STR }) },
          murid: { type: 'array', items: org({ nama: STR, ic: STR, kelas: STR, jantina: STR, alamat: STR, tel: STR }) } }), AI_SISTEM_);
  }
  if (tugas === 'keputusanSpm') {     // Keputusan Percubaan SPM (PDF / gambar slip / analisis) → gred setiap murid
    var bk = /pdf/i.test(data.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data.b64 } }
      : { type: 'image', source: { type: 'base64', media_type: data.jenis || 'image/jpeg', data: data.b64 } };
    return aiPanggil_([bk, { type: 'text', text: 'Ini keputusan peperiksaan Percubaan SPM (slip murid, senarai keputusan kelas atau analisis). Senaraikan SETIAP murid dengan gred setiap mata pelajaran tepat seperti tertulis ' +
      '(gred SPM: A+, A, A-, B+, B, C+, C, D, E, G atau TH). Nama murid dalam HURUF BESAR seperti tertulis. Angka giliran / No. KP jika ada, jika tiada "". Abaikan jumlah, GPS, kedudukan & ulasan.' }],
      s({ murid: { type: 'array', items: s({ nama: STR, angka_giliran: STR, no_kp: STR, keputusan: { type: 'array', items: s({ subjek: STR, gred: STR }) } }) } }),
      'Anda membantu guru SMK Desa Tun Hussein Onn membaca keputusan peperiksaan murid dengan tepat. Jangan teka gred yang tidak terbaca.');
  }
  if (tugas === 'testimonial') {      // Testimonial: cadang Catatan/Pujian + gred A–E daripada rekod murid (TANPA nama / No. KP)
    var GK = ['g_kecerdasan', 'g_sikap', 'g_kemajuan', 'g_usaha', 'g_tabah', 'g_tanggungjawab', 'g_berdikari', 'g_yakin', 'g_pimpin', 'g_hadir', 'g_gaul', 'g_kerjasama', 'g_kelakuan'];
    var pg = { i: { type: 'integer' }, catatan: { type: 'string', description: 'satu ayat pujian untuk majikan, maks 110 aksara, ayat biasa (bukan huruf besar)' } };
    GK.forEach(function (k) { pg[k] = { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] }; });
    return aiPanggil_([{ type: 'text', text: 'Berikut rekod murid ' + (data.kelas || '') + ' yang tamat/berhenti sekolah (JSON, tanpa nama). Untuk SETIAP murid (ikut i), sediakan:\n' +
      '1. catatan: SATU ayat pujian ringkas dalam Bahasa Melayu untuk Sijil Testimonial (maks 110 aksara), ditujukan kepada bakal majikan/IPT. ' +
      'Berdasarkan bukti dalam rekod (jawatan, pasukan, kelab, sukan, wakil, pengawas, kelakuan, kehadiran). Contoh gaya: "Pemimpin berwibawa sebagai Pengerusi Kor Kadet Polis; berdisiplin, bertanggungjawab dan berbakat dalam seni reka." ' +
      'Huruf besar hanya pada awal ayat & nama khas (cth Kor Kadet Polis). Jangan reka pencapaian yang tiada dalam rekod. Jangan sebut nama murid. Elakkan ayat yang sama bagi semua murid.\n' +
      '2. Gred A–E (A Cemerlang, B Baik, C Sederhana, D Bawah Sederhana, E Lemah) bagi: g_kecerdasan, g_sikap (sikap terhadap pelajaran), g_kemajuan (kemajuan akademik), g_usaha (daya usaha), g_tabah (ketabahan), ' +
      'g_tanggungjawab, g_berdikari, g_yakin (keyakinan), g_pimpin (kepimpinan), g_hadir (kedatangan: ikut % hadir jika ada), g_gaul (pergaulan), g_kerjasama, g_kelakuan. ' +
      'Jika gred sudah diberi guru dalam "gred", kekalkan nilai itu. Bersikap adil & berhemah: A hanya jika ada bukti jelas (cth jawatan tertinggi → kepimpinan A; wakil negeri/kebangsaan → keyakinan/daya usaha A; kehadiran tinggi & kelakuan sangat baik → tanggungjawab A). ' +
      'Tanpa bukti khusus beri B. Kecerdasan & kemajuan akademik: jika ada "percubaanSpm" (gred setiap subjek & GPMP: 0 terbaik … 9 terendah) nilai berdasarkannya; jika tiada data akademik beri B. Jika ada subjek cemerlang (A+/A) boleh disebut dalam catatan. Jangan beri D/E tanpa bukti negatif.\n\n<rekod>\n' + JSON.stringify(data.murid || []) + '\n</rekod>' }],
      s({ murid: { type: 'array', items: s(pg) } }),
      'Anda membantu guru SMK Desa Tun Hussein Onn (Kuala Lumpur) menyediakan Sijil Testimonial murid. Tulis dalam Bahasa Melayu baku, positif, jujur dan berasaskan bukti.');
  }
  if (tugas === 'sijilBerhenti') {    // Sijil Berhenti: borang murid (imbasan / gambar, tulisan tangan) → medan sijil
    var bs = /pdf/i.test(data.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data.b64 } }
      : { type: 'image', source: { type: 'base64', media_type: data.jenis || 'image/jpeg', data: data.b64 } };
    var prop = {};
    (data.medan || []).forEach(function (m) { prop[m.k] = { type: 'string', description: m.l + (m.t ? ' (format YYYY-MM-DD)' : '') + (m.k === 'no_kp' ? ' (12 digit, tanpa sengkang)' : '') }; });
    return aiPanggil_([bs, { type: 'text', text: 'Ini borang maklumat murid untuk Sijil Berhenti Sekolah (mungkin tulisan tangan, satu atau beberapa murid). ' +
      'Baca setiap murid dan isi semua medan tepat seperti ditulis. Nama, nama penjaga, kelakuan & sebab berhenti dalam HURUF BESAR. ' +
      'Tarikh tukar ke YYYY-MM-DD. No. KP 12 digit tanpa sengkang. Medan yang kosong/tidak terbaca = "" (jangan teka). ' +
      'Jika tulisan kabur, beri bacaan terbaik dan sebut medan itu dalam _ragu.' }],
      s({ murid: { type: 'array', items: s(Object.assign(prop, { _ragu: { type: 'string', description: 'medan yang kabur/tidak pasti, atau kosong' } })) } }), AI_SISTEM_);
  }
  if (tugas === 'dokumentasi') {      // Dokumentasi program: kertas kerja / OPR / nota → kandungan buku dokumentasi
    var bahan = [];
    (data.fail || []).forEach(function (f) {
      if (f.teks) bahan.push({ type: 'text', text: '<bahan nama="' + f.nama + '">\n' + f.teks + '\n</bahan>' });
      else bahan.push(/pdf/i.test(f.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.b64 } }
        : { type: 'image', source: { type: 'base64', media_type: f.jenis || 'image/jpeg', data: f.b64 } });
    });
    bahan.push({ type: 'text', text: 'Sediakan kandungan BUKU DOKUMENTASI program sekolah berdasarkan bahan di atas' + (data.nota ? ' dan nota guru berikut:\n<nota>\n' + data.nota + '\n</nota>' : '.') +
      ' Gaya: laporan rasmi sekolah KPM, Bahasa Melayu baku, ayat lengkap dan profesional. Pengenalan 2 perenggan. Objektif 4–6 butir. ' +
      'Laporan: rumusan pelaksanaan, kekuatan, penambahbaikan & impak berdasarkan bahan (jangan reka angka/keputusan yang tiada; tulis umum jika tiada data). ' +
      'Jadual program: lajur & baris jika ada dalam bahan, jika tiada beri lajur [] dan baris []. Jawatankuasa hanya jika ada dalam bahan.' });
    var J = { type: 'array', items: STR };
    return aiPanggil_(bahan, s({
      tajuk: { type: 'string', description: 'nama program HURUF BESAR' }, subtajuk: STR, tahun: STR,
      tarikh: STR, tempat: STR, masa: STR, sasaran: STR,
      pengenalan: J, pelaksanaan: { type: 'array', items: s({ tajuk: STR, isi: STR }) },
      objektif: J, keperluan: J, penglibatan: J,
      jadual: s({ lajur: J, baris: { type: 'array', items: J } }),
      jkInduk: { type: 'array', items: s({ jawatan: STR, nama: STR }) },
      jkPelaksana: { type: 'array', items: s({ jawatankuasa: STR, nama: STR, tugas: STR }) },
      laporan: s({ rumusan: J, kekuatan: J, penambahbaikan: J, impak: J })
    }), AI_SISTEM_);
  }
  if (tugas === 'rphJadual') {        // RPH: baca jadual kelas/guru (gambar/PDF) → slot mengajar
    var bj = bahanAI_(data.fail);
    bj.push({ type: 'text', text: 'Ini jadual waktu ' + (data.guru ? 'guru "' + data.guru + '"' : 'kelas/guru') + '. Senaraikan SEMUA waktu PdPc (abaikan rehat, perhimpunan & tugas bukan mengajar). ' +
      'Satu entri bagi setiap blok berturutan (waktu berkembar = satu entri). hari: Isnin/Selasa/Rabu/Khamis/Jumaat. waktuMula/waktuTamat: nombor waktu (1-14). masa: "7.30 – 8.30 pagi". kelas: cth "4A" atau "4 Amanah". subjek: nama penuh mata pelajaran.' });
    return aiPanggil_(bj, s({ slot: { type: 'array', items: s({ hari: STR, waktuMula: { type: 'integer' }, waktuTamat: { type: 'integer' }, masa: STR, kelas: STR, subjek: STR }) } }), RPH_SISTEM_);
  }
  if (tugas === 'rph') {              // RPH mingguan: DSKP + RPT + poster + nota → RPH setiap waktu PdPc
    var br = bahanAI_(data.fail);
    var senarai = (data.pdp || []).map(function (x) {
      return '- id ' + x.id + ': ' + x.hari + ' ' + x.tarikh + ', kelas ' + x.kelas + ' (' + x.bil + ' murid), waktu ' + x.waktu + ', ' + x.masa;
    }).join('\n');
    br.push({ type: 'text', text: 'Mata pelajaran: ' + data.subjek + '. Minggu persekolahan ke-' + data.minggu + ' (' + data.julat + '). Guru: ' + (data.guru || '-') + '.\n' +
      'Sediakan RANCANGAN PENGAJARAN HARIAN (RPH) lengkap bagi SETIAP sesi PdPc berikut (satu RPH bagi setiap id):\n' + senarai + '\n' +
      (data.nota ? '<nota_guru>\n' + data.nota + '\n</nota_guru>\n' : '') +
      (data.sebelum ? 'Topik minggu lepas (untuk kesinambungan): ' + data.sebelum + '\n' : '') +
      'Panduan:\n' +
      '1. Tentukan topik minggu ini daripada RPT (minggu ke-' + data.minggu + '). Jika RPT tiada, guna urutan DSKP & nota guru. Jika ada poster/program sekolah minggu ini, kaitkan dengan sesuai.\n' +
      '2. Bidang/Tema/Tajuk, Standard Kandungan (SK) & Standard Pembelajaran (SP) DIPETIK TEPAT daripada DSKP berserta kod (cth "2.1 Kedaulatan negara", "2.1.3 Menghuraikan ..."). Sub tajuk, SK & SP: 1–3 item; [] jika tiada.\n' +
      '3. Sesi berturutan untuk kelas yang sama mesti BERSAMBUNG (SP seterusnya / pengukuhan / latihan), bukan berulang. Kelas berbeza pada aras sama boleh topik sama tetapi aktiviti berbeza sedikit.\n' +
      '4. Objektif: 2–4, bermula "Murid dapat ..." diganti kata kerja boleh diukur (menyatakan, menerangkan, menghuraikan, menyelesaikan …) dengan kriteria (cth "sekurang-kurangnya 3 …").\n' +
      '5. Aktiviti: 5–8 langkah ringkas & praktikal mengikut masa sesi: set induksi → aktiviti utama (PAK21/i-THINK/kolaboratif/KBAT bila sesuai) → pentaksiran/latihan → penutup/rumusan. Satu ayat setiap langkah.\n' +
      '6. bbm: bahan bantu mengajar ringkas. nilai: nilai murni / EMK ringkas.\n' +
      '7. Refleksi: 3–5 ayat ringkas, ditulis seolah-olah PdPc telah berlaku, menggunakan bilangan murid kelas tersebut (cth "26/30 murid dapat mencapai objektif pembelajaran.", "4 murid yang belum menguasai akan diberi bimbingan / latihan pengukuhan pada sesi seterusnya."). Angka munasabah (70–95% menguasai).\n' +
      'Pulangkan rph dengan id yang sama seperti senarai.' });
    var LS = { type: 'array', items: STR };
    return aiPanggil_(br, s({ rph: { type: 'array', items: s({
      id: STR, tajuk: { type: 'string', description: 'Bidang / Tema / Tajuk' }, subTajuk: LS, sk: LS, sp: LS,
      objektif: LS, aktiviti: LS, bbm: STR, nilai: STR, refleksi: LS }) } }), RPH_SISTEM_);
  }
  if (tugas === 'surat') {            // Surat rasmi am: nota / fail → tajuk, penerima, perenggan, butiran
    var bs = bahanAI_(data.fail);
    bs.push({ type: 'text', text: 'Tulis SURAT RASMI sekolah jenis "' + data.jenis + '" daripada SMK Desa Tun Hussein Onn, Kuala Lumpur, berdasarkan ' + (data.nota ? 'nota guru:\n<nota>\n' + data.nota + '\n</nota>\n' : 'bahan di atas.\n') +
      'Format surat rasmi KPM: perenggan 1 ("Dengan segala hormatnya perkara di atas adalah dirujuk.") TIDAK perlu ditulis – mulakan dengan perenggan 2. 2–4 perenggan ringkas, sopan & rasmi. ' +
      'Jika ada tarikh/masa/tempat/perkara, letak dalam butiran (label & nilai) yang dipapar selepas perenggan pertama – perenggan pertama berakhir dengan "seperti butiran berikut:". ' +
      'penerima: alamat penerima baris demi baris (gunakan gelaran rasmi cth "Yang Berbahagia", "Pengarah"); jika kepada ibu bapa, "Ibu Bapa / Penjaga\n...". salam: "Tuan/Puan," / "Yang Berbahagia Dato\', " dsb. ' +
      'tajuk: HURUF BESAR. Jangan reka nombor telefon / nama yang tiada dalam bahan – tulis "…" jika perlu diisi guru. Contoh gaya:\n' + JSON.stringify(data.contoh || {}) });
    return aiPanggil_(bs, s({ tajuk: STR, penerima: STR, salam: STR, perenggan: { type: 'array', items: STR }, butiran: { type: 'array', items: s({ label: STR, nilai: STR }) }, sk: { type: 'array', items: STR } }), RPH_SISTEM_.replace(/menulis Rancangan Pengajaran Harian \(RPH\)/, 'menulis surat rasmi sekolah'));
  }
  if (tugas === 'minit') {            // Minit mesyuarat: nota / gambar nota / agenda → minit rasmi
    var bm = bahanAI_(data.fail);
    bm.push({ type: 'text', text: 'Sediakan MINIT MESYUARAT rasmi sekolah (format KPM) berdasarkan bahan di atas' + (data.nota ? ' dan nota/catatan mesyuarat berikut:\n<nota>\n' + data.nota + '\n</nota>\n' : '.\n') +
      'Maklumat diketahui: ' + JSON.stringify(data.info || {}) + '\n' +
      'Susunan perkara lazim: 1.0 Ucapan Alu-aluan Pengerusi, 2.0 Pengesahan Minit Mesyuarat Lalu, 3.0 Perkara Berbangkit, 4.0 dan seterusnya agenda/perkara dibincangkan, kemudian Hal-hal Lain, dan akhir sekali Penutup / Penangguhan (cth "Mesyuarat ditangguhkan pada jam 3.30 petang."). ' +
      'Setiap perkara: tajuk HURUF BESAR, isi sebagai butiran bernombor ringkas dalam ayat laporan pasif ("Pengerusi memaklumkan bahawa…", "Mesyuarat bersetuju…"), dan tindakan (nama/jawatan yang bertanggungjawab, atau "Makluman" / "Semua guru"). ' +
      'Jangan reka keputusan, angka atau nama yang tiada dalam bahan – gunakan "…" jika perlu diisi. Senarai kehadiran hanya jika ada dalam bahan atau maklumat.' });
    var Lm = { type: 'array', items: STR };
    return aiPanggil_(bm, s({ tajuk: { type: 'string', description: 'cth MINIT MESYUARAT PANITIA SEJARAH BIL. 4/2026' }, tarikh: STR, masa: STR, tempat: STR, pengerusi: STR,
      hadir: Lm, tidakHadir: Lm, turutHadir: Lm,
      perkara: { type: 'array', items: s({ tajuk: STR, isi: Lm, tindakan: STR }) } }), RPH_SISTEM_.replace(/menulis Rancangan Pengajaran Harian \(RPH\)/, 'menulis minit mesyuarat sekolah'));
  }
  if (tugas === 'curai') {            // e-Minit Curai: nota/slaid taklimat → medan borang rasmi minit curai
    var bc = bahanAI_(data.fail);
    bc.push({ type: 'text', text: 'Seorang guru menghadiri mesyuarat/taklimat dan perlu mengisi borang MINIT CURAI sekolah. Berdasarkan bahan di atas' + (data.nota ? ' dan catatan guru berikut:\n<nota>\n' + data.nota + '\n</nota>\n' : '.\n') +
      'Maklumat sedia ada (kekalkan jika tiada dalam bahan): ' + JSON.stringify(data.info || {}) + '\n' +
      'Isi: tajuk mesyuarat/taklimat; unit ("Kurikulum", "Kokurikulum" atau "HEM", kosong jika tidak pasti); tarikh (YYYY-MM-DD); mula & tamat (HH:MM 24 jam); tempat; pengerusi; penganjur; turut (siapa yang turut hadir). ' +
      'perkara = maksimum 7 perkara utama yang dibincangkan, setiap satu SATU perenggan ringkas (1–3 ayat) dalam ayat laporan ("Penceramah menerangkan…", "Peserta dimaklumkan bahawa…"), tanpa baris baharu. ' +
      'tindakan = tindakan bagi setiap perkara mengikut susunan yang sama (cth "Semua guru", "Guru mata pelajaran", "Ketua Panitia", "Makluman"). ' +
      'Jangan reka nama, angka, tarikh atau keputusan yang tiada dalam bahan – gunakan "…" jika tidak diketahui.' });
    return aiPanggil_(bc, s({ tajuk: STR, unit: { type: 'string', enum: ['', 'Kurikulum', 'Kokurikulum', 'HEM'] }, tarikh: STR, mula: STR, tamat: STR, tempat: STR, pengerusi: STR, penganjur: STR, turut: STR,
      perkara: { type: 'array', items: STR }, tindakan: { type: 'array', items: STR } }), RPH_SISTEM_.replace(/menulis Rancangan Pengajaran Harian \(RPH\)/, 'mengisi minit curai mesyuarat/taklimat sekolah'));
  }
  if (tugas === 'postMortem') {       // Post-mortem peperiksaan: statistik → laporan panitia
    var bp = bahanAI_(data.fail);
    bp.push({ type: 'text', text: 'Anda membantu panitia ' + data.subjek + ' Tingkatan ' + data.ting + ' ' + data.tahun + ' menyediakan LAPORAN POST-MORTEM peperiksaan. Statistik sebenar (dikira oleh sistem):\n' +
      JSON.stringify(data.statistik) + '\n' + (data.nota ? 'Catatan guru / analisis item:\n<nota>\n' + data.nota + '\n</nota>\n' : '') +
      'Tulis untuk SETIAP peperiksaan yang ada data (L1 = ' + data.label[0] + ', L2 = ' + data.label[1] + '): isu/faktor penurunan atau peningkatan (3–5 butir, rujuk angka sebenar: GP berbanding ETR/peperiksaan lalu, % lulus, bilangan gagal kritikal/hampir lulus, taburan gred), ' +
      'cadangan tindakan penambahbaikan panitia (3–5 butir praktikal: analisis item, latih tubi, teknik menjawab, kelas intervensi, bimbingan murid sasaran), dan 2–4 langkah intervensi (program, kumpulan sasaran cth "Murid gagal kritikal (5 orang)", tempoh/tarikh, status cth "Dirancang"/"Sedang dilaksanakan"). ' +
      'L3 (' + data.label[2] + '): kekuatan, kelemahan & langkah penambahbaikan (3–4 butir setiap satu) jika ada data ' + data.label[2] + '; jika tiada, beri [] semua. Peperiksaan tanpa data: beri [] semua. Ayat ringkas (maks ~18 patah perkataan setiap butir), Bahasa Melayu baku. Jangan reka angka.' });
    var Lp = { type: 'array', items: STR };
    var lap = s({ isu: Lp, cadangan: Lp, intervensi: { type: 'array', items: s({ program: STR, sasaran: STR, tempoh: STR, status: STR }) } });
    return aiPanggil_(bp, s({ L1: lap, L2: lap, L3: s({ kekuatan: Lp, kelemahan: Lp, langkah: Lp }) }), RPH_SISTEM_.replace(/menulis Rancangan Pengajaran Harian \(RPH\)/, 'menganalisis keputusan peperiksaan (post-mortem)'));
  }
  var SIS = function (x) { return RPH_SISTEM_.replace(/menulis Rancangan Pengajaran Harian \(RPH\)/, x); };
  var LS2 = { type: 'array', items: STR };
  if (tugas === 'reliefBahan') {      // A. Bahan kelas relief: tugasan ringkas ikut subjek & tingkatan
    return aiPanggil_([{ type: 'text', text: 'Sediakan BAHAN KELAS RELIEF (tugasan bertulis kendiri) untuk setiap kumpulan berikut. Guru pengganti mungkin bukan guru subjek, jadi tugasan mesti boleh dibuat murid sendiri tanpa penerangan panjang. ' +
      'Pilih topik ulang kaji yang sesuai KSSM untuk tingkatan tersebut (atau topik yang diberi). Setiap kumpulan: tajuk, arahan ringkas, nota ringkas (3–5 baris fakta penting), 6–8 soalan (campuran objektif/struktur/KBAT, nombor dalam teks), dan skema jawapan ringkas. Masa: ikut minit diberi.\n' +
      JSON.stringify(data.kumpulan) }],
      s({ bahan: { type: 'array', items: s({ id: STR, tajuk: STR, arahan: STR, nota: LS2, soalan: LS2, jawapan: LS2 }) } }), SIS('menyediakan bahan kelas relief'));
  }
  if (tugas === 'lembaranKerja') {    // B. Lembaran kerja / kuiz daripada RPH
    return aiPanggil_([{ type: 'text', text: 'Sediakan LEMBARAN KERJA murid berdasarkan RPH berikut (mata pelajaran ' + data.subjek + ', kelas ' + data.kelas + '):\n' + JSON.stringify(data.rph) + '\n' +
      'Jenis: ' + (data.jenis || 'campuran') + '. Bilangan soalan: ' + (data.bil || 10) + '. Selaras dengan SP & objektif; aras mudah → KBAT. Soalan objektif beri pilihan A–D dalam teks soalan (baris baharu). Beri skema jawapan bernombor sepadan. Bahasa ikut mata pelajaran.' }],
      s({ tajuk: STR, arahan: STR, soalan: LS2, jawapan: LS2 }), SIS('menyediakan lembaran kerja murid'));
  }
  if (tugas === 'kapsyen') {          // E. Kapsyen gambar dokumentasi
    var g = (data.gambar || []).map(function (b, i) { return [{ type: 'text', text: 'Gambar ' + (i + 1) + ':' }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b } }]; });
    g = [].concat.apply([], g);
    g.push({ type: 'text', text: 'Program: ' + (data.program || '-') + (data.bahagian ? '. Bahagian lampiran: ' + data.bahagian : '') + '. Tulis kapsyen dokumentasi rasmi sekolah (Bahasa Melayu, 6–14 patah perkataan, huraikan aktiviti dalam gambar – jangan reka nama orang) untuk SETIAP gambar mengikut urutan. ' +
      'terbaik: nombor gambar (1..n) yang paling sesuai dijadikan gambar utama, susunan maksimum 6.' });
    return aiPanggil_(g, s({ kapsyen: LS2, terbaik: { type: 'array', items: { type: 'integer' } } }), SIS('menyediakan dokumentasi program sekolah'));
  }
  if (tugas === 'ulasan') {           // H. Ulasan murid pukal (tanpa nama – kod M1, M2…)
    return aiPanggil_([{ type: 'text', text: 'Tulis ULASAN GURU yang peribadi untuk setiap murid berikut. Jenis: ' + data.jenis + '. Mata pelajaran/konteks: ' + (data.konteks || '-') + '. Bahasa: ' + (data.bahasa || 'Bahasa Melayu') + '. Panjang: ' + (data.panjang || '2–3 ayat') + '.\n' +
      'Gunakan "murid ini"/"beliau" (atau "he/she" ikut jantina dalam BI) – JANGAN tulis nama. Ulasan mesti berbeza antara murid, berdasarkan markah/TP & catatan, positif & membina: kekuatan, aspek ditambah baik, cadangan konkrit. Elak ayat templat berulang.\n' + JSON.stringify(data.murid) }],
      s({ ulasan: { type: 'array', items: s({ id: STR, teks: STR }) } }), SIS('menulis ulasan prestasi murid'));
  }
  if (tugas === 'pakejProgram') {     // F. Pakej program: kertas kerja → data untuk semua dokumen
    var bk2 = bahanAI_(data.fail);
    bk2.push({ type: 'text', text: 'Ekstrak maklumat PROGRAM sekolah daripada bahan' + (data.nota ? ' dan nota: ' + data.nota : '') + ', kemudian sediakan kandungan untuk dokumen berkaitan. Tarikh ISO YYYY-MM-DD jika diketahui. ' +
      'pengenalan: 2 perenggan ringkas. objektif: 3–5. jemputan: perenggan surat jemputan kepada tetamu (perenggan 1 berakhir "seperti butiran berikut:", perenggan 2 menjemput hadir). terimaKasih: 2–3 perenggan surat penghargaan kepada penyumbang/tetamu selepas program. ' +
      'kebenaranTujuan: tujuan program untuk surat kebenaran ibu bapa (1 ayat). Jangan reka maklumat – kosongkan jika tiada.' });
    return aiPanggil_(bk2, s({ nama: STR, tarikhMula: STR, tarikhTamat: STR, masa: STR, tempat: STR, anjuran: STR, sasaran: STR, penyelaras: STR, guru: LS2, tetamu: STR, bayaran: STR, pengangkutan: STR,
      pengenalan: LS2, objektif: LS2, jemputan: LS2, terimaKasih: LS2, kebenaranTujuan: STR, lawatan: { type: 'boolean', description: 'true jika program di luar sekolah / lawatan' } }), SIS('menyediakan dokumen program sekolah'));
  }
  if (tugas === 'rptTakwim') {        // RPT: takwim → senarai minggu persekolahan
    var bt = bahanAI_(data.fail);
    bt.push({ type: 'text', text: 'Ini TAKWIM / kalendar akademik sekolah ' + (data.tahun || '') + (data.kumpulan ? ' (' + data.kumpulan + ')' : '') + '. Senaraikan SETIAP minggu dari minggu pertama persekolahan hingga minggu terakhir, mengikut urutan, termasuk minggu cuti. ' +
      'Setiap minggu: minggu (nombor minggu persekolahan; minggu cuti juga diberi nombor turutan jika takwim berbuat demikian, jika tidak 0), mula & tamat (YYYY-MM-DD, hari pertama & terakhir persekolahan minggu itu), jenis: "PdP" | "Cuti" | "Peperiksaan" | "Program", catatan ringkas (cth "Cuti Penggal 1", "UASA", "Hari Kokurikulum", "Cuti Hari Raya Aidilfitri 2 hari"). ' +
      'Minggu PdP yang ada cuti umum 1–2 hari tetap "PdP" dengan catatan cuti tersebut.' });
    return aiPanggil_(bt, s({ minggu: { type: 'array', items: s({ minggu: { type: 'integer' }, mula: STR, tamat: STR, jenis: STR, catatan: STR }) } }), SIS('menyediakan Rancangan Pengajaran Tahunan (RPT)'));
  }
  if (tugas === 'rpt') {              // RPT: DSKP + minggu → tema/SK/SP setiap minggu
    var br2 = bahanAI_(data.fail);
    br2.push({ type: 'text', text: 'Sediakan RANCANGAN PENGAJARAN TAHUNAN (RPT) ' + data.subjek + ' Tingkatan ' + data.ting + ' tahun ' + data.tahun + ' (' + (data.waktu || '-') + ' seminggu). ' +
      'Agihkan SEMUA Standard Kandungan & Standard Pembelajaran DSKP tingkatan ini mengikut urutan DSKP ke atas minggu PdP berikut (bahagian ' + data.bahagian + '):\n' +
      data.minggu.map(function (m) { return 'M' + m.minggu + ' (' + m.mula + ' – ' + m.tamat + ') ' + m.jenis + (m.catatan ? ' · ' + m.catatan : ''); }).join('\n') + '\n' +
      (data.sebelum ? 'Bahagian sebelum ini berakhir dengan: ' + data.sebelum + ' – sambung selepas itu.\n' : '') + (data.nota ? 'Nota guru: ' + data.nota + '\n' : '') +
      'Panduan: kod & pernyataan SK/SP dipetik tepat daripada DSKP; minggu yang banyak cuti → kurang SP; minggu "Peperiksaan" → tema "Peperiksaan / Ulang kaji"; 1–2 minggu sebelum peperiksaan boleh ulang kaji/pengukuhan; jangan tinggalkan SP; ' +
      'catatan: cadangan ringkas (EMK/PAK21/pentaksiran/ulang kaji) atau catatan takwim. Pulangkan satu baris untuk SETIAP minggu yang disenaraikan (guna nombor minggu yang sama).' });
    var L3 = { type: 'array', items: STR };
    return aiPanggil_(br2, s({ baris: { type: 'array', items: s({ minggu: { type: 'integer' }, tema: STR, sk: L3, sp: L3, catatan: STR }) } }), SIS('menyediakan Rancangan Pengajaran Tahunan (RPT)'));
  }
  throw new Error('Tugas AI tidak dikenali.');
}
/** Templat PPTX Post-Mortem (JSON) – dimuat hanya apabila guru menjana fail. */
function pmTemplat() { return HtmlService.createHtmlOutputFromFile('PmTemplat').getContent(); }
/** Bahan fail untuk AI: {nama, teks} | {nama, b64, jenis} */
function bahanAI_(fail) {
  var out = [];
  (fail || []).forEach(function (f) {
    if (f.teks) out.push({ type: 'text', text: '<bahan nama="' + f.nama + '">\n' + f.teks + '\n</bahan>' });
    else if (f.b64) out.push(/pdf/i.test(f.jenis) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.b64 } }
      : { type: 'image', source: { type: 'base64', media_type: f.jenis || 'image/jpeg', data: f.b64 } });
  });
  return out;
}
var RPH_SISTEM_ = 'Anda guru pakar kurikulum KPM Malaysia (KSSM sekolah menengah) yang membantu guru SMK Desa Tun Hussein Onn menulis Rancangan Pengajaran Harian (RPH). ' +
  'Tulis dalam Bahasa Melayu baku (atau Bahasa Inggeris untuk mata pelajaran Bahasa Inggeris / DLP), ringkas, praktikal dan selaras dengan DSKP & RPT yang diberi. ' +
  'Petik kod dan pernyataan SK/SP tepat daripada DSKP; jangan reka kod yang tiada dalam DSKP.';

/* =====================================================================
 * TEMPAHAN BILIK / PERALATAN (termasuk Surau Usamah bin Zaid)
 * Disimpan dalam Script Properties (TEMPAH_), rekod > 60 hari lalu dibuang automatik.
 * ===================================================================== */
var TEMPAH_KUNCI = 'TEMPAH_';
var TEMPAH_SUMBER_LALAI = [
  { id: 'surau', nama: 'Surau Usamah bin Zaid', ik: '🕌' }, { id: 'mesyuarat', nama: 'Bilik Mesyuarat Utama', ik: '👥' },
  { id: 'dewan', nama: 'Dewan Sekolah', ik: '🏛️' }, { id: 'media', nama: 'Bilik Media', ik: '🎬' },
  { id: 'komputer', nama: 'Makmal Komputer', ik: '💻' }, { id: 'pss', nama: 'Pusat Sumber Sekolah', ik: '📚' },
  { id: 'bestari', nama: 'Laman Bestari', ik: '🌳' }, { id: 'sains', nama: 'Makmal Sains', ik: '🔬' },
  { id: 'projektor', nama: 'Projektor Mudah Alih', ik: '📽️' }, { id: 'pa', nama: 'Sistem PA / Pembesar Suara', ik: '🔊' }];
function tempahBaca_() { var d = bacaBesar_(TEMPAH_KUNCI); return d || { sumber: TEMPAH_SUMBER_LALAI, tempahan: [] }; }
function tempahTulis_(d) {
  var had = Utilities.formatDate(new Date(Date.now() - 60 * 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  d.tempahan = d.tempahan.filter(function (t) { return t.tarikh >= had; });
  var json = JSON.stringify(d);
  if (json.length > 120000) throw new Error('Storan tempahan penuh – hubungi admin.');
  simpanBesar_(TEMPAH_KUNCI, json);
}
/** Senarai sumber + tempahan dalam julat tarikh (YYYY-MM-DD). */
function tempahData(dari, hingga) {
  var d = tempahBaca_();
  return { sumber: d.sumber, tempahan: d.tempahan.filter(function (t) { return t.tarikh >= dari && t.tarikh <= hingga; }) };
}
/** Tempah: {sumber, tarikh, slot:[...], nama, tujuan}. Gagal jika mana-mana slot sudah ditempah. */
function tempahBuat(b) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    if (!b || !b.sumber || !b.tarikh || !b.slot || !b.slot.length || !String(b.nama || '').trim()) throw new Error('Maklumat tempahan tidak lengkap.');
    var d = tempahBaca_();
    var bertindih = d.tempahan.filter(function (t) { return t.sumber === b.sumber && t.tarikh === b.tarikh && t.slot.some(function (s) { return b.slot.indexOf(s) >= 0; }); });
    if (bertindih.length) throw new Error('Slot sudah ditempah oleh ' + bertindih[0].nama + '. Muat semula & pilih slot lain.');
    var t = { id: Utilities.getUuid().slice(0, 8), sumber: b.sumber, tarikh: b.tarikh, slot: b.slot.slice(0, 20), nama: String(b.nama).slice(0, 80),
      tujuan: String(b.tujuan || '').slice(0, 160), dibuat: Date.now() };
    d.tempahan.push(t); tempahTulis_(d);
    return t;
  } finally { lock.releaseLock(); }
}
/** Batal tempahan (nama mesti sama dengan penempah). */
function tempahBatal(id, nama) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var d = tempahBaca_(), t = d.tempahan.filter(function (x) { return x.id === id; })[0];
    if (!t) throw new Error('Tempahan tiada.');
    if (String(t.nama).toUpperCase().trim() !== String(nama || '').toUpperCase().trim()) throw new Error('Hanya ' + t.nama + ' boleh membatalkan tempahan ini.');
    d.tempahan = d.tempahan.filter(function (x) { return x.id !== id; }); tempahTulis_(d);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/** Tambah bilik / peralatan baharu ke senarai. */
function tempahSumberTambah(nama, ik) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    nama = String(nama || '').trim().slice(0, 60); if (!nama) throw new Error('Nama kosong.');
    var d = tempahBaca_();
    if (d.sumber.some(function (s) { return s.nama.toUpperCase() === nama.toUpperCase(); })) throw new Error('Sudah ada dalam senarai.');
    d.sumber.push({ id: 's' + Date.now().toString(36), nama: nama, ik: String(ik || '📍').slice(0, 4) }); tempahTulis_(d);
    return d.sumber;
  } finally { lock.releaseLock(); }
}

/* =====================================================================
 * CADANGAN GURU – teks disimpan dalam Script Properties (CADANGAN_), fail contoh dalam folder Google Drive pemilik,
 * pemilik dimaklumkan melalui e-mel. Kali pertama: jalankan sediakanCadangan() dalam editor → Allow.
 * ===================================================================== */
var CADANGAN_KUNCI = 'CADANGAN_';
function sediakanCadangan() {            // jalankan sekali dari editor untuk memberi kebenaran Drive & e-mel
  var f = folderCadangan_(); MailApp.getRemainingDailyQuota();
  return 'Sedia. Folder: ' + f.getUrl();
}
function folderCadangan_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('CADANGAN_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('EZDTHO – Cadangan Guru'); p.setProperty('CADANGAN_FOLDER', f.getId()); return f;
}
function cadanganSenarai_() { return bacaBesar_(CADANGAN_KUNCI) || []; }
/** Senarai cadangan (terbaru dahulu). */
function cadanganSenarai() { return cadanganSenarai_().slice().reverse(); }
/** Hantar cadangan: {nama, aplikasi, jenis, teks, fail:[{nama, jenis, b64}]} */
function cadanganHantar(c) {
  if (!c || !String(c.teks || '').trim()) throw new Error('Tulis cadangan dahulu.');
  var fail = [];
  if (c.fail && c.fail.length) {
    var folder = folderCadangan_();
    c.fail.slice(0, 5).forEach(function (f) {
      var bait = Utilities.base64Decode(f.b64); if (bait.length > 10 * 1024 * 1024) throw new Error(f.nama + ' melebihi 10 MB.');
      var g = folder.createFile(Utilities.newBlob(bait, f.jenis || 'application/octet-stream', String(f.nama || 'fail').slice(0, 120)));
      fail.push({ nama: g.getName(), url: g.getUrl() });
    });
  }
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var d = cadanganSenarai_();
    var r = { id: Utilities.getUuid().slice(0, 8), masa: Date.now(), nama: String(c.nama || 'Tanpa nama').slice(0, 80), aplikasi: String(c.aplikasi || 'Umum').slice(0, 60),
      jenis: String(c.jenis || 'Idea').slice(0, 40), teks: String(c.teks).slice(0, 3000), fail: fail, setuju: 0, status: 'Baharu' };
    d.push(r); while (JSON.stringify(d).length > 150000) d.shift();
    simpanBesar_(CADANGAN_KUNCI, JSON.stringify(d));
  } finally { lock.releaseLock(); }
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '💡 Cadangan EZDTHO: ' + r.aplikasi + ' (' + r.jenis + ')',
      'Daripada: ' + r.nama + '\nAplikasi: ' + r.aplikasi + '\nJenis: ' + r.jenis + '\n\n' + r.teks + (fail.length ? '\n\nFail contoh:\n' + fail.map(function (x) { return '• ' + x.nama + ' – ' + x.url; }).join('\n') : '') +
      '\n\n— EZDTHO · ' + ScriptApp.getService().getUrl() + '?p=cadangan');
  } catch (e) { console.warn('E-mel cadangan gagal: ' + e); }
  return r;
}
/** 👍 Setuju (sekali setiap peranti – dikawal di telefon). */
function cadanganSetuju(id) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { var d = cadanganSenarai_(), r = d.filter(function (x) { return x.id === id; })[0]; if (!r) throw new Error('Cadangan tiada.'); r.setuju++; simpanBesar_(CADANGAN_KUNCI, JSON.stringify(d)); return r.setuju; }
  finally { lock.releaseLock(); }
}
/** Admin: tukar status (perlu ADMIN_PIN dalam Script Properties). */
function cadanganStatus(id, status, pin) {
  adminSah_(pin);
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { var d = cadanganSenarai_(), r = d.filter(function (x) { return x.id === id; })[0]; if (!r) throw new Error('Cadangan tiada.'); r.status = String(status).slice(0, 30); simpanBesar_(CADANGAN_KUNCI, JSON.stringify(d)); return r; }
  finally { lock.releaseLock(); }
}

/* =====================================================================
 * HARI JADI GURU – hanya nama + hari/bulan (MM-DD) disimpan; IC tidak pernah dihantar ke pelayan.
 * ===================================================================== */
function adminSah_(pin) {
  var sah = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  if (!sah) throw new Error('Tetapkan ADMIN_PIN dalam Project Settings → Script Properties dahulu.');
  if (String(pin) !== sah) throw new Error('PIN admin salah.');
}
/* ---------- 🔑 Kunci AI (Admin) – kunci penuh tidak pernah dihantar semula ke pelayar ---------- */
function aiKunciUji_(kunci) {
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/models?limit=1', { method: 'get', muteHttpExceptions: true,
    headers: { 'x-api-key': kunci, 'anthropic-version': '2026-10-21' } });
  var kod = r.getResponseCode();
  if (kod === 200) return { ok: true, pesan: 'Kunci sah & AI boleh dihubungi.' };
  if (kod === 401 || kod === 403) return { ok: false, pesan: 'Kunci ditolak oleh Anthropic (' + kod + ') – kunci salah, dibatalkan atau tiada akses.' };
  return { ok: false, pesan: 'AI tidak dapat dihubungi (' + kod + '). Cuba lagi sebentar.' };
}
function aiKunciStatus(pin) {
  adminSah_(pin);
  var k = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY') || '';
  return { ada: !!k, hujung: k ? k.slice(-4) : '', model: AI_MODEL, dikemas: PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY_TARIKH') || '' };
}
function aiKunciSimpan(pin, kunci) {
  adminSah_(pin);
  kunci = String(kunci || '').trim();
  if (!/^sk-ant-[A-Za-z0-9_\-]{20,}$/.test(kunci)) throw new Error('Format kunci tidak sah – kunci Anthropic bermula "sk-ant-".');
  var u = aiKunciUji_(kunci); if (!u.ok) throw new Error(u.pesan + ' Kunci TIDAK disimpan.');
  var p = PropertiesService.getScriptProperties();
  p.setProperty('ANTHROPIC_API_KEY', kunci);
  p.setProperty('ANTHROPIC_API_KEY_TARIKH', Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'd/M/yyyy h:mm a'));
  return aiKunciStatus(pin);
}
function aiKunciUjiSemasa(pin) {
  adminSah_(pin);
  var k = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!k) return { ok: false, pesan: 'Tiada kunci AI ditetapkan.' };
  return aiKunciUji_(k);
}
function aiKunciPadam(pin) {
  adminSah_(pin);
  PropertiesService.getScriptProperties().deleteProperty('ANTHROPIC_API_KEY');
  PropertiesService.getScriptProperties().deleteProperty('ANTHROPIC_API_KEY_TARIKH');
  return aiKunciStatus(pin);
}
function hariJadiSenarai_() {
  var s = null; try { s = JSON.parse(PropertiesService.getScriptProperties().getProperty('HARI_JADI') || 'null'); } catch (e) {}
  return s && s.length ? s : (typeof HARI_JADI_LALAI !== 'undefined' ? HARI_JADI_LALAI : []);   // lalai: HariJadiLalai.gs (APDM)
}
/** Admin: semak PIN & dapatkan senarai semasa. */
function hariJadiData(pin) { adminSah_(pin); return hariJadiSenarai_(); }
/** Admin: simpan senarai [{nama, hb:'MM-DD'}]. */
function hariJadiSimpan(senarai, pin) {
  adminSah_(pin);
  var bersih = (senarai || []).filter(function (x) { return x && x.nama && /^\d{2}-\d{2}$/.test(x.hb); })
    .map(function (x) { return { nama: String(x.nama).slice(0, 80), hb: x.hb }; }).slice(0, 300);
  PropertiesService.getScriptProperties().setProperty('HARI_JADI', JSON.stringify(bersih));
  return bersih.length;
}
/** Nama guru yang berhari jadi hari ini & esok (untuk laman utama). */
function hariJadiKini_() {
  var z = 'Asia/Kuala_Lumpur', kini = new Date(), esok = new Date(kini.getTime() + 864e5);
  var a = Utilities.formatDate(kini, z, 'MM-dd'), b = Utilities.formatDate(esok, z, 'MM-dd'), s = hariJadiSenarai_();
  return { ini: s.filter(function (x) { return x.hb === a; }).map(function (x) { return x.nama; }), esok: s.filter(function (x) { return x.hb === b; }).map(function (x) { return x.nama; }) };
}

/* =====================================================================
 * JADUAL SAYA – jadual guru yang diterbitkan (daripada Jadual Guru) + relief hari ini (daripada Relief)
 * ===================================================================== */
var TERBIT_KUNCI = 'JADUAL_TERBIT_';
function simpanBesar_(awalan, json) {
  var p = PropertiesService.getScriptProperties(), lama = +(p.getProperty(awalan + 'N') || 0), SAIZ = 8000, n = Math.ceil(json.length / SAIZ), o = {};
  for (var i = 0; i < n; i++) o[awalan + i] = json.substr(i * SAIZ, SAIZ);
  o[awalan + 'N'] = String(n); p.setProperties(o);
  for (var j = n; j < lama; j++) p.deleteProperty(awalan + j);
}
function bacaBesar_(awalan) {
  var p = PropertiesService.getScriptProperties(), n = +(p.getProperty(awalan + 'N') || 0), s = '';
  for (var i = 0; i < n; i++) s += p.getProperty(awalan + i) || '';
  return s ? JSON.parse(s) : null;
}
/** Dipanggil dari Jadual Guru: terbitkan jadual semua guru. */
function jadualTerbit(json) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    if (json.length > 300000) throw new Error('Jadual terlalu besar untuk diterbitkan.');
    var d = JSON.parse(json); d.masaTerbit = Date.now();
    simpanBesar_(TERBIT_KUNCI, JSON.stringify(d));
    return { pesan: 'Jadual ' + d.guru.length + ' guru diterbitkan. Guru boleh lihat di "Jadual Saya".' };
  } finally { lock.releaseLock(); }
}
/** Dipanggil dari Jadual Saya / Relief: jadual terbitan + relief (sejarah) bagi tarikh tertentu. */
/** Sekali sahaja: padam jadual lama (sebelum 2027) di pelayan – terbitan lama & jadual dalam simpanan relief. Sejarah & tetapan relief dikekalkan. */
function bersihJadualLama_() {
  var p = PropertiesService.getScriptProperties(); if (p.getProperty('BERSIH_JADUAL_2027')) return;
  var lama = function (j) { return j && j.guru && !(String(j.berkuatKuasa || '') >= '2027-01-04'); };
  try {
    var t = bacaBesar_(TERBIT_KUNCI);
    if (t && (lama(t) || (typeof JADUAL_RASMI !== 'undefined' && !(t.masaTerbit > JADUAL_RASMI.masaTerbit)))) {
      var n = +(p.getProperty(TERBIT_KUNCI + 'N') || 0); for (var i = 0; i < n; i++) p.deleteProperty(TERBIT_KUNCI + i); p.deleteProperty(TERBIT_KUNCI + 'N');
    }
    var r = reliefBacaSimpanan_();
    if (r && (lama(r.jadual) || lama(r.jadualPetang))) {
      if (lama(r.jadual)) delete r.jadual; if (lama(r.jadualPetang)) delete r.jadualPetang;
      reliefTulisSimpanan_(JSON.stringify(r));
    }
  } catch (e) {}
  p.setProperty('BERSIH_JADUAL_2027', new Date().toISOString());
}
function jadualSayaData(tarikh) {
  bersihJadualLama_();
  var j = bacaBesar_(TERBIT_KUNCI), r = null;
  // Jadual rasmi (JadualRasmi.gs, kini V1.2027) dipakai jika belum ada terbitan yang lebih baharu dari modul Jadual Guru
  if (typeof JADUAL_RASMI !== 'undefined' && (!j || !(j.masaTerbit > JADUAL_RASMI.masaTerbit))) j = JADUAL_RASMI;
  try { r = reliefBacaSimpanan_(); } catch (e) {}
  var relief = r && r.sejarah ? r.sejarah.filter(function (x) { return x.tarikh >= tarikh; }) : [];
  return { jadual: j, jadualPetang: typeof JADUAL_PETANG !== 'undefined' ? JADUAL_PETANG : null, relief: relief };
}
