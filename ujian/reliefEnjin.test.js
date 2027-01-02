/* Ujian Node untuk appsscript/ReliefEnjin.html – jalankan: node ujian/reliefEnjin.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const A = path.join(__dirname, '..', 'appsscript');
const kod = fs.readFileSync(path.join(A, 'ReliefEnjin.html'), 'utf8').replace(/<\/?script[^>]*>/g, '');
const mod = { exports: {} }; new Function('module', kod)(mod); const RP = mod.exports;
let lulus = 0, gagal = 0;
function ujian(nama, fn) { try { fn(); lulus++; console.log('  ✓ ' + nama); } catch (e) { gagal++; console.log('  ✗ ' + nama + '\n     ' + e.message); } }

// slot pagi: W1 7:30, 30 minit, rehat 30 minit selepas W4 (skema T3)
const mulaW = w => 450 + (w - 1) * 30 + (w > 4 ? 30 : 0);
const sl = (w, sj, k, hari = 'Isnin') => ({ hari, waktu: w, mula: mulaW(w), tamat: mulaW(w) + 30, subjek: sj, kelas: k ? [k] : [], label: '' });
const guru = (nama, slot) => ({ nama, slot });
const inp = o => Object.assign({ tarikh: '2027-09-06', hari: 'Isnin', tidakHadir: [], kecuali: [], kelasTiada: [] }, o);
// relief berturut ikut jam (rehat ≥15 minit memutuskan rantai)
const berturutMaks = (baris, nama) => { const s = baris.filter(r => r.gantian === nama); return s.reduce((m, r) => Math.max(m, RP.rantai(s.filter(x => x !== r), r)), 0); };

console.log('ReliefEnjin – ujian unit');
ujian('skor tidak NaN: pemberat pecahKembar ada nilai lalai & nilai rosak diabaikan', () => {
  // A tidak hadir W2–W3 kelas 3A (berkembar). Guru "Aaa" (nama awal abjad) sibuk W3 → pecah kembar; "Zzz" free kedua-dua.
  const D = { guru: [guru('A', [sl(2, 'BM', '3A'), sl(3, 'BM', '3A')]), guru('Aaa', [sl(3, 'SJ', '4B')]), guru('Zzz', [])] };
  for (const w of [undefined, { pecahKembar: 'rosak' }]) {
    const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }] }), { hadSehari: 3, w }, []);
    assert.deepStrictEqual(b.map(r => r.gantian), ['Zzz', 'Zzz'], 'sepatutnya Zzz (boleh ambil kedua-dua waktu berkembar), dapat ' + b.map(r => r.gantian));
  }
});
ujian('rantaian berkembar maksimum 2 waktu: W2–W4 kelas sama tidak jatuh kepada seorang', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A'), sl(3, 'BM', '3A'), sl(4, 'BM', '3A')]), guru('B', []), guru('C', []), guru('D', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }] }), { hadSehari: 3 }, []);
  assert.ok(b.every(r => r.gantian), 'semua diganti');
  ['B', 'C', 'D'].forEach(n => assert.ok(berturutMaks(b, n) <= 2, n + ' dapat ' + berturutMaks(b, n) + ' waktu berturut'));
  assert.strictEqual(b[0].gantian, b[1].gantian, 'W2–W3 berkembar guru sama');
});
ujian('tiada guru dapat 3 relief berturut jika ada calon lain dengan relief lebih sedikit (dua guru tidak hadir)', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '3A'), sl(2, 'BM', '3A')]), guru('E', [sl(3, 'SJ', '3C')]), guru('B', []), guru('C', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }, { nama: 'E', alasan: 'CRK', penuh: true }] }), { hadSehari: 3 }, []);
  ['B', 'C'].forEach(n => assert.ok(berturutMaks(b, n) <= 2, n + ' dapat 3 berturut'));
});
ujian('waktu ke-3 berturut dibenarkan jika tiada calon lain', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A'), sl(3, 'BM', '3A'), sl(4, 'BM', '3A')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }] }), { hadSehari: 3 }, []);
  assert.deepStrictEqual(b.map(r => r.gantian), ['B', 'B', 'B']);
});
ujian('had berturut (4) & had 7 waktu sehari dipatuhi', () => {
  // A tidak hadir W7; B ada W5, W6, W8, W9 (selepas rehat) → 5 berturut; C sudah 7 waktu
  const D = { guru: [guru('A', [sl(7, 'BM', '3A')]), guru('B', [5, 6, 8, 9].map(w => sl(w, 'SJ', '4B'))), guru('C', [1, 2, 3, 4, 5, 6, 8].map(w => sl(w, 'MA', '5A')))] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }] }), { hadSehari: 3, maksBerturut: 4, maksSehari: 7 }, []);
  assert.strictEqual(b[0].gantian, null, 'B akan 5 berturut, C sudah 7 waktu → tiada pengganti');
});
ujian('julat jam: tidak hadir 7:30–8:30 hanya W1–W2', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '3A'), sl(2, 'BM', '3A'), sl(6, 'BM', '3A')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'SPM', penuh: false, mula: 450, tamat: 510 }] }), {}, []);
  assert.deepStrictEqual(b.map(r => r.waktu), [1, 2]);
});
ujian('julat waktu (draf lama dari/hingga) masih disokong', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '3A'), sl(2, 'BM', '3A'), sl(6, 'BM', '3A')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'SPM', dari: 1, hingga: 2 }] }), {}, []);
  assert.deepStrictEqual(b.map(r => r.waktu), [1, 2]);
});
ujian('kelas tiada → slot Dibatalkan', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '5M'), sl(2, 'BM', '3A')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }], kelasTiada: ['5M'] }), {}, []);
  assert.strictEqual(b[0].gantian, null); assert.strictEqual(b[0].sebab, 'kelas program'); assert.strictEqual(b[1].gantian, 'B');
});
ujian('kunci manual: dikekalkan, dikira dalam had, dan yang tidak sah dilaporkan', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '3A'), sl(2, 'BM', '3B'), sl(6, 'BM', '3C')]), guru('B', []), guru('C', []), guru('X', [sl(6, 'SJ', '4A')])] };
  const kunci = [{ guru: 'A', waktu: 1, kelas: '3A', gantian: 'C', ubah: true }, { guru: 'A', waktu: 6, kelas: '3C', gantian: 'X', ubah: true }, { guru: 'A', waktu: 9, kelas: '3D', gantian: 'B', ubah: true }, { guru: 'A', waktu: 2, kelas: '3B', gantian: null, nota: 'latihan', ubah: false }];
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }], kunci }), { hadSehari: 1 }, []);
  assert.strictEqual(b[0].gantian, 'C'); assert.ok(b[0].kunci && b[0].ubah);
  assert.strictEqual(b[1].gantian, 'B', 'C sudah capai had 1 (kunci dikira) → B'); assert.strictEqual(b[1].nota, 'latihan');
  assert.strictEqual(b.tidakSah.length, 2, 'X ada kelas W6 + slot W9 tiada');
});
ujian('statusGuru: "waktu mengajar" tidak mengira Perhimpunan', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A')]), guru('B', [sl(1, 'PH', ''), sl(5, 'SJ', '4B')])] };
  const r = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }] }), {}, [])[0];
  assert.strictEqual(RP.calonFree(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }] }), [], r)[0].ajar, 1);
});

// ---- kelas terlibat program: gurunya free pada slot itu ----
ujian('guru yang kelasnya terlibat program boleh diberi relief kelas lain pada waktu itu', () => {
  // A tidak hadir W3 (3A). P mengajar 5M pada W3, tetapi 5M ikut program → P free. B sibuk.
  const D = { guru: [guru('A', [sl(3, 'BM', '3A')]), guru('P', [sl(3, 'SJ', '5M')]), guru('B', [sl(3, 'MT', '4B')])] };
  const I = inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }], kelasTiada: ['5M'] });
  const b = RP.jana(D, I, {}, []);
  assert.strictEqual(b[0].gantian, 'P');
  assert.deepStrictEqual(RP.semak(D, I, b), [], 'semak tidak anggap P ada kelas');
  assert.ok(RP.calonFree(D, I, [], b[0]).some(x => x.nama === 'P'), 'senarai tukar pengganti papar P sebagai free');
  // tanpa program: P sibuk → tiada pengganti
  assert.strictEqual(RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }] }), {}, [])[0].gantian, null);
});
ujian('kelas gabungan: guru hanya free jika SEMUA kelas slot itu terlibat program', () => {
  const D = { guru: [guru('A', [sl(3, 'BM', '3A')]), guru('P', [{ ...sl(3, 'PI', '4B'), kelas: ['4B', '4C'] }])] };
  assert.strictEqual(RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], kelasTiada: ['4B'] }), {}, [])[0].gantian, null);
  assert.strictEqual(RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], kelasTiada: ['4B', '4C'] }), {}, [])[0].gantian, 'P');
});
ujian('slot kelas program tidak dikira dalam had 7 waktu / berturut', () => {
  // P ajar 7 waktu, 2 daripadanya 5M (program) → baki 5 waktu, boleh terima relief W8
  const D = { guru: [guru('A', [sl(8, 'BM', '3A')]), guru('P', [1, 2, 3, 4, 5].map(w => sl(w, 'SJ', '4B')).concat([6, 7].map(w => sl(w, 'SJ', '5M'))))] };
  const I = inp({ tidakHadir: [{ nama: 'A', penuh: true }], kelasTiada: ['5M'], maksSehari: 7 });
  assert.strictEqual(RP.jana(D, I, { maksSehari: 7 }, [])[0].gantian, 'P');
  assert.strictEqual(RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }] }), { maksSehari: 7 }, [])[0].gantian, null);
});

ujian('program berjam: hanya slot dalam jam program dibatalkan; guru free pada jam itu sahaja', () => {
  // A tidak hadir penuh: 5M W1 (7:30), W3 (8:30), W6 (10:30). Program 5M 8:00–10:00 → W3 sahaja dibatalkan.
  const D = { guru: [guru('A', [sl(1, 'BM', '5M'), sl(3, 'BM', '5M'), sl(6, 'BM', '5M')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], program: [{ kelas: ['5M'], nama: 'Lawatan', penuh: false, mula: 480, tamat: 600 }] }), {}, []);
  assert.deepStrictEqual(b.map(r => r.waktu + ':' + (r.gantian || r.sebab)), ['1:B', '3:kelas program', '6:B']);
  // P ajar 5M W3 & W6; program 8:00–10:00 → P free W3 sahaja
  const D2 = { guru: [guru('A', [sl(3, 'BM', '3A'), sl(6, 'BM', '3B')]), guru('P', [sl(3, 'SJ', '5M'), sl(6, 'SJ', '5M')])] };
  const b2 = RP.jana(D2, inp({ tidakHadir: [{ nama: 'A', penuh: true }], program: [{ kelas: ['5M'], penuh: false, mula: 480, tamat: 600 }] }), {}, []);
  assert.deepStrictEqual(b2.map(r => r.waktu + ':' + r.gantian), ['3:P', '6:null']);
});
ujian('2–3 program dalam hari yang sama (kelas & jam berbeza)', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '5M'), sl(2, 'BM', '4A'), sl(6, 'BM', '5M'), sl(7, 'BM', '3C')]), guru('B', [])] };
  const program = [{ kelas: ['5M'], nama: 'Sentuhan Akhir', penuh: false, mula: 450, tamat: 510 }, { kelas: ['4A'], nama: 'Lawatan', penuh: true }, { kelas: ['3C'], nama: 'Sukan', penuh: false, mula: 660, tamat: 720 }];
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], program }), {}, []);
  assert.deepStrictEqual(b.map(r => r.waktu + ':' + (r.gantian || r.sebab)), ['1:kelas program', '2:kelas program', '6:B', '7:kelas program']);
});
ujian('kelasTiada lama (draf lama) masih dikira program sepanjang hari', () => {
  const D = { guru: [guru('A', [sl(1, 'BM', '5M'), sl(6, 'BM', '5M')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], kelasTiada: ['5m'] }), {}, []);
  assert.ok(b.every(r => r.sebab === 'kelas program'));
});

// ---- Bahagian A: guru dikecualikan tetap ----
ujian('dikecualikan tetap: tidak dipilih secara automatik walaupun paling sedikit relief', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A'), sl(5, 'BM', '3B')]), guru('T', []), guru('B', [sl(1, 'SJ', '4B')])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }], kecualiTetap: ['T'] }), { hadSehari: 3 }, []);
  assert.ok(b.every(r => r.gantian === 'B'), b.map(r => r.gantian).join());
});
ujian('semua guru lain sibuk: slot "tiada guru free" ditanda perlu tindakan – guru tetap TIDAK dipilih', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A')]), guru('T', []), guru('B', [sl(2, 'SJ', '4B')])] };
  const r = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', alasan: 'CS', penuh: true }], kecualiTetap: ['T'] }), {}, [])[0];
  assert.strictEqual(r.gantian, null); assert.strictEqual(r.sebab, 'tiada guru free'); assert.strictEqual(r.tindakan, true);
});
ujian('guru dikecualikan tetap yang tidak hadir: kelasnya tetap dijana relief', () => {
  const D = { guru: [guru('T', [sl(2, 'BM', '3A'), sl(3, 'BM', '3A')]), guru('B', [])] };
  const b = RP.jana(D, inp({ tidakHadir: [{ nama: 'T', alasan: 'CS', penuh: true }], kecualiTetap: ['T'] }), {}, []);
  assert.deepStrictEqual(b.map(r => r.waktu + ':' + r.gantian), ['2:B', '3:B']);
});
ujian('buang daripada senarai tetap → boleh terima relief semula', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A')]), guru('T', []), guru('B', [sl(2, 'SJ', '4B')])] };
  assert.strictEqual(RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], kecualiTetap: [] }), {}, [])[0].gantian, 'T');
});
ujian('statusGuru/calonFree baca kecualiTetap: kumpulan "dikecualikan tetap" (bukan block hari ini)', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A')]), guru('T', []), guru('H', []), guru('S', [sl(2, 'SJ', '4B')])] };
  const I = inp({ tidakHadir: [{ nama: 'A', penuh: true }], kecuali: ['H'], kecualiTetap: ['T', 'S'] });
  const r = RP.jana(D, I, {}, [])[0], st = {}; RP.calonLain(D, I, [r], r).forEach(x => st[x.nama] = x.sebab);
  assert.deepStrictEqual(RP.calonFree(D, I, [r], r), []);
  assert.strictEqual(st.T, 'dikecualikan tetap'); assert.strictEqual(st.H, 'di-block hari ini'); assert.ok(/ada kelas/.test(st.S), 'guru tetap yang sibuk papar sebab sebenar');
});
ujian('pilihan manual guru tetap yang disahkan (sahTetap) kekal sah; tanpa pengesahan → tidak sah', () => {
  const D = { guru: [guru('A', [sl(2, 'BM', '3A')]), guru('T', []), guru('B', [])] };
  const k = s => [{ guru: 'A', waktu: 2, kelas: '3A', gantian: 'T', ubah: true, sahTetap: s }];
  const b1 = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], kecualiTetap: ['T'], kunci: k(true) }), {}, []);
  assert.strictEqual(b1[0].gantian, 'T'); assert.strictEqual(b1.tidakSah.length, 0);
  const b2 = RP.jana(D, inp({ tidakHadir: [{ nama: 'A', penuh: true }], kecualiTetap: ['T'], kunci: k(false) }), {}, []);
  assert.strictEqual(b2[0].gantian, 'B'); assert.strictEqual(b2.tidakSah.length, 1);
});

// ---- data sebenar 2027: pagi & petang ----
eval(fs.readFileSync(path.join(A, 'JadualRasmi.gs'), 'utf8') + fs.readFileSync(path.join(A, 'JadualPetang.gs'), 'utf8') + ';global.P=JADUAL_RASMI;global.T=JADUAL_PETANG');
const HARI = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
function ke(j) { const L = {}; (j.lajur || []).forEach(l => L[l.w] = l); return { guru: j.guru.map(g => { const slot = []; g.blok.forEach(b => { for (let q = b[1]; q < b[1] + b[2]; q++) { const m = L[q] ? L[q].mula : b[6] + (q - b[1]) * 30; slot.push({ hari: HARI[b[0]], waktu: q, subjek: b[3], kelas: b[5] === 'Semua kelas' ? [] : String(b[5]).split('/'), label: '', mula: m, tamat: L[q] ? L[q].tamat : m + 30 }); } }); return { nama: g.nama, slot }; }) }; }
for (const [nm, j] of [['pagi', P], ['petang', T]]) ujian('data sebenar ' + nm + ': 6 guru tidak hadir × 5 hari – tiada langgar had & tiada 3 berturut yang boleh dielak', () => {
  const D = ke(j), tet = { hadSehari: 3, maksBerturut: 4, maksSehari: 7 };
  for (let d = 0; d < 5; d++) {
    const I = inp({ tarikh: '2027-09-' + String(6 + d).padStart(2, '0'), hari: HARI[d], tidakHadir: D.guru.slice(d * 6, d * 6 + 6).map(g => ({ nama: g.nama, alasan: 'CS', penuh: true })), maksBerturut: 4, maksSehari: 7 });
    const b = RP.jana(D, I, tet, []);
    assert.deepStrictEqual(RP.semak(D, I, b), [], 'semak ' + HARI[d]);
    new Set(b.filter(r => r.gantian).map(r => r.gantian)).forEach(n => {
      if (berturutMaks(b, n) < 3) return;
      const mine = b.filter(r => r.gantian === n).length;
      // setiap slot ke-3 mesti tiada calon layak lain dengan relief lebih sedikit
      const alt = b.filter(r => r.gantian === n).some(r => RP.calonFree(D, I, b, r).some(c => c.nama !== n && c.n < mine - 1));
      assert.ok(!alt, n + ' dapat 3 berturut walaupun ada calon lain (' + HARI[d] + ')');
    });
  }
});
console.log('\n' + lulus + ' lulus, ' + gagal + ' gagal'); process.exit(gagal ? 1 : 0);
