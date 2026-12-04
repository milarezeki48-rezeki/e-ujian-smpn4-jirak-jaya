/**
 * ============================================================================
 * E-UJIAN SMPN 4 JIRAK JAYA (CBT) - Google Apps Script (MVP)
 * ============================================================================
 * Backend Google Apps Script untuk ujian berbasis komputer (STS & SAS).
 *
 * URUTAN INSTALASI AWAL (Jalankan dari Editor Apps Script):
 * 1. setupDatabase()              -> Membuat semua sheet dan header standar.
 * 2. createInitialAdmin()         -> Membuat akun administrator / administrator.
 * 3. resetSemuaDataKecualiAdmin() -> (Opsional) Mengosongkan semua data ujian,
 *                                    soal, hasil, master, & akun kecuali administrator.
 * ============================================================================
 */

const APP_CONFIG = {
  appName: 'E-UJIAN SMPN 4 JIRAK JAYA',
  schoolName: 'SMPN 4 JIRAK JAYA',
  subtitle: 'CBT Application',
  logoUrl: 'https://cdn.phototourl.com/anon/2026-11-28-7ee7c09d-eeb4-400c-84cf-981b1a81252f.jpg',
  sessionTtlSeconds: 21600, // 6 jam
  submitGraceSeconds: 120   // Toleransi keterlambatan jaringan saat submit (detik)
};

const SHEETS = {
  USERS: {
    name: 'USERS',
    headers: [
      'userId', 'username', 'nama', 'role', 'passwordHash', 'salt',
      'wajibGantiPassword', 'aktif', 'nisn', 'kelas', 'createdAt', 'updatedAt'
    ]
  },
  SISWA: {
    name: 'SISWA',
    headers: ['nisn', 'nama', 'kelas', 'jenisKelamin', 'aktif']
  },
  KELAS: {
    name: 'KELAS',
    headers: ['kelasId', 'namaKelas', 'tingkat', 'waliKelas', 'aktif']
  },
  MAPEL: {
    name: 'MAPEL',
    headers: ['mapelId', 'namaMapel', 'kodeMapel', 'aktif']
  },
  UJIAN: {
    name: 'UJIAN',
    headers: [
      'ujianId', 'judul', 'jenis', 'mapel', 'kelas', 'durasiMenit',
      'tanggalMulai', 'tanggalSelesai', 'status', 'token',
      'modeToken', 'intervalTokenMenit', 'tokenUpdatedAt',
      'acakSoal', 'acakOpsi', 'guruPengampu', 'keterangan',
      'penaltiPelanggaranMenit', 'penaltiPelanggaranDetik', 'jenisPenaltiPelanggaran'
    ]
  },
  SOAL: {
    name: 'SOAL',
    headers: [
      'soalId', 'ujianId', 'tipe', 'pertanyaan',
      'opsiA', 'opsiB', 'opsiC', 'opsiD', 'opsiE',
      'kunci', 'bobot', 'gambarUrl', 'urutan'
    ]
  },
  SESI_UJIAN: {
    name: 'SESI_UJIAN',
    headers: [
      'sesiId', 'ujianId', 'username', 'nisn', 'namaSiswa', 'kelas',
      'waktuMulai', 'waktuSelesai', 'status',
      'urutanSoalJson', 'petaOpsiJson', 'jawabanJson', 'skorEssayJson',
      'skorPG', 'skorEssay', 'totalSkor', 'nilaiAkhir',
      'jumlahBenar', 'jumlahSalah', 'jumlahKosong', 'pelanggaran', 'penaltiSampaiAt', 'updatedAt'
    ]
  },
  SESSIONS: {
    name: 'SESSIONS',
    headers: ['token', 'username', 'role', 'nama', 'nisn', 'kelas', 'expiresAt']
  },
  ABSENSI: {
    name: 'ABSENSI',
    headers: [
      'absensiId', 'tanggal', 'ujianId', 'judulUjian', 'mapel',
      'nisn', 'namaSiswa', 'kelas', 'waktuHadir', 'signatureDataUrl', 'keterangan'
    ]
  },
  PESAN: {
    name: 'PESAN',
    headers: [
      'pesanId', 'ujianId', 'judulUjian', 'mapel', 'targetKelas',
      'targetNisn', 'targetNama', 'arah', 'parentPesanId',
      'judulPesan', 'isiPesan', 'pengirimUsername', 'pengirimNama', 'pengirimRole',
      'waktuKirim', 'dibacaOlehJson', 'lampiranNama', 'lampiranTipe', 'lampiranDataUrl'
    ]
  },
  LAMPIRAN: {
    name: 'LAMPIRAN',
    headers: ['pesanId', 'chunkIndex', 'chunkData']
  }
};

// ============================================================================
// WEB APP ENTRY POINT
// ============================================================================

function doGet() {
  return resolveHtmlOutput_()
    .setTitle(APP_CONFIG.appName)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

function resolveHtmlOutput_() {
  const candidates = ['Index', 'index', 'Index.html', 'index.html'];
  for (let i = 0; i < candidates.length; i++) {
    try {
      return HtmlService.createHtmlOutputFromFile(candidates[i]);
    } catch (err) {
      // Coba kandidat nama file HTML berikutnya jika berbeda huruf besar/kecil atau ekstensi
    }
  }
  return HtmlService.createHtmlOutput(
    '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Setup HTML Belum Lengkap</title></head>' +
    '<body style="font-family:sans-serif;max-width:640px;margin:40px auto;padding:24px;line-height:1.6;color:#0f172a;">' +
    '<h2 style="color:#b91c1c;margin-bottom:12px;">File HTML "Index" Belum Ditemukan</h2>' +
    '<p>Proyek Apps Script ini belum memiliki file HTML bernama <code>Index</code>.</p>' +
    '<ol style="padding-left:20px;">' +
      '<li>Buka editor Apps Script (<strong>Ekstensi &gt; Apps Script</strong>).</li>' +
      '<li>Di panel kiri <strong>File</strong>, klik ikon <strong>+</strong> lalu pilih <strong>HTML</strong>.</li>' +
      '<li>Ketik nama <code>Index</code> (tanpa <code>.html</code>, huruf <strong>I</strong> kapital), lalu tekan Enter.</li>' +
      '<li>Hapus template bawaan, lalu tempel seluruh isi file <code>Index.html</code>.</li>' +
      '<li>Klik <strong>Simpan</strong> (Ctrl+S), lalu buat deployment baru atau muat ulang Web App.</li>' +
    '</ol>' +
    '</body></html>'
  );
}

function getPublicConfig() {
  return {
    ok: true,
    config: {
      appName: APP_CONFIG.appName,
      schoolName: APP_CONFIG.schoolName,
      subtitle: APP_CONFIG.subtitle,
      logoUrl: APP_CONFIG.logoUrl
    }
  };
}

function getPublicAttendanceInfo(nisn) {
  try {
    const cleanNisn = String(nisn || '').trim();
    let student = null;

    if (cleanNisn) {
      const siswaRows = readSheetObjects_(SHEETS.SISWA.name, SHEETS.SISWA.headers);
      const matchedSiswa = siswaRows.find(function(s) {
        return isSameUsername_(s.nisn, cleanNisn) && isRecordActive_(s.aktif);
      });
      if (matchedSiswa) {
        student = {
          nisn: String(matchedSiswa.nisn || cleanNisn).trim(),
          nama: String(matchedSiswa.nama || '').trim(),
          kelas: String(matchedSiswa.kelas || '').trim()
        };
      } else {
        const userRows = readSheetObjects_(SHEETS.USERS.name, SHEETS.USERS.headers);
        const matchedUser = userRows.find(function(u) {
          return normalizeRole_(u.role) === 'siswa' &&
            isRecordActive_(u.aktif) &&
            (isSameUsername_(u.nisn, cleanNisn) || isSameUsername_(u.username, cleanNisn));
        });
        if (matchedUser) {
          student = {
            nisn: String(matchedUser.nisn || matchedUser.username || cleanNisn).trim(),
            nama: String(matchedUser.nama || '').trim(),
            kelas: String(matchedUser.kelas || '').trim()
          };
        }
      }
    }

    const now = new Date();
    const examsRaw = readSheetObjects_(SHEETS.UJIAN.name, SHEETS.UJIAN.headers);
    const exams = [];
    examsRaw.forEach(function(ex) {
      const status = String(ex.status || '').trim().toUpperCase();
      if (status !== 'AKTIF') return;
      const startAt = parseSheetDate_(ex.tanggalMulai);
      const endAt = parseSheetDate_(ex.tanggalSelesai);
      if (startAt && now < startAt) return;
      if (endAt && now > endAt) return;
      const examKelas = String(ex.kelas || '').trim();
      if (student && student.kelas && !isClassEligible_(examKelas, student.kelas)) return;
      exams.push({
        ujianId: String(ex.ujianId || '').trim(),
        judul: String(ex.judul || ex.ujianId || '').trim(),
        jenis: String(ex.jenis || '').trim(),
        mapel: String(ex.mapel || '').trim(),
        kelas: examKelas,
        tanggalMulai: startAt ? startAt.toISOString() : '',
        tanggalSelesai: endAt ? endAt.toISOString() : ''
      });
    });

    return {
      ok: true,
      student: student,
      exams: exams
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function submitExamAttendance(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!payload) return { ok: false, error: 'Data absensi tidak valid.' };
    const cleanNisn = String(payload.nisn || '').trim();
    const ujianId = String(payload.ujianId || '').trim();
    const sigUrl = String(payload.signatureDataUrl || '').trim();
    const ket = String(payload.keterangan || '').trim();

    if (!cleanNisn) return { ok: false, error: 'NISN peserta wajib diisi.' };
    if (!ujianId) return { ok: false, error: 'Silakan pilih mata ujian terlebih dahulu.' };
    if (!sigUrl || sigUrl.indexOf('data:image/') !== 0) {
      return { ok: false, error: 'Tanda tangan peserta belum dibuat.' };
    }
    if (sigUrl.length > 48000) {
      return { ok: false, error: 'Ukuran tanda tangan terlalu besar. Silakan ulangi dengan goresan lebih ringkas.' };
    }

    const info = getPublicAttendanceInfo(cleanNisn);
    if (!info.ok || !info.student) {
      return { ok: false, error: 'NISN "' + cleanNisn + '" tidak ditemukan atau nonaktif pada data siswa.' };
    }

    const exam = findExamById_(ujianId);
    if (!exam) return { ok: false, error: 'Data ujian tidak ditemukan.' };
    if (String(exam.status || '').trim().toUpperCase() !== 'AKTIF') {
      return { ok: false, error: 'Ujian ini sedang tidak aktif untuk absensi.' };
    }
    if (info.student.kelas && !isClassEligible_(exam.kelas, info.student.kelas)) {
      return { ok: false, error: 'Ujian "' + exam.judul + '" bukan untuk kelas ' + info.student.kelas + '.' };
    }

    const now = new Date();
    const startAt = parseSheetDate_(exam.tanggalMulai);
    const endAt = parseSheetDate_(exam.tanggalSelesai);
    if (startAt && now < startAt) {
      return { ok: false, error: 'Absensi hanya dapat diisi saat ujian berlangsung. Jadwal mulai: ' + formatLocalDateTime_(startAt) };
    }
    if (endAt && now > endAt) {
      return { ok: false, error: 'Absensi ditutup karena waktu ujian telah berakhir pada ' + formatLocalDateTime_(endAt) };
    }

    const sheet = ensureAttendanceSheet_();

    const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
    const tanggalStr = Utilities.formatDate(now, tz, 'yyyy-MM-dd');

    const existingRows = readSheetObjects_(SHEETS.ABSENSI.name, SHEETS.ABSENSI.headers);
    const existing = existingRows.find(function(r) {
      const rTgl = r.tanggal instanceof Date
        ? Utilities.formatDate(r.tanggal, tz, 'yyyy-MM-dd')
        : String(r.tanggal || '').trim();
      return String(r.ujianId || '').trim() === ujianId &&
        isSameUsername_(r.nisn, info.student.nisn) &&
        rTgl === tanggalStr;
    });

    const rowObj = {
      absensiId: existing ? String(existing.absensiId) : ('ABS-' + Utilities.getUuid().slice(0, 8).toUpperCase()),
      tanggal: tanggalStr,
      ujianId: ujianId,
      judulUjian: String(exam.judul || ujianId),
      mapel: String(exam.mapel || ''),
      nisn: info.student.nisn,
      namaSiswa: info.student.nama,
      kelas: info.student.kelas,
      waktuHadir: now,
      signatureDataUrl: sigUrl,
      keterangan: ket || 'Hadir'
    };

    if (existing) {
      updateRowByHeaders_(SHEETS.ABSENSI.name, SHEETS.ABSENSI.headers, existing._rowIndex, rowObj);
    } else {
      appendRowByHeaders_(SHEETS.ABSENSI.name, SHEETS.ABSENSI.headers, rowObj);
    }
    SpreadsheetApp.flush();

    return {
      ok: true,
      absensiId: rowObj.absensiId,
      nisn: rowObj.nisn,
      namaSiswa: rowObj.namaSiswa,
      kelas: rowObj.kelas,
      judulUjian: rowObj.judulUjian,
      mapel: rowObj.mapel,
      waktuHadir: now.toISOString(),
      updated: Boolean(existing),
      message: existing
        ? 'Absensi & tanda tangan Anda diperbarui.'
        : 'Absensi & tanda tangan peserta berhasil dicatat.'
    };
  } catch (err) {
    return { ok: false, error: 'Gagal menyimpan absensi: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function ensureSheetDef_(sheetDef) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(sheetDef.name);
  if (!sheet) {
    sheet = ss.insertSheet(sheetDef.name);
    syncSheetHeaders_(sheet, sheetDef.headers);
    const lastCol = Math.max(sheet.getLastColumn(), sheetDef.headers.length);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, lastCol)
      .setBackground('#1e3a8a')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setHorizontalAlignment('center');
  } else {
    syncSheetHeaders_(sheet, sheetDef.headers);
  }
  return sheet;
}

function ensureAttendanceSheet_() {
  return ensureSheetDef_(SHEETS.ABSENSI);
}

function getExamAttendanceList(token, ujianId, kelasFilter) {
  try {
    requireSession_(token, ['admin', 'guru', 'kepala']);
    ensureAttendanceSheet_();
    const targetUjian = String(ujianId || '').trim();
    const targetKelas = String(kelasFilter || 'SEMUA').trim();
    const exam = (targetUjian && targetUjian !== 'SEMUA') ? findExamById_(targetUjian) : null;

    const rows = readSheetObjects_(SHEETS.ABSENSI.name, SHEETS.ABSENSI.headers)
      .filter(function(r) {
        if (targetUjian && targetUjian !== 'SEMUA' && String(r.ujianId || '').trim() !== targetUjian) return false;
        if (targetKelas && targetKelas !== 'SEMUA' && String(r.kelas || '').trim().toLowerCase() !== targetKelas.toLowerCase()) return false;
        return true;
      })
      .map(function(r) {
        const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
        const tglStr = r.tanggal instanceof Date
          ? Utilities.formatDate(r.tanggal, tz, 'yyyy-MM-dd')
          : String(r.tanggal || '');
        return {
          absensiId: String(r.absensiId || ''),
          tanggal: tglStr,
          ujianId: String(r.ujianId || ''),
          judulUjian: String(r.judulUjian || ''),
          mapel: String(r.mapel || ''),
          nisn: String(r.nisn || ''),
          namaSiswa: String(r.namaSiswa || ''),
          kelas: String(r.kelas || ''),
          waktuHadir: formatDateIso_(r.waktuHadir),
          signatureDataUrl: String(r.signatureDataUrl || ''),
          keterangan: String(r.keterangan || '')
        };
      })
      .sort(function(a, b) {
        return String(b.waktuHadir || '').localeCompare(String(a.waktuHadir || ''));
      });

    return {
      ok: true,
      exam: exam ? serializeExamForStaff_(exam) : null,
      records: rows
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// ============================================================================
// SETUP & EDITOR HELPERS
// ============================================================================

/**
 * Membuat seluruh sheet database beserta header dan format dasar.
 * Aman dijalankan ulang (tidak menghapus data yang sudah ada).
 */
function setupDatabase() {
  const ss = getSpreadsheet_();
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());

  Object.keys(SHEETS).forEach(function(key) {
    const def = SHEETS[key];
    let sheet = ss.getSheetByName(def.name);
    if (!sheet) {
      sheet = ss.insertSheet(def.name);
    }

    syncSheetHeaders_(sheet, def.headers);

    const lastCol = Math.max(sheet.getLastColumn(), def.headers.length);
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, lastCol);
    headerRange
      .setBackground('#1e3a8a')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setHorizontalAlignment('center');

    const colMap = getSheetHeaderMap_(sheet, def.headers);
    const maxDataRows = Math.max(sheet.getMaxRows() - 1, 500);

    // Format kolom penting & pasang validasi dropdown agar input manual di Spreadsheet rapi
    if (def.name === 'SISWA') {
      if (colMap.nisn) sheet.getRange(2, colMap.nisn, maxDataRows, 1).setNumberFormat('@');
      if (colMap.kelas) sheet.getRange(2, colMap.kelas, maxDataRows, 1).setNumberFormat('@');
      applyListValidation_(sheet, colMap.aktif, maxDataRows, ['YA', 'TIDAK']);
    } else if (def.name === 'KELAS') {
      if (colMap.namaKelas) sheet.getRange(2, colMap.namaKelas, maxDataRows, 1).setNumberFormat('@');
      applyListValidation_(sheet, colMap.aktif, maxDataRows, ['YA', 'TIDAK']);
    } else if (def.name === 'MAPEL') {
      applyListValidation_(sheet, colMap.aktif, maxDataRows, ['YA', 'TIDAK']);
    } else if (def.name === 'USERS') {
      if (colMap.username) sheet.getRange(2, colMap.username, maxDataRows, 1).setNumberFormat('@');
      if (colMap.nisn) sheet.getRange(2, colMap.nisn, maxDataRows, 1).setNumberFormat('@');
      if (colMap.kelas) sheet.getRange(2, colMap.kelas, maxDataRows, 1).setNumberFormat('@');
      applyListValidation_(sheet, colMap.role, maxDataRows, ['admin', 'guru', 'kepala', 'siswa']);
      applyListValidation_(sheet, colMap.wajibGantiPassword, maxDataRows, ['YA', 'TIDAK']);
      applyListValidation_(sheet, colMap.aktif, maxDataRows, ['YA', 'TIDAK']);
    } else if (def.name === 'UJIAN') {
      if (colMap.token) sheet.getRange(2, colMap.token, maxDataRows, 1).setNumberFormat('@');
      if (colMap.kelas) sheet.getRange(2, colMap.kelas, maxDataRows, 1).setNumberFormat('@');
      if (colMap.tanggalMulai) sheet.getRange(2, colMap.tanggalMulai, maxDataRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
      if (colMap.tanggalSelesai) sheet.getRange(2, colMap.tanggalSelesai, maxDataRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
      if (colMap.tokenUpdatedAt) sheet.getRange(2, colMap.tokenUpdatedAt, maxDataRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
      applyListValidation_(sheet, colMap.jenis, maxDataRows, ['STS', 'SAS']);
      applyListValidation_(sheet, colMap.status, maxDataRows, ['DRAFT', 'AKTIF', 'NONAKTIF']);
      applyListValidation_(sheet, colMap.modeToken, maxDataRows, ['MANUAL', 'OTOMATIS']);
      applyListValidation_(sheet, colMap.acakSoal, maxDataRows, ['YA', 'TIDAK']);
      applyListValidation_(sheet, colMap.acakOpsi, maxDataRows, ['YA', 'TIDAK']);
    } else if (def.name === 'SOAL') {
      applyListValidation_(sheet, colMap.tipe, maxDataRows, ['PG', 'ESSAY']);
      applyListValidation_(sheet, colMap.kunci, maxDataRows, ['A', 'B', 'C', 'D', 'E']);
    } else if (def.name === 'SESI_UJIAN') {
      if (colMap.sesiId) sheet.getRange(2, colMap.sesiId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.ujianId) sheet.getRange(2, colMap.ujianId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.username) sheet.getRange(2, colMap.username, maxDataRows, 1).setNumberFormat('@');
      if (colMap.nisn) sheet.getRange(2, colMap.nisn, maxDataRows, 1).setNumberFormat('@');
      if (colMap.kelas) sheet.getRange(2, colMap.kelas, maxDataRows, 1).setNumberFormat('@');
    } else if (def.name === 'SESSIONS') {
      if (colMap.token) sheet.getRange(2, colMap.token, maxDataRows, 1).setNumberFormat('@');
      if (colMap.username) sheet.getRange(2, colMap.username, maxDataRows, 1).setNumberFormat('@');
      if (colMap.nisn) sheet.getRange(2, colMap.nisn, maxDataRows, 1).setNumberFormat('@');
      if (colMap.kelas) sheet.getRange(2, colMap.kelas, maxDataRows, 1).setNumberFormat('@');
      sheet.hideSheet();
    } else if (def.name === 'ABSENSI') {
      if (colMap.absensiId) sheet.getRange(2, colMap.absensiId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.tanggal) sheet.getRange(2, colMap.tanggal, maxDataRows, 1).setNumberFormat('@');
      if (colMap.ujianId) sheet.getRange(2, colMap.ujianId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.nisn) sheet.getRange(2, colMap.nisn, maxDataRows, 1).setNumberFormat('@');
      if (colMap.kelas) sheet.getRange(2, colMap.kelas, maxDataRows, 1).setNumberFormat('@');
      if (colMap.waktuHadir) sheet.getRange(2, colMap.waktuHadir, maxDataRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    } else if (def.name === 'PESAN') {
      if (colMap.pesanId) sheet.getRange(2, colMap.pesanId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.ujianId) sheet.getRange(2, colMap.ujianId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.targetKelas) sheet.getRange(2, colMap.targetKelas, maxDataRows, 1).setNumberFormat('@');
      if (colMap.targetNisn) sheet.getRange(2, colMap.targetNisn, maxDataRows, 1).setNumberFormat('@');
      if (colMap.parentPesanId) sheet.getRange(2, colMap.parentPesanId, maxDataRows, 1).setNumberFormat('@');
      if (colMap.pengirimUsername) sheet.getRange(2, colMap.pengirimUsername, maxDataRows, 1).setNumberFormat('@');
      if (colMap.waktuKirim) sheet.getRange(2, colMap.waktuKirim, maxDataRows, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    } else if (def.name === 'LAMPIRAN') {
      if (colMap.pesanId) sheet.getRange(2, colMap.pesanId, maxDataRows, 1).setNumberFormat('@');
      sheet.hideSheet();
    }
  });

  // Hapus Sheet1 default jika masih kosong dan ada sheet lain
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }

  Logger.log('setupDatabase() selesai. Spreadsheet ID tersimpan: ' + ss.getId());
  return 'setupDatabase() selesai.';
}

/**
 * Sinkronisasi data yang diinput/diedit manual di Google Spreadsheet ke aplikasi:
 * - Mengisi otomatis ID yang masih kosong (kelasId, mapelId, soalId, urutan, userId)
 * - Menyinkronkan data SISWA ke akun USERS (buat akun baru & perbarui nama/kelas/aktif)
 * Dapat dijalankan langsung dari editor Apps Script maupun dari dashboard Admin.
 */
function syncSpreadsheetData() {
  setupDatabase();
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const now = new Date();
    let fixedKelas = 0;
    let fixedMapel = 0;
    let fixedSoal = 0;
    let fixedUsers = 0;

    // 1. Lengkapi kelasId kosong pada sheet KELAS
    const kelasSheet = getSheet_(SHEETS.KELAS.name);
    const kelasCol = getSheetHeaderMap_(kelasSheet, SHEETS.KELAS.headers);
    const kelasRows = readSheetObjects_(SHEETS.KELAS.name, SHEETS.KELAS.headers);
    kelasRows.forEach(function(k, idx) {
      if (!String(k.kelasId || '').trim() && String(k.namaKelas || '').trim() && kelasCol.kelasId) {
        kelasSheet.getRange(k._rowIndex, kelasCol.kelasId).setValue('KLS-' + String(idx + 1).padStart(3, '0'));
        fixedKelas++;
      }
    });

    // 2. Lengkapi mapelId kosong pada sheet MAPEL
    const mapelSheet = getSheet_(SHEETS.MAPEL.name);
    const mapelCol = getSheetHeaderMap_(mapelSheet, SHEETS.MAPEL.headers);
    const mapelRows = readSheetObjects_(SHEETS.MAPEL.name, SHEETS.MAPEL.headers);
    mapelRows.forEach(function(m, idx) {
      if (!String(m.mapelId || '').trim() && String(m.namaMapel || '').trim() && mapelCol.mapelId) {
        mapelSheet.getRange(m._rowIndex, mapelCol.mapelId).setValue('MAP-' + String(idx + 1).padStart(3, '0'));
        fixedMapel++;
      }
    });

    // 3. Lengkapi soalId / urutan / tipe / bobot / kunci pada sheet SOAL
    const soalSheet = getSheet_(SHEETS.SOAL.name);
    const soalCol = getSheetHeaderMap_(soalSheet, SHEETS.SOAL.headers);
    const soalRows = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers);
    const perExamCounter = {};
    soalRows.forEach(function(q) {
      const uid = String(q.ujianId || '').trim();
      if (!uid) return;
      perExamCounter[uid] = (perExamCounter[uid] || 0) + 1;
      const seq = perExamCounter[uid];

      if (!String(q.soalId || '').trim() && soalCol.soalId) {
        soalSheet.getRange(q._rowIndex, soalCol.soalId).setValue('S-' + (seq < 10 ? '0' + seq : String(seq)));
        fixedSoal++;
      }
      if ((!q.urutan || Number(q.urutan) <= 0) && soalCol.urutan) {
        soalSheet.getRange(q._rowIndex, soalCol.urutan).setValue(seq);
      }
      if (!String(q.tipe || '').trim() && soalCol.tipe) {
        soalSheet.getRange(q._rowIndex, soalCol.tipe).setValue('PG');
      }
      if ((!q.bobot || Number(q.bobot) <= 0) && soalCol.bobot) {
        soalSheet.getRange(q._rowIndex, soalCol.bobot).setValue(1);
      }
      if (String(q.kunci || '').trim() && soalCol.kunci) {
        const cleanKey = normalizeAnswerKey_(q.kunci);
        if (cleanKey !== String(q.kunci)) {
          soalSheet.getRange(q._rowIndex, soalCol.kunci).setValue(cleanKey);
        }
      }
    });

    // 4. Lengkapi userId / salt / passwordHash jika ada baris USERS tanpa userId
    const userSheet = getSheet_(SHEETS.USERS.name);
    const userCol = getSheetHeaderMap_(userSheet, SHEETS.USERS.headers);
    const userRows = readSheetObjects_(SHEETS.USERS.name, SHEETS.USERS.headers);
    userRows.forEach(function(u) {
      if (!String(u.userId || '').trim() && String(u.username || '').trim() && userCol.userId) {
        userSheet.getRange(u._rowIndex, userCol.userId).setValue('USR-' + Utilities.getUuid().slice(0, 8).toUpperCase());
        fixedUsers++;
      }
    });

    // 5. Sinkronkan SISWA -> USERS (buat akun baru & perbarui nama/kelas/aktif siswa yang sudah ada)
    const syncRes = syncStudentsToUsersInternal_(now);

    const summary =
      'Sinkronisasi selesai: ' +
      syncRes.createdCount + ' akun siswa dibuat, ' +
      syncRes.updatedCount + ' akun siswa diperbarui, ' +
      fixedSoal + ' ID soal dilengkapi, ' +
      (fixedKelas + fixedMapel + fixedUsers) + ' ID master dilengkapi.';
    Logger.log(summary);
    return {
      ok: true,
      createdCount: syncRes.createdCount,
      updatedCount: syncRes.updatedCount,
      skippedCount: syncRes.skippedCount,
      fixedSoal: fixedSoal,
      message: summary
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Membuat akun admin awal (username: administrator, password: administrator).
 * Jalankan satu kali setelah setupDatabase(). Segera ubah password setelah login.
 */
function createInitialAdmin() {
  setupDatabase();
  const existing = findUserByUsername_('administrator');
  if (existing) {
    Logger.log('Akun administrator sudah ada. Tidak ada perubahan dilakukan.');
    return 'Akun administrator sudah ada.';
  }

  const salt = generateSalt_();
  const passwordHash = hashPassword_('administrator', salt);
  const now = new Date();
  const rowObj = {
    userId: 'USR-ADMIN-001',
    username: 'administrator',
    nama: 'Administrator CBT',
    role: 'admin',
    passwordHash: passwordHash,
    salt: salt,
    wajibGantiPassword: 'TIDAK',
    aktif: 'YA',
    nisn: '',
    kelas: '',
    createdAt: now,
    updatedAt: now
  };

  appendRowByHeaders_(SHEETS.USERS.name, SHEETS.USERS.headers, rowObj);
  Logger.log('Admin awal berhasil dibuat -> username: administrator | password: administrator');
  return 'Admin awal berhasil dibuat.';
}

/**
 * Helper Apps Script untuk menghasilkan salt & passwordHash SHA-256
 * bagi pegawai (guru / admin / kepala) yang dimasukkan manual ke sheet USERS.
 * Contoh pemanggilan di editor: generateStaffPasswordHash('PasswordGuru2026')
 */
function generateStaffPasswordHash(plainPassword) {
  const pwd = plainPassword || 'GuruSMPN4#2026';
  const salt = generateSalt_();
  const hash = hashPassword_(pwd, salt);
  Logger.log('Plain Password : ' + pwd);
  Logger.log('salt           : ' + salt);
  Logger.log('passwordHash   : ' + hash);
  return { salt: salt, passwordHash: hash };
}

/**
 * Helper Apps Script untuk langsung menambahkan akun pegawai ke sheet USERS.
 * role: 'admin' | 'guru' | 'kepala'
 */
function createStaffAccount(username, nama, role, plainPassword) {
  if (!username || !nama || !role || !plainPassword) {
    throw new Error('Semua parameter wajib diisi: username, nama, role, plainPassword');
  }
  const cleanRole = String(role).trim().toLowerCase();
  if (['admin', 'guru', 'kepala'].indexOf(cleanRole) === -1) {
    throw new Error('Role harus admin, guru, atau kepala');
  }
  if (findUserByUsername_(username)) {
    throw new Error('Username "' + username + '" sudah terdaftar.');
  }
  const salt = generateSalt_();
  const hash = hashPassword_(plainPassword, salt);
  const now = new Date();
  appendRowByHeaders_(SHEETS.USERS.name, SHEETS.USERS.headers, {
    userId: 'USR-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
    username: String(username).trim(),
    nama: String(nama).trim(),
    role: cleanRole,
    passwordHash: hash,
    salt: salt,
    wajibGantiPassword: 'TIDAK',
    aktif: 'YA',
    nisn: '',
    kelas: '',
    createdAt: now,
    updatedAt: now
  });
  Logger.log('Akun pegawai berhasil dibuat: ' + username + ' (' + cleanRole + ')');
  return 'Akun pegawai berhasil dibuat.';
}

// ============================================================================
// AUTHENTICATION & SESSION MANAGEMENT
// ============================================================================

function loginUser(username, password) {
  try {
    const cleanUser = String(username || '').trim();
    const rawPass = String(password || '');
    if (!cleanUser || !rawPass) {
      return { ok: false, error: 'Username/NISN dan password wajib diisi.' };
    }

    const userRecord = findUserByUsername_(cleanUser);
    if (!userRecord) {
      return { ok: false, error: 'Username/NISN atau password salah.' };
    }
    if (!isRecordActive_(userRecord.aktif)) {
      return { ok: false, error: 'Akun Anda nonaktif. Hubungi administrator sekolah.' };
    }

    const computed = hashPassword_(rawPass, String(userRecord.salt || ''));
    if (!safeEqual_(computed, String(userRecord.passwordHash || ''))) {
      return { ok: false, error: 'Username/NISN atau password salah.' };
    }

    const sessionPayload = {
      userId: String(userRecord.userId || ('USR-' + userRecord.username)),
      username: String(userRecord.username).trim(),
      nama: String(userRecord.nama || userRecord.username).trim(),
      role: normalizeRole_(userRecord.role),
      nisn: String(userRecord.nisn || '').trim(),
      kelas: String(userRecord.kelas || '').trim(),
      wajibGantiPassword: normalizeYesNo_(userRecord.wajibGantiPassword)
    };

    const token = createSession_(sessionPayload);
    return {
      ok: true,
      token: token,
      user: sessionPayload
    };
  } catch (err) {
    return { ok: false, error: 'Gagal memproses login: ' + err.message };
  }
}

function logoutUser(token) {
  try {
    if (!token) return { ok: true };
    CacheService.getScriptCache().remove('sess_' + token);
    const sheet = getSheet_(SHEETS.SESSIONS.name);
    const rows = sheet.getDataRange().getValues();
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0]) === String(token)) {
        sheet.deleteRow(i + 1);
      }
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function changePassword(token, oldPassword, newPassword) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token);
    const oldPass = String(oldPassword || '');
    const newPass = String(newPassword || '');

    if (newPass.length < 6) {
      return { ok: false, error: 'Password baru minimal 6 karakter.' };
    }
    if (newPass === oldPass) {
      return { ok: false, error: 'Password baru harus berbeda dari password lama.' };
    }

    const user = findUserByUsername_(sess.username);
    if (!user) {
      return { ok: false, error: 'Data pengguna tidak ditemukan.' };
    }

    const oldHash = hashPassword_(oldPass, String(user.salt || ''));
    if (!safeEqual_(oldHash, String(user.passwordHash || ''))) {
      return { ok: false, error: 'Password lama tidak sesuai.' };
    }

    const newSalt = generateSalt_();
    const newHash = hashPassword_(newPass, newSalt);
    const sheet = getSheet_(SHEETS.USERS.name);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.USERS.headers);

    sheet.getRange(user._rowIndex, colMap.passwordHash).setValue(newHash);
    sheet.getRange(user._rowIndex, colMap.salt).setValue(newSalt);
    sheet.getRange(user._rowIndex, colMap.wajibGantiPassword).setValue('TIDAK');
    sheet.getRange(user._rowIndex, colMap.updatedAt).setValue(new Date());

    sess.wajibGantiPassword = 'TIDAK';
    updateSessionCache_(token, sess);

    return { ok: true, message: 'Password berhasil diperbarui.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// DASHBOARD & BOOTSTRAP DATA
// ============================================================================

function getDashboardData(token) {
  try {
    const sess = requireSession_(token);
    const freshUser = findUserByUsername_(sess.username);
    if (!freshUser || !isRecordActive_(freshUser.aktif)) {
      return { ok: false, sessionExpired: true, error: 'Sesi tidak valid atau akun dinonaktifkan.' };
    }

    const role = normalizeRole_(freshUser.role);
    let resolvedNama = String(freshUser.nama || freshUser.username).trim();
    let resolvedKelas = String(freshUser.kelas || '').trim();
    const resolvedNisn = String(freshUser.nisn || (role === 'siswa' ? freshUser.username : '')).trim();

    // Sinkron baca langsung dari sheet SISWA jika siswa diedit manual di Spreadsheet
    if (role === 'siswa' && resolvedNisn) {
      const siswaRec = findSiswaByNisn_(resolvedNisn);
      if (siswaRec) {
        if (!isRecordActive_(siswaRec.aktif)) {
          return { ok: false, sessionExpired: true, error: 'Status siswa Anda tidak aktif pada data sekolah.' };
        }
        if (String(siswaRec.nama || '').trim()) resolvedNama = String(siswaRec.nama).trim();
        if (String(siswaRec.kelas || '').trim()) resolvedKelas = String(siswaRec.kelas).trim();
      }
    }

    const user = {
      userId: String(freshUser.userId || ('USR-' + freshUser.username)),
      username: String(freshUser.username).trim(),
      nama: resolvedNama,
      role: role,
      nisn: resolvedNisn,
      kelas: resolvedKelas,
      wajibGantiPassword: normalizeYesNo_(freshUser.wajibGantiPassword)
    };

    if (user.wajibGantiPassword === 'YA') {
      return { ok: true, mustChangePassword: true, user: user };
    }

    if (user.role === 'siswa') {
      return {
        ok: true,
        user: user,
        data: buildStudentDashboard_(user)
      };
    }

    return {
      ok: true,
      user: user,
      data: buildStaffDashboard_(user)
    };
  } catch (err) {
    return { ok: false, sessionExpired: err.message.indexOf('Sesi') !== -1, error: err.message };
  }
}

function buildStudentDashboard_(user) {
  const now = new Date();
  const allExams = readSheetObjects_(SHEETS.UJIAN.name, SHEETS.UJIAN.headers);
  const allSessions = readSheetObjects_(SHEETS.SESI_UJIAN.name, SHEETS.SESI_UJIAN.headers);
  const allQuestions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers);

  const qCountMap = {};
  const examEssayMap = {};
  allQuestions.forEach(function(q) {
    const id = String(q.ujianId || '').trim();
    if (!id) return;
    qCountMap[id] = (qCountMap[id] || 0) + 1;
    if (String(q.tipe || '').trim().toUpperCase() === 'ESSAY') {
      examEssayMap[id] = true;
    }
  });

  const userSessionsMap = {};
  allSessions.forEach(function(s) {
    if (!isSameUsername_(s.username, user.username)) return;
    const uid = String(s.ujianId || '').trim();
    if (!uid) return;
    const prev = userSessionsMap[uid];
    const currStatus = String(s.status || '').trim().toUpperCase();
    const prevStatus = prev ? String(prev.status || '').trim().toUpperCase() : '';
    // Prioritaskan sesi berstatus SELESAI agar murid tidak pernah bisa mengulang ujian yang sudah selesai
    if (!prev || currStatus === 'SELESAI' || (prevStatus !== 'SELESAI' && Number(s._rowIndex) > Number(prev._rowIndex))) {
      userSessionsMap[uid] = s;
    }
  });

  const exams = [];
  allExams.forEach(function(ex) {
    const exId = String(ex.ujianId || '').trim();
    const exStatus = String(ex.status || '').trim().toUpperCase();
    const attempt = userSessionsMap[exId];
    const attemptStatus = attempt ? String(attempt.status || '').trim().toUpperCase() : '';
    const isFinished = attemptStatus === 'SELESAI';

    // Tetap tampilkan ujian yang sudah diselesaikan murid agar informasi nilai tetap terlihat
    if (exStatus !== 'AKTIF' && !isFinished) return;
    if (!isClassEligible_(ex.kelas, user.kelas) && !isFinished) return;

    const start = parseSheetDate_(ex.tanggalMulai);
    const end = parseSheetDate_(ex.tanggalSelesai);

    let availability = 'TERSEDIA';
    if (isFinished) {
      availability = 'SELESAI';
    } else if (attemptStatus === 'SEDANG_MENGERJAKAN') {
      availability = (end && now > end) ? 'BERAKHIR' : 'LANJUTKAN';
    } else if (start && now < start) {
      availability = 'BELUM_BUKA';
    } else if (end && now > end) {
      availability = 'BERAKHIR';
    }

    const modeToken = normalizeTokenMode_(ex.modeToken);
    const manualToken = modeToken === 'MANUAL' ? String(ex.token || '').trim().toUpperCase() : '';

    exams.push({
      ujianId: exId,
      judul: String(ex.judul || exId),
      jenis: String(ex.jenis || ''),
      mapel: String(ex.mapel || ''),
      kelas: String(ex.kelas || ''),
      durasiMenit: Number(ex.durasiMenit) || 60,
      tanggalMulai: start ? start.toISOString() : '',
      tanggalSelesai: end ? end.toISOString() : '',
      jumlahSoal: qCountMap[exId] || 0,
      hasEssay: Boolean(examEssayMap[exId]),
      modeToken: modeToken,
      token: manualToken,
      acakSoal: normalizeYesNo_(ex.acakSoal),
      acakOpsi: normalizeYesNo_(ex.acakOpsi),
      keterangan: String(ex.keterangan || ''),
      availability: availability,
      sesiId: attempt ? String(attempt.sesiId || '') : '',
      nilaiAkhir: isFinished ? Number(attempt.nilaiAkhir || 0) : null,
      skorPG: isFinished ? Number(attempt.skorPG || 0) : null,
      skorEssay: isFinished ? Number(attempt.skorEssay || 0) : null,
      jumlahBenar: isFinished ? Number(attempt.jumlahBenar || 0) : null,
      jumlahSalah: isFinished ? Number(attempt.jumlahSalah || 0) : null,
      jumlahKosong: isFinished ? Number(attempt.jumlahKosong || 0) : null,
      waktuMulaiSiswa: attempt && attempt.waktuMulai ? formatDateIso_(attempt.waktuMulai) : '',
      waktuSelesaiSiswa: attempt && attempt.waktuSelesai ? formatDateIso_(attempt.waktuSelesai) : ''
    });
  });

  const inbox = buildStudentMessagesPayload_(user);
  return {
    serverTime: now.toISOString(),
    exams: exams,
    messages: inbox.messages,
    unreadMessagesCount: inbox.unreadCount
  };
}

function buildStudentMessagesPayload_(user) {
  ensureSheetDef_(SHEETS.PESAN);
  const rows = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers);
  const studentUsername = String(user.username || '').trim();
  const studentNisn = String(user.nisn || '').trim();
  const studentKelas = String(user.kelas || '').trim();

  const messages = [];
  let unreadCount = 0;

  rows.forEach(function(m) {
    const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
    const targetKelas = String(m.targetKelas || 'SEMUA').trim();
    const targetNisn = String(m.targetNisn || '').trim();
    const pengirimUsername = String(m.pengirimUsername || '').trim();

    const isStudentOutgoing = arah === 'SISWA_KE_GURU';
    if (isStudentOutgoing) {
      const isMine = isSameUsername_(pengirimUsername, studentUsername) || (studentNisn && isSameUsername_(pengirimUsername, studentNisn));
      if (!isMine) return;
    } else {
      if (targetNisn) {
        const directMatch = isSameUsername_(targetNisn, studentUsername) || (studentNisn && isSameUsername_(targetNisn, studentNisn));
        if (!directMatch) return;
      } else if (!isClassEligible_(targetKelas, studentKelas)) {
        return;
      }
    }

    const readList = safeJsonParse_(m.dibacaOlehJson, []);
    const isRead = isStudentOutgoing ? true : (Array.isArray(readList) && readList.some(function(reader) {
      return isSameUsername_(reader, studentUsername) || (studentNisn && isSameUsername_(reader, studentNisn));
    }));
    if (!isRead) unreadCount++;

    messages.push({
      pesanId: String(m.pesanId || ''),
      ujianId: String(m.ujianId || ''),
      judulUjian: String(m.judulUjian || ''),
      mapel: String(m.mapel || ''),
      targetKelas: targetKelas,
      targetNisn: targetNisn,
      targetNama: String(m.targetNama || ''),
      arah: arah,
      parentPesanId: String(m.parentPesanId || ''),
      judulPesan: String(m.judulPesan || 'Pemberitahuan Ujian'),
      isiPesan: String(m.isiPesan || ''),
      pengirimUsername: pengirimUsername,
      pengirimNama: String(m.pengirimNama || 'Guru Mapel'),
      pengirimRole: String(m.pengirimRole || 'guru'),
      waktuKirim: formatDateIso_(m.waktuKirim),
      isRead: isRead,
      lampiranNama: String(m.lampiranNama || ''),
      lampiranTipe: String(m.lampiranTipe || ''),
      lampiranDataUrl: String(m.lampiranDataUrl || '')
    });
  });

  messages.sort(function(a, b) {
    return String(b.waktuKirim || '').localeCompare(String(a.waktuKirim || ''));
  });

  return { messages: messages, unreadCount: unreadCount };
}

function getStudentInbox(token) {
  try {
    const sess = requireSession_(token, ['siswa']);
    const freshUser = findUserByUsername_(sess.username);
    if (!freshUser || !isRecordActive_(freshUser.aktif)) {
      return { ok: false, error: 'Akun siswa tidak aktif.' };
    }
    let resolvedKelas = String(freshUser.kelas || '').trim();
    const resolvedNisn = String(freshUser.nisn || freshUser.username || '').trim();
    if (resolvedNisn) {
      const siswaRec = findSiswaByNisn_(resolvedNisn);
      if (siswaRec && String(siswaRec.kelas || '').trim()) {
        resolvedKelas = String(siswaRec.kelas).trim();
      }
    }
    const inbox = buildStudentMessagesPayload_({
      username: String(freshUser.username).trim(),
      nisn: resolvedNisn,
      kelas: resolvedKelas
    });
    return {
      ok: true,
      messages: inbox.messages,
      unreadCount: inbox.unreadCount
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function markStudentMessagesRead(token, pesanIds) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['siswa']);
    const sheet = ensureSheetDef_(SHEETS.PESAN);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.PESAN.headers);
    const rows = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers);
    const targetIds = Array.isArray(pesanIds) && pesanIds.length
      ? pesanIds.map(function(id) { return String(id || '').trim(); })
      : null;
    const uname = String(sess.username || '').trim();
    let resolvedKelas = String(sess.kelas || '').trim();
    const siswaRec = findSiswaByNisn_(sess.nisn || uname);
    if (siswaRec && String(siswaRec.kelas || '').trim()) {
      resolvedKelas = String(siswaRec.kelas).trim();
    }

    rows.forEach(function(m) {
      const pid = String(m.pesanId || '').trim();
      const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
      if (arah !== 'GURU_KE_SISWA') return;
      if (targetIds && targetIds.indexOf(pid) === -1) return;
      const tNisn = String(m.targetNisn || '').trim();
      if (tNisn) {
        const directMatch = isSameUsername_(tNisn, uname) || (sess.nisn && isSameUsername_(tNisn, sess.nisn));
        if (!directMatch) return;
      } else if (!isClassEligible_(m.targetKelas || 'SEMUA', resolvedKelas)) {
        return;
      }

      const list = safeJsonParse_(m.dibacaOlehJson, []);
      const cleanList = Array.isArray(list) ? list : [];
      const already = cleanList.some(function(r) { return isSameUsername_(r, uname); });
      if (!already && colMap.dibacaOlehJson) {
        cleanList.push(uname);
        sheet.getRange(m._rowIndex, colMap.dibacaOlehJson).setValue(JSON.stringify(cleanList));
      }
    });
    SpreadsheetApp.flush();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function prepareMessageAttachment_(pesanId, rawName, rawMime, rawDataUrl) {
  const dataUrl = String(rawDataUrl || '').trim();
  if (!dataUrl) {
    return { lampiranNama: '', lampiranTipe: '', lampiranDataUrl: '' };
  }
  const isImage = dataUrl.indexOf('data:image/') === 0;
  const isPdf = dataUrl.indexOf('data:application/pdf') === 0;
  if (!isImage && !isPdf) {
    throw new Error('Lampiran hanya mendukung file foto (JPG/PNG/WEBP) atau PDF.');
  }
  if (dataUrl.length > 2100000) {
    throw new Error('Ukuran file lampiran terlalu besar (maksimal sekitar 1.4 MB).');
  }

  const lampiranNama = String(rawName || (isPdf ? 'lampiran.pdf' : 'foto.jpg')).trim().slice(0, 120);
  const lampiranTipe = String(rawMime || (isPdf ? 'application/pdf' : 'image/jpeg')).trim();

  if (dataUrl.length <= 45000) {
    return { lampiranNama: lampiranNama, lampiranTipe: lampiranTipe, lampiranDataUrl: dataUrl };
  }

  const lampSheet = ensureSheetDef_(SHEETS.LAMPIRAN);
  lampSheet.hideSheet();
  const headers = getActualHeaders_(lampSheet, SHEETS.LAMPIRAN.headers);
  const colMap = getHeaderMap_(headers);
  const chunkSize = 42000;
  const rowsToWrite = [];
  let idx = 0;
  for (let pos = 0; pos < dataUrl.length; pos += chunkSize) {
    const chunk = dataUrl.slice(pos, pos + chunkSize);
    const obj = { pesanId: pesanId, chunkIndex: idx, chunkData: chunk };
    rowsToWrite.push(headers.map(function(h) { return obj[h] !== undefined ? obj[h] : ''; }));
    idx++;
  }
  const startRow = lampSheet.getLastRow() + 1;
  if (colMap.pesanId) {
    lampSheet.getRange(startRow, colMap.pesanId, rowsToWrite.length, 1).setNumberFormat('@');
  }
  lampSheet.getRange(startRow, 1, rowsToWrite.length, headers.length).setValues(rowsToWrite);
  return { lampiranNama: lampiranNama, lampiranTipe: lampiranTipe, lampiranDataUrl: 'CHUNKED' };
}

function sendStudentReplyMessage(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['siswa']);
    ensureSheetDef_(SHEETS.PESAN);

    const isiPesan = String((payload && payload.isiPesan) || '').trim();
    const rawAttach = String((payload && payload.lampiranDataUrl) || '').trim();
    if (!isiPesan && !rawAttach) {
      return { ok: false, error: 'Tulis isi pesan atau lampirkan foto / file PDF.' };
    }

    const freshUser = findUserByUsername_(sess.username);
    const nisn = String((freshUser && freshUser.nisn) || sess.nisn || sess.username || '').trim();
    let nama = String((freshUser && freshUser.nama) || sess.nama || sess.username).trim();
    let kelas = String((freshUser && freshUser.kelas) || sess.kelas || '').trim();
    if (nisn) {
      const siswaRec = findSiswaByNisn_(nisn);
      if (siswaRec) {
        if (String(siswaRec.nama || '').trim()) nama = String(siswaRec.nama).trim();
        if (String(siswaRec.kelas || '').trim()) kelas = String(siswaRec.kelas).trim();
      }
    }

    const parentPesanId = String((payload && payload.parentPesanId) || '').trim();
    let ujianId = String((payload && payload.ujianId) || '').trim();
    let judulUjian = '';
    let mapel = '';
    let judulPesan = String((payload && payload.judulPesan) || '').trim();

    if (parentPesanId) {
      const parentMsg = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers).find(function(m) {
        return String(m.pesanId || '').trim() === parentPesanId;
      });
      if (parentMsg) {
        if (!ujianId) ujianId = String(parentMsg.ujianId || '').trim();
        judulUjian = String(parentMsg.judulUjian || '');
        mapel = String(parentMsg.mapel || '');
        if (!judulPesan) judulPesan = 'Balasan: ' + String(parentMsg.judulPesan || 'Pesan Ujian');
      }
    }

    if (ujianId && (!judulUjian || !mapel)) {
      const exam = findExamById_(ujianId);
      if (exam) {
        judulUjian = String(exam.judul || ujianId);
        mapel = String(exam.mapel || '');
      }
    }

    const now = new Date();
    const pesanId = 'MSG-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    const attach = prepareMessageAttachment_(pesanId, payload.lampiranNama, payload.lampiranTipe, payload.lampiranDataUrl);

    const rowObj = {
      pesanId: pesanId,
      ujianId: ujianId || 'UMUM',
      judulUjian: judulUjian || 'Pesan Bantuan Siswa',
      mapel: mapel || '-',
      targetKelas: kelas,
      targetNisn: '',
      targetNama: 'Guru Mapel',
      arah: 'SISWA_KE_GURU',
      parentPesanId: parentPesanId,
      judulPesan: judulPesan || ('Pesan dari ' + nama),
      isiPesan: isiPesan || (attach.lampiranNama ? ('[Lampiran: ' + attach.lampiranNama + ']') : ''),
      pengirimUsername: nisn || String(sess.username || '').trim(),
      pengirimNama: nama,
      pengirimRole: 'siswa',
      waktuKirim: now,
      dibacaOlehJson: '[]',
      lampiranNama: attach.lampiranNama,
      lampiranTipe: attach.lampiranTipe,
      lampiranDataUrl: attach.lampiranDataUrl
    };

    appendRowByHeaders_(SHEETS.PESAN.name, SHEETS.PESAN.headers, rowObj);
    SpreadsheetApp.flush();

    return {
      ok: true,
      pesanId: rowObj.pesanId,
      message: 'Pesan / balasan Anda berhasil dikirim ke guru.'
    };
  } catch (err) {
    return { ok: false, error: 'Gagal mengirim balasan: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function sendExamBroadcastMessage(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['admin', 'guru']);
    ensureSheetDef_(SHEETS.PESAN);

    const ujianId = String((payload && payload.ujianId) || '').trim();
    const isiPesan = String((payload && payload.isiPesan) || '').trim();
    const judulPesan = String((payload && payload.judulPesan) || '').trim();
    const targetMode = String((payload && payload.targetMode) || 'KELAS').trim().toUpperCase();
    const rawTargetNisn = String((payload && payload.targetNisn) || '').trim();
    const parentPesanId = String((payload && payload.parentPesanId) || '').trim();
    const rawAttach = String((payload && payload.lampiranDataUrl) || '').trim();

    if (!ujianId) return { ok: false, error: 'Ujian tidak valid.' };
    if (!isiPesan && !rawAttach) {
      return { ok: false, error: 'Tulis isi pesan atau lampirkan foto / file PDF.' };
    }

    const exam = findExamById_(ujianId);
    if (!exam) return { ok: false, error: 'Data ujian tidak ditemukan.' };

    let targetKelas = String((payload && payload.targetKelas) || exam.kelas || 'SEMUA').trim() || 'SEMUA';
    let targetNisn = '';
    let targetNama = targetKelas === 'SEMUA' ? 'Semua Siswa Aktif' : ('Peserta ' + targetKelas);
    let recipientCount = 0;

    const siswaRows = readSheetObjects_(SHEETS.SISWA.name, SHEETS.SISWA.headers);

    if (targetMode === 'SISWA') {
      if (!rawTargetNisn) return { ok: false, error: 'Pilih nama siswa penerima terlebih dahulu.' };
      const matched = siswaRows.find(function(s) {
        return isRecordActive_(s.aktif) && isSameUsername_(s.nisn, rawTargetNisn);
      });
      let sNama = '';
      let sKelas = '';
      let sNisn = rawTargetNisn;
      if (matched) {
        sNisn = String(matched.nisn || rawTargetNisn).trim();
        sNama = String(matched.nama || '').trim();
        sKelas = String(matched.kelas || '').trim();
      } else {
        const uRec = findUserByUsername_(rawTargetNisn);
        if (!uRec) return { ok: false, error: 'Siswa dengan NISN "' + rawTargetNisn + '" tidak ditemukan.' };
        sNisn = String(uRec.nisn || uRec.username || rawTargetNisn).trim();
        sNama = String(uRec.nama || sNisn).trim();
        sKelas = String(uRec.kelas || '').trim();
      }
      targetNisn = sNisn;
      targetKelas = sKelas || targetKelas;
      targetNama = sNama + (sKelas ? (' (' + sKelas + ')') : '');
      recipientCount = 1;
    } else {
      recipientCount = siswaRows.filter(function(s) {
        return isRecordActive_(s.aktif) && isClassEligible_(targetKelas, s.kelas);
      }).length;
    }

    const now = new Date();
    const pesanId = 'MSG-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    const attach = prepareMessageAttachment_(pesanId, payload.lampiranNama, payload.lampiranTipe, payload.lampiranDataUrl);

    const rowObj = {
      pesanId: pesanId,
      ujianId: ujianId,
      judulUjian: String(exam.judul || ujianId),
      mapel: String(exam.mapel || ''),
      targetKelas: targetKelas,
      targetNisn: targetNisn,
      targetNama: targetNama,
      arah: 'GURU_KE_SISWA',
      parentPesanId: parentPesanId,
      judulPesan: judulPesan || ('Informasi Ujian ' + String(exam.mapel || exam.judul || ujianId)),
      isiPesan: isiPesan || (attach.lampiranNama ? ('[Lampiran: ' + attach.lampiranNama + ']') : ''),
      pengirimUsername: String(sess.username || ''),
      pengirimNama: String(sess.nama || sess.username),
      pengirimRole: String(sess.role || 'guru'),
      waktuKirim: now,
      dibacaOlehJson: '[]',
      lampiranNama: attach.lampiranNama,
      lampiranTipe: attach.lampiranTipe,
      lampiranDataUrl: attach.lampiranDataUrl
    };

    appendRowByHeaders_(SHEETS.PESAN.name, SHEETS.PESAN.headers, rowObj);
    SpreadsheetApp.flush();

    return {
      ok: true,
      pesanId: rowObj.pesanId,
      recipientCount: recipientCount,
      message: targetNisn
        ? ('Pesan berhasil dikirim ke ' + targetNama + '.')
        : ('Pesan berhasil dikirim serentak ke ' + recipientCount + ' peserta (' + targetKelas + ').')
    };
  } catch (err) {
    return { ok: false, error: 'Gagal mengirim pesan: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function getExamSentMessages(token, ujianId) {
  try {
    requireSession_(token, ['admin', 'guru']);
    ensureSheetDef_(SHEETS.PESAN);
    const targetUjian = String(ujianId || '').trim();
    const messages = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers)
      .filter(function(m) {
        const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
        if (arah !== 'GURU_KE_SISWA') return false;
        return !targetUjian || String(m.ujianId || '').trim() === targetUjian;
      })
      .map(function(m) {
        const readList = safeJsonParse_(m.dibacaOlehJson, []);
        return {
          pesanId: String(m.pesanId || ''),
          ujianId: String(m.ujianId || ''),
          judulUjian: String(m.judulUjian || ''),
          mapel: String(m.mapel || ''),
          targetKelas: String(m.targetKelas || ''),
          targetNisn: String(m.targetNisn || ''),
          targetNama: String(m.targetNama || ''),
          judulPesan: String(m.judulPesan || ''),
          isiPesan: String(m.isiPesan || ''),
          pengirimNama: String(m.pengirimNama || ''),
          waktuKirim: formatDateIso_(m.waktuKirim),
          readCount: Array.isArray(readList) ? readList.length : 0,
          lampiranNama: String(m.lampiranNama || ''),
          lampiranTipe: String(m.lampiranTipe || ''),
          lampiranDataUrl: String(m.lampiranDataUrl || '')
        };
      })
      .sort(function(a, b) {
        return String(b.waktuKirim || '').localeCompare(String(a.waktuKirim || ''));
      });
    return { ok: true, messages: messages };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function getStaffExamInbox(token, ujianId) {
  try {
    const sess = requireSession_(token, ['admin', 'guru']);
    ensureSheetDef_(SHEETS.PESAN);
    const targetUjian = String(ujianId || '').trim();
    const staffUname = String(sess.username || '').trim();

    const rows = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers);
    const messages = rows
      .filter(function(m) {
        const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
        if (arah !== 'SISWA_KE_GURU') return false;
        if (!targetUjian) return true;
        const msgUjian = String(m.ujianId || '').trim();
        return msgUjian === targetUjian || msgUjian === 'UMUM';
      })
      .map(function(m) {
        const readList = safeJsonParse_(m.dibacaOlehJson, []);
        const isRead = Array.isArray(readList) && readList.some(function(r) {
          return isSameUsername_(r, staffUname);
        });
        return {
          pesanId: String(m.pesanId || ''),
          ujianId: String(m.ujianId || ''),
          judulUjian: String(m.judulUjian || ''),
          mapel: String(m.mapel || ''),
          targetKelas: String(m.targetKelas || ''),
          parentPesanId: String(m.parentPesanId || ''),
          judulPesan: String(m.judulPesan || ''),
          isiPesan: String(m.isiPesan || ''),
          pengirimUsername: String(m.pengirimUsername || ''),
          pengirimNama: String(m.pengirimNama || 'Siswa'),
          waktuKirim: formatDateIso_(m.waktuKirim),
          isRead: isRead,
          lampiranNama: String(m.lampiranNama || ''),
          lampiranTipe: String(m.lampiranTipe || ''),
          lampiranDataUrl: String(m.lampiranDataUrl || '')
        };
      })
      .sort(function(a, b) {
        return String(b.waktuKirim || '').localeCompare(String(a.waktuKirim || ''));
      });

    return { ok: true, messages: messages };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function markStaffMessagesRead(token, pesanIds) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['admin', 'guru']);
    const sheet = ensureSheetDef_(SHEETS.PESAN);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.PESAN.headers);
    const rows = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers);
    const targetIds = Array.isArray(pesanIds) && pesanIds.length
      ? pesanIds.map(function(id) { return String(id || '').trim(); })
      : null;
    const uname = String(sess.username || '').trim();

    rows.forEach(function(m) {
      const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
      if (arah !== 'SISWA_KE_GURU') return;
      const pid = String(m.pesanId || '').trim();
      if (targetIds && targetIds.indexOf(pid) === -1) return;

      const list = safeJsonParse_(m.dibacaOlehJson, []);
      const cleanList = Array.isArray(list) ? list : [];
      const already = cleanList.some(function(r) { return isSameUsername_(r, uname); });
      if (!already && colMap.dibacaOlehJson) {
        cleanList.push(uname);
        sheet.getRange(m._rowIndex, colMap.dibacaOlehJson).setValue(JSON.stringify(cleanList));
      }
    });
    SpreadsheetApp.flush();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function getStaffInboxSummary(token) {
  try {
    const sess = requireSession_(token, ['admin', 'guru']);
    ensureSheetDef_(SHEETS.PESAN);
    const msgRaw = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers);
    const staffUname = String(sess.username || '').trim();
    const perExam = {};
    let umumCount = 0;
    let unreadTotal = 0;

    msgRaw.forEach(function(m) {
      const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
      if (arah !== 'SISWA_KE_GURU') return;
      const readList = safeJsonParse_(m.dibacaOlehJson, []);
      const isRead = Array.isArray(readList) && readList.some(function(r) { return isSameUsername_(r, staffUname); });
      if (isRead) return;
      unreadTotal++;
      const uid = String(m.ujianId || '').trim();
      if (!uid || uid === 'UMUM') {
        umumCount++;
      } else {
        perExam[uid] = (perExam[uid] || 0) + 1;
      }
    });

    return {
      ok: true,
      unreadTotal: unreadTotal,
      perExam: perExam,
      umumCount: umumCount
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function deleteExamMessage(token, pesanId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin', 'guru']);
    ensureSheetDef_(SHEETS.PESAN);
    const target = String(pesanId || '').trim();
    const row = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers).find(function(m) {
      return String(m.pesanId || '').trim() === target;
    });
    if (!row) return { ok: false, error: 'Pesan tidak ditemukan.' };
    getSheet_(SHEETS.PESAN.name).deleteRow(row._rowIndex);
    const ss = getSpreadsheet_();
    const lampSheet = ss.getSheetByName(SHEETS.LAMPIRAN.name);
    if (lampSheet) {
      const lampRows = readSheetObjects_(SHEETS.LAMPIRAN.name, SHEETS.LAMPIRAN.headers)
        .filter(function(r) { return String(r.pesanId || '').trim() === target; })
        .sort(function(a, b) { return b._rowIndex - a._rowIndex; });
      lampRows.forEach(function(r) {
        lampSheet.deleteRow(r._rowIndex);
      });
    }
    SpreadsheetApp.flush();
    return { ok: true, message: 'Pesan berhasil dihapus.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function getMessageAttachment(token, pesanId) {
  try {
    const sess = requireSession_(token);
    ensureSheetDef_(SHEETS.PESAN);
    const target = String(pesanId || '').trim();
    const msg = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers).find(function(m) {
      return String(m.pesanId || '').trim() === target;
    });
    if (!msg) return { ok: false, error: 'Pesan tidak ditemukan.' };

    if (sess.role === 'siswa') {
      const arah = String(msg.arah || 'GURU_KE_SISWA').trim().toUpperCase();
      const uname = String(sess.username || '').trim();
      const nisn = String(sess.nisn || uname).trim();
      let resolvedKelas = String(sess.kelas || '').trim();
      const siswaRec = findSiswaByNisn_(nisn);
      if (siswaRec && String(siswaRec.kelas || '').trim()) {
        resolvedKelas = String(siswaRec.kelas).trim();
      }
      if (arah === 'SISWA_KE_GURU') {
        if (!isSameUsername_(msg.pengirimUsername, uname) && !isSameUsername_(msg.pengirimUsername, nisn)) {
          return { ok: false, error: 'Anda tidak memiliki akses ke lampiran ini.' };
        }
      } else {
        const tNisn = String(msg.targetNisn || '').trim();
        if (tNisn) {
          if (!isSameUsername_(tNisn, uname) && !isSameUsername_(tNisn, nisn)) {
            return { ok: false, error: 'Anda tidak memiliki akses ke lampiran ini.' };
          }
        } else if (!isClassEligible_(msg.targetKelas || 'SEMUA', resolvedKelas)) {
          return { ok: false, error: 'Anda tidak memiliki akses ke lampiran ini.' };
        }
      }
    }

    const rawUrl = String(msg.lampiranDataUrl || '').trim();
    if (!rawUrl) return { ok: false, error: 'Pesan ini tidak memiliki lampiran.' };

    let fullDataUrl = rawUrl;
    if (rawUrl === 'CHUNKED') {
      ensureSheetDef_(SHEETS.LAMPIRAN);
      const chunks = readSheetObjects_(SHEETS.LAMPIRAN.name, SHEETS.LAMPIRAN.headers)
        .filter(function(c) { return String(c.pesanId || '').trim() === target; })
        .sort(function(a, b) { return (Number(a.chunkIndex) || 0) - (Number(b.chunkIndex) || 0); });
      if (!chunks.length) return { ok: false, error: 'Data lampiran tidak ditemukan.' };
      fullDataUrl = chunks.map(function(c) { return String(c.chunkData || ''); }).join('');
    }

    return {
      ok: true,
      fileName: String(msg.lampiranNama || 'lampiran'),
      mimeType: String(msg.lampiranTipe || ''),
      dataUrl: fullDataUrl
    };
  } catch (err) {
    return { ok: false, error: 'Gagal mengambil lampiran: ' + err.message };
  }
}

function buildStaffDashboard_(user) {
  const examsRaw = readSheetObjects_(SHEETS.UJIAN.name, SHEETS.UJIAN.headers);
  const questionsRaw = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers);
  const sessionsRaw = readSheetObjects_(SHEETS.SESI_UJIAN.name, SHEETS.SESI_UJIAN.headers);
  const classesRaw = readSheetObjects_(SHEETS.KELAS.name, SHEETS.KELAS.headers);
  const mapelsRaw = readSheetObjects_(SHEETS.MAPEL.name, SHEETS.MAPEL.headers);
  const siswaRaw = readSheetObjects_(SHEETS.SISWA.name, SHEETS.SISWA.headers);

  const qCountMap = {};
  questionsRaw.forEach(function(q) {
    const id = String(q.ujianId || '').trim();
    if (id) qCountMap[id] = (qCountMap[id] || 0) + 1;
  });

  const sCountMap = {};
  let activeAttempts = 0;
  let finishedAttempts = 0;
  sessionsRaw.forEach(function(s) {
    const id = String(s.ujianId || '').trim();
    sCountMap[id] = (sCountMap[id] || 0) + 1;
    if (String(s.status) === 'SEDANG_MENGERJAKAN') activeAttempts++;
    if (String(s.status) === 'SELESAI') finishedAttempts++;
  });

  ensureSheetDef_(SHEETS.PESAN);
  const msgRaw = readSheetObjects_(SHEETS.PESAN.name, SHEETS.PESAN.headers);
  const unreadInboxMap = {};
  let unreadUmumCount = 0;
  let unreadTotalCount = 0;
  const staffUname = String(user.username || '').trim();
  msgRaw.forEach(function(m) {
    const arah = String(m.arah || 'GURU_KE_SISWA').trim().toUpperCase();
    if (arah !== 'SISWA_KE_GURU') return;
    const readList = safeJsonParse_(m.dibacaOlehJson, []);
    const isRead = Array.isArray(readList) && readList.some(function(r) { return isSameUsername_(r, staffUname); });
    if (isRead) return;
    unreadTotalCount++;
    const uid = String(m.ujianId || '').trim();
    if (!uid || uid === 'UMUM') {
      unreadUmumCount++;
    } else {
      unreadInboxMap[uid] = (unreadInboxMap[uid] || 0) + 1;
    }
  });

  const exams = examsRaw.map(function(ex) {
    ensureEffectiveExamToken_(ex);
    const start = parseSheetDate_(ex.tanggalMulai);
    const end = parseSheetDate_(ex.tanggalSelesai);
    const tokenUpdatedAt = parseSheetDate_(ex.tokenUpdatedAt);
    const exId = String(ex.ujianId);
    return {
      ujianId: exId,
      judul: String(ex.judul || ex.ujianId),
      jenis: String(ex.jenis || ''),
      mapel: String(ex.mapel || ''),
      kelas: String(ex.kelas || ''),
      durasiMenit: Number(ex.durasiMenit) || 60,
      tanggalMulai: start ? start.toISOString() : '',
      tanggalSelesai: end ? end.toISOString() : '',
      status: String(ex.status || 'DRAFT').toUpperCase(),
      token: user.role === 'kepala' ? '***' : String(ex.token || ''),
      modeToken: normalizeTokenMode_(ex.modeToken),
      intervalTokenMenit: Number(ex.intervalTokenMenit) > 0 ? Number(ex.intervalTokenMenit) : 15,
      tokenUpdatedAt: tokenUpdatedAt ? tokenUpdatedAt.toISOString() : '',
      acakSoal: normalizeYesNo_(ex.acakSoal),
      acakOpsi: normalizeYesNo_(ex.acakOpsi),
      guruPengampu: String(ex.guruPengampu || ''),
      keterangan: String(ex.keterangan || ''),
      penaltiPelanggaranMenit: Math.max(0, Number(ex.penaltiPelanggaranMenit) || 0),
      penaltiPelanggaranDetik: resolveExamPenaltySeconds_(ex),
      jenisPenaltiPelanggaran: normalizePenaltyType_(ex.jenisPenaltiPelanggaran),
      jumlahSoal: qCountMap[exId] || 0,
      jumlahPeserta: sCountMap[exId] || 0,
      unreadInboxCount: (unreadInboxMap[exId] || 0) + unreadUmumCount
    };
  });

  const result = {
    unreadInboxTotal: unreadTotalCount,
    stats: {
      totalUjian: exams.length,
      ujianAktif: exams.filter(function(e) { return e.status === 'AKTIF'; }).length,
      totalSiswa: siswaRaw.filter(function(s) { return isRecordActive_(s.aktif); }).length,
      sedangMengerjakan: activeAttempts,
      selesaiUjian: finishedAttempts
    },
    exams: exams,
    classes: classesRaw.map(function(c) {
      return {
        kelasId: String(c.kelasId || ''),
        namaKelas: String(c.namaKelas || '').trim(),
        tingkat: String(c.tingkat || ''),
        waliKelas: String(c.waliKelas || ''),
        aktif: isRecordActive_(c.aktif) ? 'YA' : 'TIDAK'
      };
    }),
    mapels: mapelsRaw.map(function(m) {
      return {
        mapelId: String(m.mapelId || ''),
        namaMapel: String(m.namaMapel || '').trim(),
        kodeMapel: String(m.kodeMapel || ''),
        aktif: isRecordActive_(m.aktif) ? 'YA' : 'TIDAK'
      };
    })
  };

  if (user.role === 'admin' || user.role === 'guru') {
    const usersRaw = readSheetObjects_(SHEETS.USERS.name, SHEETS.USERS.headers);
    const existingNisn = {};
    usersRaw.forEach(function(u) {
      if (u.nisn) existingNisn[String(u.nisn).trim()] = true;
      if (u.username) existingNisn[String(u.username).trim()] = true;
    });

    let missingCount = 0;
    const siswaList = siswaRaw.map(function(s) {
      const nisn = String(s.nisn || '').trim();
      const aktif = isRecordActive_(s.aktif) ? 'YA' : 'TIDAK';
      const hasAccount = Boolean(nisn && existingNisn[nisn]);
      if (aktif === 'YA' && nisn && !hasAccount) {
        missingCount++;
      }
      return {
        nisn: nisn,
        nama: String(s.nama || '').trim(),
        kelas: String(s.kelas || '').trim(),
        jenisKelamin: String(s.jenisKelamin || '').trim(),
        aktif: aktif,
        hasAccount: hasAccount
      };
    });

    result.siswaList = siswaList;
    result.missingStudentAccountsCount = missingCount;

    if (user.role === 'admin') {
      result.users = usersRaw.map(function(u) {
        return {
          userId: String(u.userId || ('USR-' + u.username)),
          username: String(u.username || '').trim(),
          nama: String(u.nama || '').trim(),
          role: normalizeRole_(u.role),
          wajibGantiPassword: normalizeYesNo_(u.wajibGantiPassword),
          aktif: isRecordActive_(u.aktif) ? 'YA' : 'TIDAK',
          nisn: String(u.nisn || '').trim(),
          kelas: String(u.kelas || '').trim()
        };
      });
    }
  }

  return result;
}

// ============================================================================
// CBT EXAM ENGINE (SISWA)
// ============================================================================

function startExam(token, ujianId, inputToken) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['siswa']);
    const user = findUserByUsername_(sess.username);
    if (!user || !isRecordActive_(user.aktif)) {
      return { ok: false, error: 'Akun siswa tidak aktif.' };
    }
    if (normalizeYesNo_(user.wajibGantiPassword) === 'YA') {
      return { ok: false, error: 'Anda wajib mengganti password awal terlebih dahulu.' };
    }

    let studentKelas = String(user.kelas || '').trim();
    const nisn = String(user.nisn || user.username || '').trim();
    if (nisn) {
      const siswaRec = findSiswaByNisn_(nisn);
      if (siswaRec) {
        if (!isRecordActive_(siswaRec.aktif)) {
          return { ok: false, error: 'Status siswa Anda tidak aktif pada data sekolah.' };
        }
        if (String(siswaRec.kelas || '').trim()) {
          studentKelas = String(siswaRec.kelas).trim();
        }
      }
    }

    const exam = findExamById_(ujianId);
    if (!exam) {
      return { ok: false, error: 'Data ujian tidak ditemukan.' };
    }
    if (String(exam.status || '').trim().toUpperCase() !== 'AKTIF') {
      return { ok: false, error: 'Ujian ini belum aktif atau sudah ditutup.' };
    }
    if (!isClassEligible_(exam.kelas, studentKelas)) {
      return { ok: false, error: 'Ujian ini bukan untuk kelas Anda (' + studentKelas + ').' };
    }

    const now = new Date();
    const startAt = parseSheetDate_(exam.tanggalMulai);
    const endAt = parseSheetDate_(exam.tanggalSelesai);
    if (startAt && now < startAt) {
      return { ok: false, error: 'Ujian belum dimulai. Jadwal mulai: ' + formatLocalDateTime_(startAt) };
    }
    if (endAt && now > endAt) {
      return { ok: false, error: 'Waktu ujian telah berakhir pada ' + formatLocalDateTime_(endAt) };
    }

    // Perbarui token otomatis jika ujian memakai modeToken = OTOMATIS dan interval telah lewat
    ensureEffectiveExamToken_(exam);

    const allQuestions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
      .filter(function(q) { return String(q.ujianId || '').trim() === String(ujianId).trim(); })
      .map(function(q) {
        q.soalId = String(q.soalId || ('ROW-' + q._rowIndex)).trim();
        return q;
      })
      .sort(function(a, b) { return (Number(a.urutan) || 0) - (Number(b.urutan) || 0); });

    if (allQuestions.length === 0) {
      return { ok: false, error: 'Soal ujian belum tersedia. Hubungi pengawas/guru.' };
    }

    const questionMap = {};
    allQuestions.forEach(function(q) {
      questionMap[String(q.soalId)] = q;
    });

    const existingAttempt = findStudentAttempt_(ujianId, user.username);
    const durasiMenit = Number(exam.durasiMenit) || 60;
    const penaltySeconds = resolveExamPenaltySeconds_(exam);
    const penaltyType = normalizePenaltyType_(exam.jenisPenaltiPelanggaran);

    if (existingAttempt) {
      if (String(existingAttempt.status || '').trim().toUpperCase() === 'SELESAI') {
        return { ok: false, alreadyFinished: true, error: 'Anda sudah menyelesaikan ujian ini dan tidak dapat mengerjakan kembali.' };
      }

      // Lanjutkan sesi yang sedang berjalan (validasi token tetap dicek jika baru masuk atau boleh lanjut?)
      const expectedToken = String(exam.token || '').trim().toUpperCase();
      const givenToken = String(inputToken || '').trim().toUpperCase();
      if (expectedToken && givenToken !== expectedToken) {
        return { ok: false, error: 'Token ujian tidak sesuai.' };
      }

      const startedAt = parseSheetDate_(existingAttempt.waktuMulai) || now;
      const existingViolations = Number(existingAttempt.pelanggaran || 0);
      const deductionSec = (penaltySeconds > 0 && (penaltyType === 'POTONG_WAKTU' || penaltyType === 'KEDUANYA'))
        ? (existingViolations * penaltySeconds)
        : 0;
      const effectiveDeadline = computeEffectiveDeadline_(startedAt, durasiMenit, endAt, deductionSec);
      const remainingSeconds = Math.floor((effectiveDeadline.getTime() - now.getTime()) / 1000);

      if (remainingSeconds <= 0) {
        const autoSummary = finalizeAttempt_(existingAttempt, exam, allQuestions, {}, 0, true);
        return { ok: false, timeExpired: true, summary: autoSummary, error: 'Waktu ujian Anda telah habis dan jawaban tersimpan telah dikumpulkan.' };
      }

      let penaltyLockSeconds = 0;
      if (penaltySeconds > 0 && (penaltyType === 'KUNCI_LAYAR' || penaltyType === 'KEDUANYA')) {
        const lockUntil = parseSheetDate_(existingAttempt.penaltiSampaiAt);
        if (lockUntil && lockUntil.getTime() > now.getTime()) {
          penaltyLockSeconds = Math.ceil((lockUntil.getTime() - now.getTime()) / 1000);
        }
      }

      const orderedIds = safeJsonParse_(existingAttempt.urutanSoalJson, []);
      const optionMap = safeJsonParse_(existingAttempt.petaOpsiJson, {});
      const savedAnswers = safeJsonParse_(existingAttempt.jawabanJson, {});

      return {
        ok: true,
        examData: buildClientExamPayload_(exam, existingAttempt.sesiId, orderedIds, questionMap, optionMap, savedAnswers, remainingSeconds, effectiveDeadline, existingViolations, penaltyLockSeconds)
      };
    }

    // Sesi baru: wajib validasi token ujian
    const expectedToken = String(exam.token || '').trim().toUpperCase();
    const givenToken = String(inputToken || '').trim().toUpperCase();
    if (expectedToken && givenToken !== expectedToken) {
      return { ok: false, error: 'Token ujian salah. Periksa kembali token dari pengawas.' };
    }

    let orderedIds = allQuestions.map(function(q) { return String(q.soalId); });
    if (normalizeYesNo_(exam.acakSoal) === 'YA') {
      orderedIds = shuffleArray_(orderedIds);
    }

    const optionMap = {};
    const shuffleOpt = normalizeYesNo_(exam.acakOpsi) === 'YA';
    allQuestions.forEach(function(q) {
      if (String(q.tipe || 'PG').toUpperCase() === 'PG') {
        const availableKeys = [];
        ['A', 'B', 'C', 'D', 'E'].forEach(function(letter) {
          const val = q['opsi' + letter];
          if (val !== null && val !== undefined && String(val).trim() !== '') {
            availableKeys.push(letter);
          }
        });
        optionMap[String(q.soalId)] = shuffleOpt ? shuffleArray_(availableKeys) : availableKeys;
      }
    });

    const sesiId = 'SES-' + Utilities.getUuid().slice(0, 12).toUpperCase();
    const effectiveDeadline = computeEffectiveDeadline_(now, durasiMenit, endAt, 0);
    const remainingSeconds = Math.max(1, Math.floor((effectiveDeadline.getTime() - now.getTime()) / 1000));

    const sesiSheet = getSheet_(SHEETS.SESI_UJIAN.name);
    syncSheetHeaders_(sesiSheet, SHEETS.SESI_UJIAN.headers);
    appendRowByHeaders_(SHEETS.SESI_UJIAN.name, SHEETS.SESI_UJIAN.headers, {
      sesiId: sesiId,
      ujianId: String(exam.ujianId).trim(),
      username: String(user.username).trim(),
      nisn: String(user.nisn || user.username).trim(),
      namaSiswa: String(user.nama).trim(),
      kelas: String(studentKelas || user.kelas || '').trim(),
      waktuMulai: now,
      waktuSelesai: '',
      status: 'SEDANG_MENGERJAKAN',
      urutanSoalJson: JSON.stringify(orderedIds),
      petaOpsiJson: JSON.stringify(optionMap),
      jawabanJson: JSON.stringify({}),
      skorEssayJson: JSON.stringify({}),
      skorPG: 0,
      skorEssay: 0,
      totalSkor: 0,
      nilaiAkhir: 0,
      jumlahBenar: 0,
      jumlahSalah: 0,
      jumlahKosong: allQuestions.length,
      pelanggaran: 0,
      penaltiSampaiAt: '',
      updatedAt: now
    });
    SpreadsheetApp.flush();

    return {
      ok: true,
      examData: buildClientExamPayload_(exam, sesiId, orderedIds, questionMap, optionMap, {}, remainingSeconds, effectiveDeadline, 0, 0)
    };
  } catch (err) {
    return { ok: false, error: 'Gagal memulai ujian: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function saveExamProgress(token, sesiId, answersMap, violationDelta, ujianId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['siswa']);
    let attempt = findAttemptById_(sesiId);
    if (!attempt && ujianId) {
      attempt = findStudentAttempt_(ujianId, sess.username);
    }
    if (!attempt || !isSameUsername_(attempt.username, sess.username)) {
      return { ok: false, error: 'Sesi ujian tidak ditemukan.' };
    }
    if (String(attempt.status) === 'SELESAI') {
      return { ok: false, alreadyFinished: true, error: 'Ujian ini sudah dikumpulkan.' };
    }

    const exam = findExamById_(attempt.ujianId);
    const endAt = exam ? parseSheetDate_(exam.tanggalSelesai) : null;
    const now = new Date();
    const startedAt = parseSheetDate_(attempt.waktuMulai) || now;
    const durasiMenit = exam ? (Number(exam.durasiMenit) || 60) : 60;
    const penaltySeconds = exam ? resolveExamPenaltySeconds_(exam) : 0;
    const penaltyType = exam ? normalizePenaltyType_(exam.jenisPenaltiPelanggaran) : 'KUNCI_LAYAR';
    const vDeltaNum = Math.max(0, Number(violationDelta) || 0);
    const newViolations = (Number(attempt.pelanggaran) || 0) + vDeltaNum;
    const deductionSec = (penaltySeconds > 0 && (penaltyType === 'POTONG_WAKTU' || penaltyType === 'KEDUANYA'))
      ? (newViolations * penaltySeconds)
      : 0;
    const effectiveDeadline = computeEffectiveDeadline_(startedAt, durasiMenit, endAt, deductionSec);

    // Backend memeriksa tanggal selesai ujian dan batas durasi sesi (plus toleransi jaringan kecil)
    if (now.getTime() > effectiveDeadline.getTime() + (APP_CONFIG.submitGraceSeconds * 1000)) {
      return { ok: false, timeExpired: true, error: 'Batas waktu ujian di server sudah berakhir.' };
    }

    const currentAnswers = safeJsonParse_(attempt.jawabanJson, {});
    if (answersMap && typeof answersMap === 'object') {
      Object.keys(answersMap).forEach(function(k) {
        const val = answersMap[k];
        if (val === null || val === undefined || String(val).trim() === '') {
          delete currentAnswers[k];
        } else {
          currentAnswers[k] = String(val);
        }
      });
    }

    const sheet = getSheet_(SHEETS.SESI_UJIAN.name);
    if (vDeltaNum > 0) {
      syncSheetHeaders_(sheet, SHEETS.SESI_UJIAN.headers);
    }
    const colMap = getSheetHeaderMap_(sheet, SHEETS.SESI_UJIAN.headers);

    let penaltyLockSeconds = 0;
    if (penaltySeconds > 0 && (penaltyType === 'KUNCI_LAYAR' || penaltyType === 'KEDUANYA')) {
      let lockUntil = parseSheetDate_(attempt.penaltiSampaiAt);
      if (vDeltaNum > 0) {
        const baseMs = (lockUntil && lockUntil.getTime() > now.getTime()) ? lockUntil.getTime() : now.getTime();
        lockUntil = new Date(baseMs + (vDeltaNum * penaltySeconds * 1000));
        if (colMap.penaltiSampaiAt) {
          sheet.getRange(attempt._rowIndex, colMap.penaltiSampaiAt).setValue(lockUntil);
        }
      }
      if (lockUntil && lockUntil.getTime() > now.getTime()) {
        penaltyLockSeconds = Math.ceil((lockUntil.getTime() - now.getTime()) / 1000);
      }
    }

    sheet.getRange(attempt._rowIndex, colMap.jawabanJson).setValue(JSON.stringify(currentAnswers));
    sheet.getRange(attempt._rowIndex, colMap.pelanggaran).setValue(newViolations);
    sheet.getRange(attempt._rowIndex, colMap.updatedAt).setValue(now);
    if (vDeltaNum > 0) {
      SpreadsheetApp.flush();
    }

    const remainingSeconds = Math.max(0, Math.floor((effectiveDeadline.getTime() - now.getTime()) / 1000));
    if (vDeltaNum > 0 && deductionSec > 0 && remainingSeconds <= 0) {
      return { ok: false, timeExpired: true, pelanggaran: newViolations, remainingSeconds: 0, error: 'Sisa waktu ujian habis akibat penalti pelanggaran.' };
    }

    return {
      ok: true,
      savedAt: now.toISOString(),
      pelanggaran: newViolations,
      remainingSeconds: remainingSeconds,
      penaltyLockSeconds: penaltyLockSeconds
    };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function submitExam(token, sesiId, finalAnswersMap, violationDelta, ujianId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['siswa']);
    let attempt = findAttemptById_(sesiId);
    if (!attempt && ujianId) {
      attempt = findStudentAttempt_(ujianId, sess.username);
    }
    if (!attempt || !isSameUsername_(attempt.username, sess.username)) {
      return { ok: false, error: 'Sesi ujian tidak ditemukan.' };
    }

    const exam = findExamById_(attempt.ujianId);
    const allQuestions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
      .filter(function(q) { return String(q.ujianId || '').trim() === String(attempt.ujianId || '').trim(); });

    if (String(attempt.status) === 'SELESAI') {
      return {
        ok: true,
        summary: {
          skorPG: Number(attempt.skorPG || 0),
          skorEssay: Number(attempt.skorEssay || 0),
          totalSkor: Number(attempt.totalSkor || 0),
          nilaiAkhir: Number(attempt.nilaiAkhir || 0),
          jumlahBenar: Number(attempt.jumlahBenar || 0),
          jumlahSalah: Number(attempt.jumlahSalah || 0),
          jumlahKosong: Number(attempt.jumlahKosong || 0),
          hasEssay: allQuestions.some(function(q) { return String(q.tipe).toUpperCase() === 'ESSAY'; })
        }
      };
    }

    const endAt = exam ? parseSheetDate_(exam.tanggalSelesai) : null;
    const now = new Date();
    const startedAt = parseSheetDate_(attempt.waktuMulai) || now;
    const durasiMenit = exam ? (Number(exam.durasiMenit) || 60) : 60;
    const penaltySeconds = exam ? resolveExamPenaltySeconds_(exam) : 0;
    const penaltyType = exam ? normalizePenaltyType_(exam.jenisPenaltiPelanggaran) : 'KUNCI_LAYAR';
    const totalViolations = (Number(attempt.pelanggaran) || 0) + Math.max(0, Number(violationDelta) || 0);
    const deductionSec = (penaltySeconds > 0 && (penaltyType === 'POTONG_WAKTU' || penaltyType === 'KEDUANYA'))
      ? (totalViolations * penaltySeconds)
      : 0;
    const effectiveDeadline = computeEffectiveDeadline_(startedAt, durasiMenit, endAt, deductionSec);
    const isPastServerEnd = now.getTime() > effectiveDeadline.getTime() + (APP_CONFIG.submitGraceSeconds * 1000);

    // Jika melewati batas server, gunakan jawaban terakhir yang sudah tersimpan valid sebelum deadline
    const answersToGrade = isPastServerEnd ? {} : (finalAnswersMap || {});
    const summary = finalizeAttempt_(attempt, exam, allQuestions, answersToGrade, Number(violationDelta) || 0, isPastServerEnd);

    return { ok: true, summary: summary, lateRejectedNewAnswers: isPastServerEnd };
  } catch (err) {
    return { ok: false, error: 'Gagal mengumpulkan ujian: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function finalizeAttempt_(attempt, exam, allQuestions, finalAnswersMap, violationDelta, isAutoClosed) {
  const mergedAnswers = safeJsonParse_(attempt.jawabanJson, {});
  if (finalAnswersMap && typeof finalAnswersMap === 'object') {
    Object.keys(finalAnswersMap).forEach(function(k) {
      const val = finalAnswersMap[k];
      if (val === null || val === undefined || String(val).trim() === '') {
        delete mergedAnswers[k];
      } else {
        mergedAnswers[k] = String(val);
      }
    });
  }

  let skorPG = 0;
  let totalBobotPG = 0;
  let totalBobotEssay = 0;
  let jumlahBenar = 0;
  let jumlahSalah = 0;
  let jumlahKosong = 0;
  let hasEssay = false;

    allQuestions.forEach(function(q) {
      const qId = String(q.soalId || ('ROW-' + q._rowIndex)).trim();
      const tipe = String(q.tipe || 'PG').trim().toUpperCase();
      const bobot = Number(q.bobot) > 0 ? Number(q.bobot) : 1;
      const ans = mergedAnswers[qId];

      if (tipe === 'ESSAY') {
        hasEssay = true;
        totalBobotEssay += bobot;
        if (!ans || String(ans).trim() === '') jumlahKosong++;
        return;
      }

      totalBobotPG += bobot;
      const cleanAns = ans ? String(ans).trim().toUpperCase() : '';
      const kunci = normalizeAnswerKey_(q.kunci);

      if (!cleanAns) {
        jumlahKosong++;
      } else if (kunci && cleanAns === kunci) {
        jumlahBenar++;
        skorPG += bobot;
      } else {
        jumlahSalah++;
      }
    });

  const totalBobotAll = totalBobotPG + totalBobotEssay;
  const nilaiAkhir = totalBobotAll > 0 ? Math.round((skorPG / totalBobotAll) * 10000) / 100 : 0;
  const now = new Date();
  const newViolations = (Number(attempt.pelanggaran) || 0) + (Number(violationDelta) || 0);

  const sheet = getSheet_(SHEETS.SESI_UJIAN.name);
  const colMap = getSheetHeaderMap_(sheet, SHEETS.SESI_UJIAN.headers);

  sheet.getRange(attempt._rowIndex, colMap.waktuSelesai).setValue(now);
  sheet.getRange(attempt._rowIndex, colMap.status).setValue('SELESAI');
  sheet.getRange(attempt._rowIndex, colMap.jawabanJson).setValue(JSON.stringify(mergedAnswers));
  sheet.getRange(attempt._rowIndex, colMap.skorPG).setValue(skorPG);
  sheet.getRange(attempt._rowIndex, colMap.skorEssay).setValue(0);
  sheet.getRange(attempt._rowIndex, colMap.totalSkor).setValue(skorPG);
  sheet.getRange(attempt._rowIndex, colMap.nilaiAkhir).setValue(nilaiAkhir);
  sheet.getRange(attempt._rowIndex, colMap.jumlahBenar).setValue(jumlahBenar);
  sheet.getRange(attempt._rowIndex, colMap.jumlahSalah).setValue(jumlahSalah);
  sheet.getRange(attempt._rowIndex, colMap.jumlahKosong).setValue(jumlahKosong);
  sheet.getRange(attempt._rowIndex, colMap.pelanggaran).setValue(newViolations);
  sheet.getRange(attempt._rowIndex, colMap.updatedAt).setValue(now);
  SpreadsheetApp.flush();

  return {
    skorPG: skorPG,
    totalBobotPG: totalBobotPG,
    skorEssay: 0,
    totalSkor: skorPG,
    nilaiAkhir: nilaiAkhir,
    jumlahBenar: jumlahBenar,
    jumlahSalah: jumlahSalah,
    jumlahKosong: jumlahKosong,
    hasEssay: hasEssay,
    autoClosed: Boolean(isAutoClosed)
  };
}

function buildClientExamPayload_(exam, sesiId, orderedIds, questionMap, optionMap, savedAnswers, remainingSeconds, effectiveDeadline, savedViolations, penaltyLockSeconds) {
  const questions = [];
  orderedIds.forEach(function(id, idx) {
    const q = questionMap[String(id)];
    if (!q) return;

    const tipe = String(q.tipe || 'PG').trim().toUpperCase();
    const item = {
      nomor: idx + 1,
      soalId: String(q.soalId),
      tipe: tipe,
      pertanyaan: String(q.pertanyaan || ''),
      bobot: Number(q.bobot) > 0 ? Number(q.bobot) : 1,
      gambarUrl: String(q.gambarUrl || '').trim(),
      options: []
    };

    if (tipe === 'PG') {
      const orderLetters = optionMap[String(q.soalId)] || ['A', 'B', 'C', 'D', 'E'];
      const displayLetters = ['A', 'B', 'C', 'D', 'E'];
      orderLetters.forEach(function(origKey, optIdx) {
        const text = q['opsi' + origKey];
        if (text !== null && text !== undefined && String(text).trim() !== '') {
          item.options.push({
            displayKey: displayLetters[optIdx] || origKey,
            origKey: origKey,
            text: String(text)
          });
        }
      });
    }

    questions.push(item);
  });

  return {
    sesiId: String(sesiId),
    ujianId: String(exam.ujianId),
    judul: String(exam.judul || exam.ujianId),
    jenis: String(exam.jenis || ''),
    mapel: String(exam.mapel || ''),
    kelas: String(exam.kelas || ''),
    durasiMenit: Number(exam.durasiMenit) || 60,
    remainingSeconds: remainingSeconds,
    deadlineIso: effectiveDeadline.toISOString(),
    questions: questions,
    savedAnswers: savedAnswers || {},
    savedViolations: Number(savedViolations || 0),
    penaltiPelanggaranMenit: Math.max(0, Number(exam.penaltiPelanggaranMenit) || 0),
    penaltiPelanggaranDetik: resolveExamPenaltySeconds_(exam),
    jenisPenaltiPelanggaran: normalizePenaltyType_(exam.jenisPenaltiPelanggaran),
    penaltyLockSeconds: Math.max(0, Number(penaltyLockSeconds) || 0)
  };
}

// ============================================================================
// GURU, KEPALA SEKOLAH & ADMIN ENDPOINTS
// ============================================================================

function getExamQuestionsForStaff(token, ujianId) {
  try {
    requireSession_(token, ['admin', 'guru']);
    const exam = findExamById_(ujianId);
    if (!exam) return { ok: false, error: 'Ujian tidak ditemukan.' };

    const questions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
      .filter(function(q) { return String(q.ujianId || '').trim() === String(ujianId).trim(); })
      .sort(function(a, b) { return (Number(a.urutan) || 0) - (Number(b.urutan) || 0); })
      .map(function(q) {
        return {
          soalId: String(q.soalId || ('ROW-' + q._rowIndex)).trim(),
          ujianId: String(q.ujianId || '').trim(),
          tipe: String(q.tipe || 'PG').trim().toUpperCase(),
          pertanyaan: String(q.pertanyaan || ''),
          opsiA: String(q.opsiA || ''),
          opsiB: String(q.opsiB || ''),
          opsiC: String(q.opsiC || ''),
          opsiD: String(q.opsiD || ''),
          opsiE: String(q.opsiE || ''),
          kunci: normalizeAnswerKey_(q.kunci),
          bobot: Number(q.bobot) || 1,
          gambarUrl: String(q.gambarUrl || '').trim(),
          urutan: Number(q.urutan) || 0
        };
      });

    return { ok: true, exam: serializeExamForStaff_(exam), questions: questions };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function saveExam(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin', 'guru']);
    if (!payload || !payload.ujianId) {
      return { ok: false, error: 'ujianId wajib diisi.' };
    }

    const ujianId = String(payload.ujianId).trim();
    const startDate = payload.tanggalMulai ? new Date(payload.tanggalMulai) : new Date();
    const endDate = payload.tanggalSelesai ? new Date(payload.tanggalSelesai) : new Date(Date.now() + 7 * 86400000);

    const existing = findExamById_(ujianId);
    const modeToken = normalizeTokenMode_(payload.modeToken || (existing ? existing.modeToken : 'MANUAL'));
    const intervalTokenMenit = Number(payload.intervalTokenMenit) > 0
      ? Number(payload.intervalTokenMenit)
      : (existing && Number(existing.intervalTokenMenit) > 0 ? Number(existing.intervalTokenMenit) : 15);

    let finalToken = String(payload.token || '').trim().toUpperCase();
    if (!finalToken && modeToken === 'OTOMATIS') {
      finalToken = generateRandomToken_(6);
    }

    const prevToken = existing ? String(existing.token || '').trim().toUpperCase() : '';
    const tokenChanged = !existing || finalToken !== prevToken;

    const ujianSheet = getSheet_(SHEETS.UJIAN.name);
    syncSheetHeaders_(ujianSheet, SHEETS.UJIAN.headers);

    const penaltySec = payload.penaltiPelanggaranDetik !== undefined
      ? Math.max(0, Math.round(Number(payload.penaltiPelanggaranDetik) || 0))
      : Math.max(0, Math.round((Number(payload.penaltiPelanggaranMenit) || 0) * 60));

    const rowObj = {
      ujianId: ujianId,
      judul: String(payload.judul || ujianId).trim(),
      jenis: String(payload.jenis || 'SAS').trim().toUpperCase(),
      mapel: String(payload.mapel || '').trim(),
      kelas: String(payload.kelas || 'SEMUA').trim(),
      durasiMenit: Number(payload.durasiMenit) || 90,
      tanggalMulai: startDate,
      tanggalSelesai: endDate,
      status: String(payload.status || 'DRAFT').trim().toUpperCase(),
      token: finalToken,
      modeToken: modeToken,
      intervalTokenMenit: intervalTokenMenit,
      tokenUpdatedAt: tokenChanged ? new Date() : (existing.tokenUpdatedAt || new Date()),
      acakSoal: normalizeYesNo_(payload.acakSoal || 'YA'),
      acakOpsi: normalizeYesNo_(payload.acakOpsi || 'YA'),
      guruPengampu: String(payload.guruPengampu || '').trim(),
      keterangan: String(payload.keterangan || '').trim(),
      penaltiPelanggaranMenit: Math.round((penaltySec / 60) * 100) / 100,
      penaltiPelanggaranDetik: penaltySec,
      jenisPenaltiPelanggaran: normalizePenaltyType_(payload.jenisPenaltiPelanggaran)
    };

    if (existing) {
      updateRowByHeaders_(SHEETS.UJIAN.name, SHEETS.UJIAN.headers, existing._rowIndex, rowObj);
    } else {
      appendRowByHeaders_(SHEETS.UJIAN.name, SHEETS.UJIAN.headers, rowObj);
    }

    return { ok: true, message: 'Data ujian "' + ujianId + '" berhasil disimpan.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Merilis token ujian secara manual (token kustom/acak) maupun mengubah mode rilis otomatis.
 */
function releaseExamToken(token, ujianId, options) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin', 'guru']);
    const exam = findExamById_(ujianId);
    if (!exam) return { ok: false, error: 'Data ujian tidak ditemukan.' };

    const opts = options || {};
    const sheet = getSheet_(SHEETS.UJIAN.name);
    syncSheetHeaders_(sheet, SHEETS.UJIAN.headers);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.UJIAN.headers);

    const now = new Date();
    const nextMode = opts.modeToken ? normalizeTokenMode_(opts.modeToken) : normalizeTokenMode_(exam.modeToken);
    const nextInterval = Number(opts.intervalTokenMenit) > 0
      ? Number(opts.intervalTokenMenit)
      : (Number(exam.intervalTokenMenit) > 0 ? Number(exam.intervalTokenMenit) : 15);

    let nextToken = String(exam.token || '').trim().toUpperCase();
    let tokenReleased = false;

    if (opts.releaseAction === 'AUTO_RANDOM') {
      nextToken = generateRandomToken_(6);
      tokenReleased = true;
    } else if (opts.releaseAction === 'MANUAL') {
      const custom = String(opts.customToken || '').trim().toUpperCase();
      if (!custom || custom.length < 4) {
        return { ok: false, error: 'Token manual minimal 4 karakter.' };
      }
      nextToken = custom;
      tokenReleased = true;
    } else if (!nextToken) {
      nextToken = generateRandomToken_(6);
      tokenReleased = true;
    }

    if (colMap.token) {
      sheet.getRange(exam._rowIndex, colMap.token).setNumberFormat('@').setValue(nextToken);
    }
    if (colMap.modeToken) {
      sheet.getRange(exam._rowIndex, colMap.modeToken).setValue(nextMode);
    }
    if (colMap.intervalTokenMenit) {
      sheet.getRange(exam._rowIndex, colMap.intervalTokenMenit).setValue(nextInterval);
    }
    if (tokenReleased && colMap.tokenUpdatedAt) {
      sheet.getRange(exam._rowIndex, colMap.tokenUpdatedAt).setValue(now);
    }
    SpreadsheetApp.flush();

    return {
      ok: true,
      token: nextToken,
      modeToken: nextMode,
      intervalTokenMenit: nextInterval,
      tokenUpdatedAt: (tokenReleased ? now : (parseSheetDate_(exam.tokenUpdatedAt) || now)).toISOString(),
      message: tokenReleased
        ? ('Token baru "' + nextToken + '" berhasil dirilis (' + nextMode + ').')
        : ('Pengaturan mode token (' + nextMode + ') berhasil disimpan.')
    };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function saveQuestion(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin', 'guru']);
    if (!payload || !payload.ujianId || !payload.pertanyaan) {
      return { ok: false, error: 'ujianId dan pertanyaan wajib diisi.' };
    }

    const ujianId = String(payload.ujianId).trim();
    const soalId = payload.soalId ? String(payload.soalId).trim() : ('SOAL-' + Utilities.getUuid().slice(0, 8).toUpperCase());
    const tipe = String(payload.tipe || 'PG').trim().toUpperCase();

    const rowObj = {
      soalId: soalId,
      ujianId: ujianId,
      tipe: tipe,
      pertanyaan: String(payload.pertanyaan),
      opsiA: tipe === 'PG' ? String(payload.opsiA || '') : '',
      opsiB: tipe === 'PG' ? String(payload.opsiB || '') : '',
      opsiC: tipe === 'PG' ? String(payload.opsiC || '') : '',
      opsiD: tipe === 'PG' ? String(payload.opsiD || '') : '',
      opsiE: tipe === 'PG' ? String(payload.opsiE || '') : '',
      kunci: tipe === 'PG' ? String(payload.kunci || '').trim().toUpperCase() : '',
      bobot: Number(payload.bobot) > 0 ? Number(payload.bobot) : 1,
      gambarUrl: String(payload.gambarUrl || '').trim(),
      urutan: Number(payload.urutan) || 1
    };

    const allQuestions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers);
    const existing = allQuestions.find(function(q) {
      return String(q.ujianId) === ujianId && String(q.soalId) === soalId;
    });

    if (existing) {
      updateRowByHeaders_(SHEETS.SOAL.name, SHEETS.SOAL.headers, existing._rowIndex, rowObj);
    } else {
      appendRowByHeaders_(SHEETS.SOAL.name, SHEETS.SOAL.headers, rowObj);
    }

    return { ok: true, soalId: soalId, message: 'Soal berhasil disimpan.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function deleteQuestion(token, ujianId, soalId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin', 'guru']);
    const allQuestions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers);
    const target = allQuestions.find(function(q) {
      return String(q.ujianId) === String(ujianId) && String(q.soalId) === String(soalId);
    });
    if (!target) return { ok: false, error: 'Soal tidak ditemukan.' };
    getSheet_(SHEETS.SOAL.name).deleteRow(target._rowIndex);
    return { ok: true, message: 'Soal berhasil dihapus.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function importQuestionsBatch(token, ujianId, questions, mode) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    requireSession_(token, ['admin', 'guru']);
    const targetUjianId = String(ujianId || '').trim();
    if (!targetUjianId) return { ok: false, error: 'ujianId tidak valid.' };
    const exam = findExamById_(targetUjianId);
    if (!exam) return { ok: false, error: 'Data ujian tidak ditemukan.' };
    if (!Array.isArray(questions) || !questions.length) {
      return { ok: false, error: 'Daftar soal kosong atau tidak terbaca.' };
    }

    const importMode = String(mode || 'MERGE').trim().toUpperCase() === 'REPLACE' ? 'REPLACE' : 'MERGE';
    const sheet = getSheet_(SHEETS.SOAL.name);
    syncSheetHeaders_(sheet, SHEETS.SOAL.headers);
    const headers = getActualHeaders_(sheet, SHEETS.SOAL.headers);
    const colMap = getHeaderMap_(headers);

    if (importMode === 'REPLACE') {
      const existingRows = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
        .filter(function(q) { return String(q.ujianId || '').trim() === targetUjianId; })
        .sort(function(a, b) { return b._rowIndex - a._rowIndex; });
      existingRows.forEach(function(r) {
        sheet.deleteRow(r._rowIndex);
      });
    }

    const currentExamQuestions = importMode === 'REPLACE'
      ? []
      : readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
          .filter(function(q) { return String(q.ujianId || '').trim() === targetUjianId; });

    const existingById = {};
    const usedIds = {};
    let maxUrutan = 0;
    currentExamQuestions.forEach(function(q) {
      const sid = String(q.soalId || '').trim();
      if (sid) {
        existingById[sid] = q;
        usedIds[sid] = true;
      }
      const ur = Number(q.urutan) || 0;
      if (ur > maxUrutan) maxUrutan = ur;
    });

    const rowsToAppend = [];
    let updatedCount = 0;
    let skippedCount = 0;

    questions.forEach(function(item, idx) {
      const pertanyaan = String(item && item.pertanyaan !== undefined ? item.pertanyaan : '').trim();
      if (!pertanyaan) {
        skippedCount++;
        return;
      }

      const rawTipe = String((item && item.tipe) || 'PG').trim().toUpperCase();
      const tipe = (rawTipe === 'ESSAY' || rawTipe === 'URAIAN' || rawTipe === 'ISIAN') ? 'ESSAY' : 'PG';
      const urutanNum = Number(item.urutan);
      const urutan = (isFinite(urutanNum) && urutanNum > 0) ? Math.round(urutanNum) : (maxUrutan + idx + 1);
      const bobotNum = Number(item.bobot);
      const bobot = (isFinite(bobotNum) && bobotNum > 0) ? bobotNum : 1;

      let soalId = String((item && item.soalId) || '').trim();
      if (!soalId) {
        const candidateNum = importMode === 'REPLACE' ? urutan : (maxUrutan + rowsToAppend.length + 1);
        const candidate = 'S-' + (candidateNum < 10 ? '0' + candidateNum : String(candidateNum));
        soalId = !usedIds[candidate]
          ? candidate
          : ('SOAL-' + Utilities.getUuid().slice(0, 8).toUpperCase());
      }

      const rowObj = {
        soalId: soalId,
        ujianId: targetUjianId,
        tipe: tipe,
        pertanyaan: pertanyaan,
        opsiA: tipe === 'PG' ? String(item.opsiA || '') : '',
        opsiB: tipe === 'PG' ? String(item.opsiB || '') : '',
        opsiC: tipe === 'PG' ? String(item.opsiC || '') : '',
        opsiD: tipe === 'PG' ? String(item.opsiD || '') : '',
        opsiE: tipe === 'PG' ? String(item.opsiE || '') : '',
        kunci: tipe === 'PG' ? normalizeAnswerKey_(item.kunci) : '',
        bobot: bobot,
        gambarUrl: String(item.gambarUrl || '').trim(),
        urutan: urutan
      };

      const existing = importMode === 'MERGE' ? existingById[soalId] : null;
      if (existing) {
        updateRowByHeaders_(SHEETS.SOAL.name, SHEETS.SOAL.headers, existing._rowIndex, rowObj);
        updatedCount++;
      } else {
        usedIds[soalId] = true;
        const rowArr = headers.map(function(h) {
          return (h && rowObj[h] !== undefined) ? rowObj[h] : '';
        });
        rowsToAppend.push(rowArr);
      }
    });

    if (rowsToAppend.length) {
      const startRow = sheet.getLastRow() + 1;
      ['soalId', 'ujianId', 'kunci'].forEach(function(colName) {
        if (colMap[colName]) {
          sheet.getRange(startRow, colMap[colName], rowsToAppend.length, 1).setNumberFormat('@');
        }
      });
      sheet.getRange(startRow, 1, rowsToAppend.length, headers.length).setValues(rowsToAppend);
    }

    SpreadsheetApp.flush();
    return {
      ok: true,
      addedCount: rowsToAppend.length,
      updatedCount: updatedCount,
      skippedCount: skippedCount,
      message: 'Impor selesai: ' + rowsToAppend.length + ' soal ditambahkan, ' + updatedCount + ' diperbarui' +
        (skippedCount ? (', ' + skippedCount + ' baris dilewati') : '') + '.'
    };
  } catch (err) {
    return { ok: false, error: 'Gagal impor soal: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function getExamResults(token, ujianId, kelasFilter) {
  try {
    requireSession_(token, ['admin', 'guru', 'kepala']);
    const exam = findExamById_(ujianId);
    if (!exam) return { ok: false, error: 'Ujian tidak ditemukan.' };

    const questions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
      .filter(function(q) { return String(q.ujianId) === String(ujianId); });
    const hasEssay = questions.some(function(q) { return String(q.tipe).toUpperCase() === 'ESSAY'; });

    const sessions = readSheetObjects_(SHEETS.SESI_UJIAN.name, SHEETS.SESI_UJIAN.headers)
      .filter(function(s) {
        if (String(s.ujianId || '').trim() !== String(ujianId || '').trim()) return false;
        if (kelasFilter && kelasFilter !== 'SEMUA' && String(s.kelas || '').trim().toLowerCase() !== String(kelasFilter).trim().toLowerCase()) return false;
        return true;
      })
      .map(function(s) {
        return {
          sesiId: String(s.sesiId),
          ujianId: String(s.ujianId),
          username: String(s.username),
          nisn: String(s.nisn),
          namaSiswa: String(s.namaSiswa),
          kelas: String(s.kelas),
          waktuMulai: formatDateIso_(s.waktuMulai),
          waktuSelesai: formatDateIso_(s.waktuSelesai),
          status: String(s.status),
          skorPG: Number(s.skorPG || 0),
          skorEssay: Number(s.skorEssay || 0),
          totalSkor: Number(s.totalSkor || 0),
          nilaiAkhir: Number(s.nilaiAkhir || 0),
          jumlahBenar: Number(s.jumlahBenar || 0),
          jumlahSalah: Number(s.jumlahSalah || 0),
          jumlahKosong: Number(s.jumlahKosong || 0),
          pelanggaran: Number(s.pelanggaran || 0)
        };
      });

    const finishedScores = sessions
      .filter(function(s) { return s.status === 'SELESAI'; })
      .map(function(s) { return s.nilaiAkhir; });

    const avg = finishedScores.length
      ? Math.round((finishedScores.reduce(function(a, b) { return a + b; }, 0) / finishedScores.length) * 100) / 100
      : 0;

    return {
      ok: true,
      exam: serializeExamForStaff_(exam),
      hasEssay: hasEssay,
      summary: {
        totalPeserta: sessions.length,
        selesai: finishedScores.length,
        sedangMengerjakan: sessions.filter(function(s) { return s.status === 'SEDANG_MENGERJAKAN'; }).length,
        rataRata: avg,
        tertinggi: finishedScores.length ? Math.max.apply(null, finishedScores) : 0,
        terendah: finishedScores.length ? Math.min.apply(null, finishedScores) : 0
      },
      results: sessions
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function generateRekapPdf(token, ujianId, kelasFilter, paperSize, orientation) {
  try {
    const res = getExamResults(token, ujianId, kelasFilter);
    if (!res || !res.ok) return res || { ok: false, error: 'Gagal memuat hasil ujian.' };

    const size = String(paperSize || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4';
    const orient = String(orientation || 'portrait').toLowerCase() === 'landscape' ? 'landscape' : 'portrait';
    const pageCssSize = size === 'F4'
      ? (orient === 'landscape' ? '330mm 215mm' : '215mm 330mm')
      : ('A4 ' + orient);

    const esc = function(v) {
      return String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };

    const rowsHtml = res.results.length
      ? res.results.map(function(r, idx) {
          return '<tr>' +
            '<td style="text-align:center;">' + (idx + 1) + '</td>' +
            '<td>' + esc(r.nisn) + '</td>' +
            '<td>' + esc(r.namaSiswa) + '</td>' +
            '<td style="text-align:center;">' + esc(r.kelas) + '</td>' +
            '<td style="text-align:center;">' + esc(r.status) + '</td>' +
            '<td style="text-align:center;">' + r.jumlahBenar + ' / ' + r.jumlahSalah + ' / ' + r.jumlahKosong + '</td>' +
            '<td style="text-align:center;">' + r.skorPG + '</td>' +
            '<td style="text-align:center;">' + r.skorEssay + '</td>' +
            '<td style="text-align:center;font-weight:bold;">' + r.nilaiAkhir + '</td>' +
            '<td style="text-align:center;' + (r.pelanggaran > 0 ? 'color:#b91c1c;font-weight:bold;' : '') + '">' + r.pelanggaran + '</td>' +
          '</tr>';
        }).join('')
      : '<tr><td colspan="10" style="text-align:center;padding:12px;">Belum ada data peserta ujian.</td></tr>';

    const nowStr = formatLocalDateTime_(new Date());
    const kelasLabel = (!kelasFilter || kelasFilter === 'SEMUA') ? 'Semua Kelas' : kelasFilter;

    const html =
      '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
      '<style>' +
        '@page { size: ' + pageCssSize + '; margin: 14mm 12mm; }' +
        'body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #111827; }' +
        '.kop { width: 100%; border-bottom: 3px double #111827; padding-bottom: 8px; margin-bottom: 12px; }' +
        '.kop td { border: none; padding: 2px 4px; }' +
        '.meta { width: 100%; margin-bottom: 10px; font-size: 9.5pt; }' +
        '.meta td { border: none; padding: 2px 4px; }' +
        '.rekap { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 9.5pt; }' +
        '.rekap th, .rekap td { border: 1px solid #334155; padding: 5px 6px; }' +
        '.rekap th { background-color: #e2e8f0; text-align: center; font-weight: bold; }' +
        '.ttd { width: 100%; margin-top: 26px; font-size: 10pt; }' +
        '.ttd td { border: none; width: 50%; text-align: center; vertical-align: top; }' +
      '</style></head><body>' +
      '<table class="kop"><tr>' +
        '<td style="text-align:center;">' +
          '<div style="font-size:11pt;font-weight:bold;">PEMERINTAH KABUPATEN MUSI BANYUASIN</div>' +
          '<div style="font-size:14pt;font-weight:bold;">SMP NEGERI 4 JIRAK JAYA</div>' +
          '<div style="font-size:9.5pt;">REKAPITULASI HASIL &amp; NILAI UJIAN CBT (' + esc(res.exam.jenis || 'CBT') + ')</div>' +
        '</td>' +
      '</tr></table>' +
      '<table class="meta">' +
        '<tr><td style="width:18%;"><strong>Kode / Judul</strong></td><td style="width:37%;">: ' + esc(res.exam.ujianId) + ' - ' + esc(res.exam.judul) + '</td>' +
            '<td style="width:18%;"><strong>Filter Kelas</strong></td><td style="width:27%;">: ' + esc(kelasLabel) + '</td></tr>' +
        '<tr><td><strong>Mata Pelajaran</strong></td><td>: ' + esc(res.exam.mapel) + '</td>' +
            '<td><strong>Tanggal Cetak</strong></td><td>: ' + esc(nowStr) + ' (' + size + ')</td></tr>' +
        '<tr><td><strong>Guru Pengampu</strong></td><td>: ' + esc(res.exam.guruPengampu || '-') + '</td>' +
            '<td><strong>Statistik</strong></td><td>: Peserta ' + res.summary.totalPeserta + ' | Selesai ' + res.summary.selesai + ' | Rata-rata ' + res.summary.rataRata + '</td></tr>' +
      '</table>' +
      '<table class="rekap">' +
        '<thead><tr>' +
          '<th style="width:5%;">No</th><th>NISN</th><th>Nama Siswa</th><th>Kelas</th><th>Status</th>' +
          '<th>B / S / K</th><th>Skor PG</th><th>Skor Essay</th><th>Nilai Akhir</th><th>Pelanggaran</th>' +
        '</tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
      '</table>' +
      '<table class="ttd"><tr>' +
        '<td>Mengetahui,<br>Kepala Sekolah<br><br><br><br>___________________________</td>' +
        '<td>Jirak Jaya, ' + esc(nowStr.split(' ')[0]) + '<br>Guru Mata Pelajaran<br><br><br><br>' + esc(res.exam.guruPengampu || '___________________________') + '</td>' +
      '</tr></table>' +
      '</body></html>';

    const fileName = 'rekap_nilai_' + String(res.exam.ujianId).replace(/[^A-Za-z0-9_-]/g, '_') + '_' + size + '.pdf';
    const pdfBlob = Utilities.newBlob(html, 'text/html', fileName).getAs('application/pdf');
    return {
      ok: true,
      fileName: fileName,
      base64: Utilities.base64Encode(pdfBlob.getBytes())
    };
  } catch (err) {
    return { ok: false, error: 'Gagal membuat PDF: ' + err.message };
  }
}

function getAttemptDetailForGrading(token, sesiId) {
  try {
    requireSession_(token, ['admin', 'guru']);
    const attempt = findAttemptById_(sesiId);
    if (!attempt) return { ok: false, error: 'Sesi peserta tidak ditemukan.' };

    const exam = findExamById_(attempt.ujianId);
    const questions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
      .filter(function(q) { return String(q.ujianId || '').trim() === String(attempt.ujianId || '').trim(); })
      .sort(function(a, b) { return (Number(a.urutan) || 0) - (Number(b.urutan) || 0); });

    const answers = safeJsonParse_(attempt.jawabanJson, {});
    const essayScores = safeJsonParse_(attempt.skorEssayJson, {});

    const items = questions.map(function(q) {
      const id = String(q.soalId || ('ROW-' + q._rowIndex)).trim();
      const tipe = String(q.tipe || 'PG').trim().toUpperCase();
      return {
        soalId: id,
        urutan: Number(q.urutan) || 0,
        tipe: tipe,
        pertanyaan: String(q.pertanyaan || ''),
        kunci: normalizeAnswerKey_(q.kunci),
        bobot: Number(q.bobot) > 0 ? Number(q.bobot) : 1,
        jawabanSiswa: answers[id] ? String(answers[id]) : '',
        skorEssay: essayScores[id] !== undefined ? Number(essayScores[id]) : 0
      };
    });

    return {
      ok: true,
      exam: exam ? serializeExamForStaff_(exam) : {
        ujianId: String(attempt.ujianId || ''),
        judul: String(attempt.ujianId || ''),
        jenis: '',
        mapel: '',
        guruPengampu: ''
      },
      attempt: {
        sesiId: String(attempt.sesiId),
        ujianId: String(attempt.ujianId),
        namaSiswa: String(attempt.namaSiswa),
        nisn: String(attempt.nisn),
        kelas: String(attempt.kelas),
        status: String(attempt.status),
        waktuMulai: formatDateIso_(attempt.waktuMulai),
        waktuSelesai: formatDateIso_(attempt.waktuSelesai),
        jumlahBenar: Number(attempt.jumlahBenar || 0),
        jumlahSalah: Number(attempt.jumlahSalah || 0),
        jumlahKosong: Number(attempt.jumlahKosong || 0),
        skorPG: Number(attempt.skorPG || 0),
        skorEssay: Number(attempt.skorEssay || 0),
        nilaiAkhir: Number(attempt.nilaiAkhir || 0)
      },
      items: items
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function generateStudentDetailPdf(token, sesiId, paperSize, orientation) {
  try {
    const res = getAttemptDetailForGrading(token, sesiId);
    if (!res || !res.ok) return res || { ok: false, error: 'Gagal memuat detail penilaian siswa.' };

    const size = String(paperSize || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4';
    const orient = String(orientation || 'portrait').toLowerCase() === 'landscape' ? 'landscape' : 'portrait';
    const pageCssSize = size === 'F4'
      ? (orient === 'landscape' ? '330mm 215mm' : '215mm 330mm')
      : ('A4 ' + orient);

    const esc = function(v) {
      return String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    const plainQuestion = function(v) {
      const s = String(v === null || v === undefined ? '' : v);
      if (!/<\/?(b|strong|i|em|u|s|strike|sub|sup|span|font|p|div|br)\b[^>]*>/i.test(s)) {
        return s;
      }
      return s
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&amp;/gi, '&')
        .trim();
    };

    const a = res.attempt;
    const ex = res.exam;
    const nowStr = formatLocalDateTime_(new Date());

    const rowsHtml = res.items.length
      ? res.items.map(function(it) {
          let hasilLabel = '-';
          let skorItem = '-';
          if (it.tipe === 'PG') {
            const ans = String(it.jawabanSiswa || '').trim().toUpperCase();
            const key = String(it.kunci || '').trim().toUpperCase();
            if (!ans) {
              hasilLabel = 'Kosong';
              skorItem = '0';
            } else if (key && ans === key) {
              hasilLabel = 'Benar';
              skorItem = String(it.bobot);
            } else {
              hasilLabel = 'Salah';
              skorItem = '0';
            }
          } else {
            hasilLabel = 'Essay';
            skorItem = String(it.skorEssay);
          }

          return '<tr>' +
            '<td style="text-align:center;">' + it.urutan + '</td>' +
            '<td style="text-align:center;">' + esc(it.tipe) + '</td>' +
            '<td style="white-space:pre-line;">' + esc(plainQuestion(it.pertanyaan)) + '</td>' +
            '<td style="text-align:center;">' + esc(it.jawabanSiswa || '-') + '</td>' +
            '<td style="text-align:center;">' + esc(it.tipe === 'PG' ? (it.kunci || '-') : 'Manual') + '</td>' +
            '<td style="text-align:center;">' + esc(hasilLabel) + '</td>' +
            '<td style="text-align:center;">' + esc(skorItem + ' / ' + it.bobot) + '</td>' +
          '</tr>';
        }).join('')
      : '<tr><td colspan="7" style="text-align:center;padding:12px;">Belum ada rincian soal.</td></tr>';

    const html =
      '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
      '<style>' +
        '@page { size: ' + pageCssSize + '; margin: 13mm 12mm; }' +
        'body { font-family: Arial, Helvetica, sans-serif; font-size: 10pt; color: #111827; }' +
        '.kop { width: 100%; border-bottom: 3px double #111827; padding-bottom: 8px; margin-bottom: 10px; }' +
        '.kop td { border: none; padding: 2px 4px; }' +
        '.meta { width: 100%; margin-bottom: 10px; font-size: 9.5pt; }' +
        '.meta td { border: none; padding: 2px 4px; vertical-align: top; }' +
        '.detail { width: 100%; border-collapse: collapse; font-size: 9pt; }' +
        '.detail th, .detail td { border: 1px solid #334155; padding: 5px 6px; vertical-align: top; }' +
        '.detail th { background-color: #e2e8f0; text-align: center; font-weight: bold; }' +
        '.ttd { width: 100%; margin-top: 24px; font-size: 9.5pt; }' +
        '.ttd td { border: none; width: 50%; text-align: center; vertical-align: top; }' +
      '</style></head><body>' +
      '<table class="kop"><tr><td style="text-align:center;">' +
        '<div style="font-size:10.5pt;font-weight:bold;">PEMERINTAH KABUPATEN MUSI BANYUASIN</div>' +
        '<div style="font-size:13.5pt;font-weight:bold;">SMP NEGERI 4 JIRAK JAYA</div>' +
        '<div style="font-size:9.5pt;">LEMBAR DETAIL JAWABAN &amp; PENILAIAN SISWA (' + esc(ex.jenis || 'CBT') + ')</div>' +
      '</td></tr></table>' +
      '<table class="meta">' +
        '<tr><td style="width:17%;"><strong>Nama Siswa</strong></td><td style="width:35%;">: ' + esc(a.namaSiswa) + '</td>' +
            '<td style="width:17%;"><strong>Ujian</strong></td><td style="width:31%;">: ' + esc(ex.judul || a.ujianId) + '</td></tr>' +
        '<tr><td><strong>NISN / Kelas</strong></td><td>: ' + esc(a.nisn) + ' / ' + esc(a.kelas) + '</td>' +
            '<td><strong>Mapel</strong></td><td>: ' + esc(ex.mapel || '-') + '</td></tr>' +
        '<tr><td><strong>Status</strong></td><td>: ' + esc(a.status) + ' (B: ' + a.jumlahBenar + ' | S: ' + a.jumlahSalah + ' | K: ' + a.jumlahKosong + ')</td>' +
            '<td><strong>Nilai Akhir</strong></td><td>: <strong>' + a.nilaiAkhir + '</strong> (PG: ' + a.skorPG + ' | Essay: ' + a.skorEssay + ')</td></tr>' +
      '</table>' +
      '<table class="detail">' +
        '<thead><tr>' +
          '<th style="width:5%;">No</th><th style="width:7%;">Tipe</th><th>Pertanyaan</th>' +
          '<th style="width:12%;">Jawaban</th><th style="width:9%;">Kunci</th>' +
          '<th style="width:9%;">Hasil</th><th style="width:10%;">Skor</th>' +
        '</tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
      '</table>' +
      '<table class="ttd"><tr>' +
        '<td>Mengetahui,<br>Kepala Sekolah<br><br><br><br>___________________________</td>' +
        '<td>Jirak Jaya, ' + esc(nowStr.split(' ')[0]) + '<br>Guru Mata Pelajaran<br><br><br><br>' + esc(ex.guruPengampu || '___________________________') + '</td>' +
      '</tr></table>' +
      '</body></html>';

    const safeName = (a.nisn || a.namaSiswa || 'siswa').replace(/[^A-Za-z0-9_-]/g, '_');
    const fileName = 'detail_nilai_' + safeName + '_' + String(a.ujianId).replace(/[^A-Za-z0-9_-]/g, '_') + '_' + size + '.pdf';
    const pdfBlob = Utilities.newBlob(html, 'text/html', fileName).getAs('application/pdf');
    return {
      ok: true,
      fileName: fileName,
      base64: Utilities.base64Encode(pdfBlob.getBytes())
    };
  } catch (err) {
    return { ok: false, error: 'Gagal membuat PDF detail siswa: ' + err.message };
  }
}

function saveEssayGrades(token, sesiId, essayGradesMap) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin', 'guru']);
    const attempt = findAttemptById_(sesiId);
    if (!attempt) return { ok: false, error: 'Sesi peserta tidak ditemukan.' };

    const questions = readSheetObjects_(SHEETS.SOAL.name, SHEETS.SOAL.headers)
      .filter(function(q) { return String(q.ujianId) === String(attempt.ujianId); });

    let totalBobotPG = 0;
    let totalBobotEssay = 0;
    let skorEssay = 0;
    const cleanGrades = {};

    questions.forEach(function(q) {
      const tipe = String(q.tipe || 'PG').toUpperCase();
      const bobot = Number(q.bobot) > 0 ? Number(q.bobot) : 1;
      if (tipe === 'ESSAY') {
        totalBobotEssay += bobot;
        const val = essayGradesMap && essayGradesMap[String(q.soalId)] !== undefined
          ? Number(essayGradesMap[String(q.soalId)])
          : 0;
        const clamped = Math.max(0, Math.min(bobot, isNaN(val) ? 0 : val));
        cleanGrades[String(q.soalId)] = clamped;
        skorEssay += clamped;
      } else {
        totalBobotPG += bobot;
      }
    });

    const skorPG = Number(attempt.skorPG || 0);
    const totalSkor = skorPG + skorEssay;
    const totalBobotAll = totalBobotPG + totalBobotEssay;
    const nilaiAkhir = totalBobotAll > 0 ? Math.round((totalSkor / totalBobotAll) * 10000) / 100 : 0;

    const sheet = getSheet_(SHEETS.SESI_UJIAN.name);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.SESI_UJIAN.headers);
    sheet.getRange(attempt._rowIndex, colMap.skorEssayJson).setValue(JSON.stringify(cleanGrades));
    sheet.getRange(attempt._rowIndex, colMap.skorEssay).setValue(skorEssay);
    sheet.getRange(attempt._rowIndex, colMap.totalSkor).setValue(totalSkor);
    sheet.getRange(attempt._rowIndex, colMap.nilaiAkhir).setValue(nilaiAkhir);
    sheet.getRange(attempt._rowIndex, colMap.updatedAt).setValue(new Date());

    return { ok: true, skorEssay: skorEssay, totalSkor: totalSkor, nilaiAkhir: nilaiAkhir };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// ADMIN USER & ACCOUNT MANAGEMENT
// ============================================================================

/**
 * Membuat & menyinkronkan akun siswa di USERS dari data sheet SISWA.
 * Password awal = NISN, wajibGantiPassword = 'YA'.
 */
function generateStudentAccounts(token) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    requireSession_(token, ['admin']);
    const res = syncStudentsToUsersInternal_(new Date());
    return {
      ok: true,
      createdCount: res.createdCount,
      updatedCount: res.updatedCount,
      skippedCount: res.skippedCount,
      message: res.createdCount + ' akun siswa baru dibuat & ' + res.updatedCount + ' akun disinkronkan dari sheet SISWA.'
    };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function syncDatabaseFromSheet(token) {
  try {
    requireSession_(token, ['admin']);
    return syncSpreadsheetData();
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function saveMasterRecord(token, entity, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin']);
    if (!payload || typeof payload !== 'object') {
      return { ok: false, error: 'Data tidak valid.' };
    }

    if (entity === 'kelas') {
      const namaKelas = String(payload.namaKelas || '').trim();
      if (!namaKelas) return { ok: false, error: 'Nama kelas wajib diisi.' };
      const rows = readSheetObjects_(SHEETS.KELAS.name, SHEETS.KELAS.headers);
      const kelasId = String(payload.kelasId || '').trim() || ('KLS-' + String(rows.length + 1).padStart(3, '0'));
      const existing = rows.find(function(r) {
        return String(r.kelasId || '').trim() === kelasId || String(r.namaKelas || '').trim().toLowerCase() === namaKelas.toLowerCase();
      });
      const rowObj = {
        kelasId: existing ? String(existing.kelasId || kelasId) : kelasId,
        namaKelas: namaKelas,
        tingkat: String(payload.tingkat || '').trim(),
        waliKelas: String(payload.waliKelas || '').trim(),
        aktif: normalizeYesNo_(payload.aktif || 'YA')
      };
      if (existing) updateRowByHeaders_(SHEETS.KELAS.name, SHEETS.KELAS.headers, existing._rowIndex, rowObj);
      else appendRowByHeaders_(SHEETS.KELAS.name, SHEETS.KELAS.headers, rowObj);
      return { ok: true, message: 'Data kelas "' + namaKelas + '" disimpan ke sheet KELAS.' };
    }

    if (entity === 'mapel') {
      const namaMapel = String(payload.namaMapel || '').trim();
      if (!namaMapel) return { ok: false, error: 'Nama mapel wajib diisi.' };
      const rows = readSheetObjects_(SHEETS.MAPEL.name, SHEETS.MAPEL.headers);
      const mapelId = String(payload.mapelId || '').trim() || ('MAP-' + String(rows.length + 1).padStart(3, '0'));
      const existing = rows.find(function(r) {
        return String(r.mapelId || '').trim() === mapelId || String(r.namaMapel || '').trim().toLowerCase() === namaMapel.toLowerCase();
      });
      const rowObj = {
        mapelId: existing ? String(existing.mapelId || mapelId) : mapelId,
        namaMapel: namaMapel,
        kodeMapel: String(payload.kodeMapel || '').trim().toUpperCase(),
        aktif: normalizeYesNo_(payload.aktif || 'YA')
      };
      if (existing) updateRowByHeaders_(SHEETS.MAPEL.name, SHEETS.MAPEL.headers, existing._rowIndex, rowObj);
      else appendRowByHeaders_(SHEETS.MAPEL.name, SHEETS.MAPEL.headers, rowObj);
      return { ok: true, message: 'Data mapel "' + namaMapel + '" disimpan ke sheet MAPEL.' };
    }

    if (entity === 'siswa') {
      const nisn = String(payload.nisn || '').trim();
      const nama = String(payload.nama || '').trim();
      const kelas = String(payload.kelas || '').trim();
      if (!nisn || !nama || !kelas) {
        return { ok: false, error: 'NISN, nama, dan kelas siswa wajib diisi.' };
      }
      const rows = readSheetObjects_(SHEETS.SISWA.name, SHEETS.SISWA.headers);
      const existing = rows.find(function(r) { return String(r.nisn || '').trim() === nisn; });
      const rowObj = {
        nisn: nisn,
        nama: nama,
        kelas: kelas,
        jenisKelamin: String(payload.jenisKelamin || '').trim().toUpperCase(),
        aktif: normalizeYesNo_(payload.aktif || 'YA')
      };
      if (existing) updateRowByHeaders_(SHEETS.SISWA.name, SHEETS.SISWA.headers, existing._rowIndex, rowObj);
      else appendRowByHeaders_(SHEETS.SISWA.name, SHEETS.SISWA.headers, rowObj);

      syncStudentsToUsersInternal_(new Date());
      return { ok: true, message: 'Data siswa "' + nama + '" disimpan & disinkronkan ke USERS.' };
    }

    return { ok: false, error: 'Tipe data master tidak dikenali.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function syncStudentsToUsersInternal_(now) {
  const siswaRows = readSheetObjects_(SHEETS.SISWA.name, SHEETS.SISWA.headers);
  const userRows = readSheetObjects_(SHEETS.USERS.name, SHEETS.USERS.headers);
  const userSheet = getSheet_(SHEETS.USERS.name);
  const userCol = getSheetHeaderMap_(userSheet, SHEETS.USERS.headers);

  const userByKey = {};
  userRows.forEach(function(u) {
    const uname = String(u.username || '').trim();
    const unisn = String(u.nisn || '').trim();
    if (uname) userByKey[uname] = u;
    if (unisn) userByKey[unisn] = u;
  });

  const toInsert = [];
  let updatedCount = 0;
  let skippedCount = 0;

  siswaRows.forEach(function(s) {
    const nisn = String(s.nisn || '').trim();
    const nama = String(s.nama || '').trim();
    const kelas = String(s.kelas || '').trim();
    const aktifStr = isRecordActive_(s.aktif) ? 'YA' : 'TIDAK';

    if (!nisn || !nama) {
      skippedCount++;
      return;
    }

    const existingUser = userByKey[nisn];
    if (existingUser) {
      let changed = false;
      if (String(existingUser.nama || '').trim() !== nama && userCol.nama) {
        userSheet.getRange(existingUser._rowIndex, userCol.nama).setValue(nama);
        changed = true;
      }
      if (String(existingUser.kelas || '').trim() !== kelas && userCol.kelas) {
        userSheet.getRange(existingUser._rowIndex, userCol.kelas).setValue(kelas);
        changed = true;
      }
      const currentAktif = isRecordActive_(existingUser.aktif) ? 'YA' : 'TIDAK';
      if (currentAktif !== aktifStr && userCol.aktif) {
        userSheet.getRange(existingUser._rowIndex, userCol.aktif).setValue(aktifStr);
        changed = true;
      }
      if (String(existingUser.nisn || '').trim() !== nisn && userCol.nisn) {
        userSheet.getRange(existingUser._rowIndex, userCol.nisn).setValue(nisn);
        changed = true;
      }
      if (changed) {
        if (userCol.updatedAt) userSheet.getRange(existingUser._rowIndex, userCol.updatedAt).setValue(now);
        updatedCount++;
      } else {
        skippedCount++;
      }
      return;
    }

    if (aktifStr !== 'YA') {
      skippedCount++;
      return;
    }

    const salt = generateSalt_();
    const hash = hashPassword_(nisn, salt);
    userByKey[nisn] = { username: nisn };

    const newUserObj = {
      userId: 'USR-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
      username: nisn,
      nama: nama,
      role: 'siswa',
      passwordHash: hash,
      salt: salt,
      wajibGantiPassword: 'YA',
      aktif: 'YA',
      nisn: nisn,
      kelas: kelas,
      createdAt: now,
      updatedAt: now
    };
    const actualHeaders = getActualHeaders_(userSheet, SHEETS.USERS.headers);
    toInsert.push(actualHeaders.map(function(h) {
      return newUserObj[h] !== undefined ? newUserObj[h] : '';
    }));
  });

  if (toInsert.length > 0) {
    const startRow = userSheet.getLastRow() + 1;
    userSheet.getRange(startRow, 1, toInsert.length, toInsert[0].length).setValues(toInsert);
  }

  return {
    createdCount: toInsert.length,
    updatedCount: updatedCount,
    skippedCount: skippedCount
  };
}

function saveUserAccount(token, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin']);
    if (!payload || !payload.username || !payload.nama || !payload.role) {
      return { ok: false, error: 'Username, nama, dan role wajib diisi.' };
    }

    const username = String(payload.username).trim();
    const role = normalizeRole_(payload.role);
    const existing = findUserByUsername_(username);
    const now = new Date();

    if (existing) {
      const sheet = getSheet_(SHEETS.USERS.name);
      const colMap = getSheetHeaderMap_(sheet, SHEETS.USERS.headers);
      sheet.getRange(existing._rowIndex, colMap.nama).setValue(String(payload.nama).trim());
      sheet.getRange(existing._rowIndex, colMap.role).setValue(role);
      sheet.getRange(existing._rowIndex, colMap.aktif).setValue(normalizeYesNo_(payload.aktif || 'YA'));
      sheet.getRange(existing._rowIndex, colMap.nisn).setValue(String(payload.nisn || '').trim());
      sheet.getRange(existing._rowIndex, colMap.kelas).setValue(String(payload.kelas || '').trim());
      sheet.getRange(existing._rowIndex, colMap.updatedAt).setValue(now);

      if (payload.password && String(payload.password).length >= 6) {
        const salt = generateSalt_();
        const hash = hashPassword_(String(payload.password), salt);
        sheet.getRange(existing._rowIndex, colMap.passwordHash).setValue(hash);
        sheet.getRange(existing._rowIndex, colMap.salt).setValue(salt);
        sheet.getRange(existing._rowIndex, colMap.wajibGantiPassword).setValue(normalizeYesNo_(payload.wajibGantiPassword || 'TIDAK'));
      }
      return { ok: true, message: 'Data pengguna berhasil diperbarui.' };
    }

    const rawPassword = String(payload.password || '');
    if (rawPassword.length < 6) {
      return { ok: false, error: 'Password pengguna baru minimal 6 karakter.' };
    }

    const salt = generateSalt_();
    const hash = hashPassword_(rawPassword, salt);
    appendRowByHeaders_(SHEETS.USERS.name, SHEETS.USERS.headers, {
      userId: 'USR-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
      username: username,
      nama: String(payload.nama).trim(),
      role: role,
      passwordHash: hash,
      salt: salt,
      wajibGantiPassword: normalizeYesNo_(payload.wajibGantiPassword || (role === 'siswa' ? 'YA' : 'TIDAK')),
      aktif: normalizeYesNo_(payload.aktif || 'YA'),
      nisn: String(payload.nisn || '').trim(),
      kelas: String(payload.kelas || '').trim(),
      createdAt: now,
      updatedAt: now
    });

    return { ok: true, message: 'Pengguna baru berhasil ditambahkan.' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function resetUserPassword(token, username, customPassword) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    requireSession_(token, ['admin']);
    const user = findUserByUsername_(username);
    if (!user) return { ok: false, error: 'Pengguna tidak ditemukan.' };

    const isSiswa = normalizeRole_(user.role) === 'siswa';
    const nextPassword = customPassword
      ? String(customPassword)
      : (isSiswa && user.nisn ? String(user.nisn) : 'SMPN4Jirak#2026');

    if (nextPassword.length < 6 && !isSiswa) {
      return { ok: false, error: 'Password minimal 6 karakter.' };
    }

    const salt = generateSalt_();
    const hash = hashPassword_(nextPassword, salt);
    const sheet = getSheet_(SHEETS.USERS.name);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.USERS.headers);

    sheet.getRange(user._rowIndex, colMap.passwordHash).setValue(hash);
    sheet.getRange(user._rowIndex, colMap.salt).setValue(salt);
    sheet.getRange(user._rowIndex, colMap.wajibGantiPassword).setValue('YA');
    sheet.getRange(user._rowIndex, colMap.updatedAt).setValue(new Date());

    return {
      ok: true,
      message: 'Password untuk ' + user.username + ' berhasil direset' + (isSiswa && !customPassword ? ' ke NISN (wajib ganti saat login).' : '.')
    };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function toggleUserActive(token, username) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sess = requireSession_(token, ['admin']);
    if (String(sess.username) === String(username)) {
      return { ok: false, error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' };
    }
    const user = findUserByUsername_(username);
    if (!user) return { ok: false, error: 'Pengguna tidak ditemukan.' };

    const next = normalizeYesNo_(user.aktif) === 'YA' ? 'TIDAK' : 'YA';
    const sheet = getSheet_(SHEETS.USERS.name);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.USERS.headers);
    sheet.getRange(user._rowIndex, colMap.aktif).setValue(next);
    sheet.getRange(user._rowIndex, colMap.updatedAt).setValue(new Date());
    return { ok: true, aktif: next, message: 'Status akun diubah menjadi ' + next };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengosongkan seluruh data pada sheet UJIAN, SOAL, SESI_UJIAN (Hasil & Nilai),
 * SISWA, KELAS, MAPEL, serta menghapus seluruh akun di USERS KECUALI akun 'administrator'.
 * Dapat dijalankan langsung dari editor Apps Script maupun dari tombol Admin di Web App.
 */
function resetSemuaDataKecualiAdmin() {
  setupDatabase();
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheetsToClear = [
      SHEETS.UJIAN.name,
      SHEETS.SOAL.name,
      SHEETS.SESI_UJIAN.name,
      SHEETS.ABSENSI.name,
      SHEETS.PESAN.name,
      SHEETS.LAMPIRAN.name,
      SHEETS.SISWA.name,
      SHEETS.KELAS.name,
      SHEETS.MAPEL.name
    ];

    sheetsToClear.forEach(function(sheetName) {
      const sheet = getSheet_(sheetName);
      const lastRow = sheet.getLastRow();
      const lastCol = sheet.getLastColumn();
      if (lastRow > 1 && lastCol > 0) {
        sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
      }
    });

    // Hapus semua baris USERS kecuali username 'administrator'
    const userSheet = getSheet_(SHEETS.USERS.name);
    const userRows = readSheetObjects_(SHEETS.USERS.name, SHEETS.USERS.headers);
    let hasAdmin = false;
    for (let i = userRows.length - 1; i >= 0; i--) {
      const u = userRows[i];
      const uname = String(u.username || '').trim().toLowerCase();
      if (uname === 'administrator') {
        hasAdmin = true;
      } else {
        userSheet.deleteRow(u._rowIndex);
      }
    }
    if (!hasAdmin) {
      createInitialAdmin();
    }

    // Bersihkan sesi login selain administrator
    const sessSheet = getSheet_(SHEETS.SESSIONS.name);
    const sessRows = readSheetObjects_(SHEETS.SESSIONS.name, SHEETS.SESSIONS.headers);
    for (let j = sessRows.length - 1; j >= 0; j--) {
      const s = sessRows[j];
      if (String(s.username || '').trim().toLowerCase() !== 'administrator') {
        sessSheet.deleteRow(s._rowIndex);
      }
    }

    const msg = 'Seluruh data Ujian, Soal, Hasil, Master (Siswa/Kelas/Mapel), dan akun selain administrator telah dikosongkan.';
    Logger.log(msg);
    return { ok: true, message: msg };
  } finally {
    lock.releaseLock();
  }
}

function resetDatabaseExceptAdmin(token) {
  try {
    requireSession_(token, ['admin']);
    return resetSemuaDataKecualiAdmin();
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const savedId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (savedId) {
    return SpreadsheetApp.openById(savedId);
  }
  throw new Error('Spreadsheet tidak ditemukan. Jalankan setupDatabase() dari editor Apps Script di dalam Google Spreadsheet.');
}

function getSheet_(name) {
  const sheet = getSpreadsheet_().getSheetByName(name);
  if (!sheet) {
    throw new Error('Sheet "' + name + '" tidak ditemukan. Jalankan setupDatabase() terlebih dahulu.');
  }
  return sheet;
}

function syncSheetHeaders_(sheet, expectedHeaders) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    return;
  }
  const currentLastCol = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  const currentHeaders = sheet.getRange(1, 1, 1, currentLastCol).getValues()[0].map(function(h) {
    return String(h || '').trim();
  });
  const isEmptyHeader = currentHeaders.every(function(c) { return c === ''; });
  if (isEmptyHeader) {
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    return;
  }

  // Tambahkan header standar yang belum ada tanpa mengganggu kolom yang sudah diisi
  let appendCol = sheet.getLastColumn() + 1;
  expectedHeaders.forEach(function(h) {
    if (currentHeaders.indexOf(h) === -1) {
      sheet.getRange(1, appendCol).setValue(h);
      currentHeaders.push(h);
      appendCol++;
    }
  });
}

function applyListValidation_(sheet, colIndex, numRows, choices) {
  if (!colIndex || numRows < 1) return;
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(choices, true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, colIndex, numRows, 1).setDataValidation(rule);
}

function getActualHeaders_(sheet, defaultHeaders) {
  const lastCol = Math.max(sheet.getLastColumn(), defaultHeaders.length);
  if (sheet.getLastRow() === 0) return defaultHeaders.slice();
  const row1 = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) {
    return String(h || '').trim();
  });
  return row1.some(Boolean) ? row1 : defaultHeaders.slice();
}

function getSheetHeaderMap_(sheet, defaultHeaders) {
  const headers = getActualHeaders_(sheet, defaultHeaders);
  const map = {};
  headers.forEach(function(h, i) {
    if (h) map[h] = i + 1;
  });
  return map;
}

function getHeaderMap_(headers) {
  const map = {};
  headers.forEach(function(h, i) {
    map[h] = i + 1;
  });
  return map;
}

function readSheetObjects_(sheetName, expectedHeaders) {
  const sheet = getSheet_(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const lastCol = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(function(h) { return String(h).trim(); });

  const out = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const hasContent = row.some(function(cell) { return cell !== '' && cell !== null && cell !== undefined; });
    if (!hasContent) continue;

    const obj = { _rowIndex: r + 1 };
    headers.forEach(function(h, c) {
      if (h) obj[h] = row[c];
    });
    out.push(obj);
  }
  return out;
}

function appendRowByHeaders_(sheetName, defaultHeaders, obj) {
  const sheet = getSheet_(sheetName);
  const headers = getActualHeaders_(sheet, defaultHeaders);
  const textCols = ['username', 'nisn', 'kelas', 'token', 'sesiId', 'ujianId', 'soalId', 'userId', 'absensiId', 'tanggal', 'pesanId', 'targetKelas', 'targetNisn', 'parentPesanId', 'pengirimUsername'];
  const nextRow = sheet.getLastRow() + 1;
  const row = headers.map(function(h, idx) {
    if (textCols.indexOf(h) !== -1) {
      sheet.getRange(nextRow, idx + 1).setNumberFormat('@');
    }
    return (h && obj[h] !== undefined) ? obj[h] : '';
  });
  sheet.getRange(nextRow, 1, 1, row.length).setValues([row]);
}

function updateRowByHeaders_(sheetName, defaultHeaders, rowIndex, obj) {
  const sheet = getSheet_(sheetName);
  const headers = getActualHeaders_(sheet, defaultHeaders);
  const existingRow = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
  const row = headers.map(function(h, idx) {
    return (h && obj[h] !== undefined) ? obj[h] : existingRow[idx];
  });
  sheet.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
}

function findSiswaByNisn_(nisn) {
  const target = String(nisn || '').trim();
  if (!target) return null;
  const rows = readSheetObjects_(SHEETS.SISWA.name, SHEETS.SISWA.headers);
  return rows.find(function(s) {
    return String(s.nisn || '').trim() === target;
  }) || null;
}

function findUserByUsername_(username) {
  const target = String(username || '').trim().toLowerCase();
  if (!target) return null;
  const rows = readSheetObjects_(SHEETS.USERS.name, SHEETS.USERS.headers);
  return rows.find(function(u) {
    return String(u.username || '').trim().toLowerCase() === target;
  }) || null;
}

function findExamById_(ujianId) {
  const target = String(ujianId || '').trim();
  const rows = readSheetObjects_(SHEETS.UJIAN.name, SHEETS.UJIAN.headers);
  return rows.find(function(ex) { return String(ex.ujianId || '').trim() === target; }) || null;
}

function findAttemptById_(sesiId) {
  const target = String(sesiId || '').trim();
  const rows = readSheetObjects_(SHEETS.SESI_UJIAN.name, SHEETS.SESI_UJIAN.headers);
  return rows.find(function(s) { return String(s.sesiId || '').trim() === target; }) || null;
}

function isSameUsername_(a, b) {
  const sa = String(a === null || a === undefined ? '' : a).trim().toLowerCase();
  const sb = String(b === null || b === undefined ? '' : b).trim().toLowerCase();
  if (!sa || !sb) return false;
  if (sa === sb) return true;
  // Toleransi jika Google Sheets menghapus angka nol di depan NISN (mis. "009123" tersimpan sebagai "9123")
  if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
    return sa.replace(/^0+/, '') === sb.replace(/^0+/, '');
  }
  return false;
}

function findStudentAttempt_(ujianId, username) {
  const targetUjian = String(ujianId || '').trim();
  const rows = readSheetObjects_(SHEETS.SESI_UJIAN.name, SHEETS.SESI_UJIAN.headers)
    .filter(function(s) {
      return String(s.ujianId || '').trim() === targetUjian && isSameUsername_(s.username, username);
    });
  if (!rows.length) return null;
  const finished = rows.find(function(s) {
    return String(s.status || '').trim().toUpperCase() === 'SELESAI';
  });
  return finished || rows[rows.length - 1];
}

function serializeExamForStaff_(ex) {
  const start = parseSheetDate_(ex.tanggalMulai);
  const end = parseSheetDate_(ex.tanggalSelesai);
  const tokenUpdated = parseSheetDate_(ex.tokenUpdatedAt);
  return {
    ujianId: String(ex.ujianId),
    judul: String(ex.judul || ex.ujianId),
    jenis: String(ex.jenis || ''),
    mapel: String(ex.mapel || ''),
    kelas: String(ex.kelas || ''),
    durasiMenit: Number(ex.durasiMenit) || 60,
    tanggalMulai: start ? start.toISOString() : '',
    tanggalSelesai: end ? end.toISOString() : '',
    status: String(ex.status || 'DRAFT').toUpperCase(),
    token: String(ex.token || ''),
    modeToken: normalizeTokenMode_(ex.modeToken),
    intervalTokenMenit: Number(ex.intervalTokenMenit) > 0 ? Number(ex.intervalTokenMenit) : 15,
    tokenUpdatedAt: tokenUpdated ? tokenUpdated.toISOString() : '',
    acakSoal: normalizeYesNo_(ex.acakSoal),
    acakOpsi: normalizeYesNo_(ex.acakOpsi),
    guruPengampu: String(ex.guruPengampu || ''),
    keterangan: String(ex.keterangan || ''),
    penaltiPelanggaranMenit: Math.max(0, Number(ex.penaltiPelanggaranMenit) || 0),
    penaltiPelanggaranDetik: resolveExamPenaltySeconds_(ex),
    jenisPenaltiPelanggaran: normalizePenaltyType_(ex.jenisPenaltiPelanggaran)
  };
}

function resolveExamPenaltySeconds_(exam) {
  if (!exam) return 0;
  const secVal = exam.penaltiPelanggaranDetik;
  if (secVal !== undefined && secVal !== null && String(secVal).trim() !== '') {
    return Math.max(0, Math.round(Number(secVal) || 0));
  }
  return Math.max(0, Math.round((Number(exam.penaltiPelanggaranMenit) || 0) * 60));
}

function normalizePenaltyType_(val) {
  const clean = String(val || '').trim().toUpperCase();
  if (clean === 'POTONG_WAKTU' || clean === 'KEDUANYA' || clean === 'KUNCI_LAYAR') return clean;
  return 'KUNCI_LAYAR';
}

function normalizeTokenMode_(val) {
  return String(val || '').trim().toUpperCase() === 'OTOMATIS' ? 'OTOMATIS' : 'MANUAL';
}

function generateRandomToken_(length) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const len = length || 6;
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function ensureEffectiveExamToken_(exam) {
  if (!exam) return '';
  const mode = normalizeTokenMode_(exam.modeToken);
  const status = String(exam.status || '').trim().toUpperCase();
  const currentToken = String(exam.token || '').trim().toUpperCase();
  if (mode !== 'OTOMATIS' || status !== 'AKTIF') {
    return currentToken;
  }

  const now = new Date();
  const startAt = parseSheetDate_(exam.tanggalMulai);
  const endAt = parseSheetDate_(exam.tanggalSelesai);
  if (endAt && now > endAt) return currentToken;
  if (startAt && now < startAt && currentToken) return currentToken;

  const intervalMin = Number(exam.intervalTokenMenit) > 0 ? Number(exam.intervalTokenMenit) : 15;
  const lastUpdated = parseSheetDate_(exam.tokenUpdatedAt);
  const needRotate = !currentToken || !lastUpdated || ((now.getTime() - lastUpdated.getTime()) >= intervalMin * 60 * 1000);
  if (!needRotate) return currentToken;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Re-read untuk mencegah rotasi ganda bila beberapa permintaan datang bersamaan
    const fresh = findExamById_(exam.ujianId) || exam;
    const freshToken = String(fresh.token || '').trim().toUpperCase();
    const freshLast = parseSheetDate_(fresh.tokenUpdatedAt);
    const stillNeeds = !freshToken || !freshLast || ((now.getTime() - freshLast.getTime()) >= intervalMin * 60 * 1000);
    if (!stillNeeds) {
      exam.token = freshToken;
      exam.tokenUpdatedAt = fresh.tokenUpdatedAt;
      return freshToken;
    }

    const newToken = generateRandomToken_(6);
    const sheet = getSheet_(SHEETS.UJIAN.name);
    syncSheetHeaders_(sheet, SHEETS.UJIAN.headers);
    const colMap = getSheetHeaderMap_(sheet, SHEETS.UJIAN.headers);
    if (colMap.token) sheet.getRange(fresh._rowIndex, colMap.token).setNumberFormat('@').setValue(newToken);
    if (colMap.tokenUpdatedAt) sheet.getRange(fresh._rowIndex, colMap.tokenUpdatedAt).setValue(now);
    SpreadsheetApp.flush();

    exam.token = newToken;
    exam.tokenUpdatedAt = now;
    return newToken;
  } finally {
    lock.releaseLock();
  }
}

function createSession_(payload) {
  const token = Utilities.getUuid() + '-' + Utilities.getUuid().slice(0, 8);
  const expiresAt = Date.now() + (APP_CONFIG.sessionTtlSeconds * 1000);
  const record = Object.assign({}, payload, { expiresAt: expiresAt });

  CacheService.getScriptCache().put('sess_' + token, JSON.stringify(record), APP_CONFIG.sessionTtlSeconds);
  appendRowByHeaders_(SHEETS.SESSIONS.name, SHEETS.SESSIONS.headers, {
    token: token,
    username: payload.username,
    role: payload.role,
    nama: payload.nama,
    nisn: payload.nisn,
    kelas: payload.kelas,
    expiresAt: expiresAt
  });
  return token;
}

function updateSessionCache_(token, payload) {
  const expiresAt = payload.expiresAt || (Date.now() + APP_CONFIG.sessionTtlSeconds * 1000);
  const record = Object.assign({}, payload, { expiresAt: expiresAt });
  CacheService.getScriptCache().put('sess_' + token, JSON.stringify(record), APP_CONFIG.sessionTtlSeconds);
}

function requireSession_(token, allowedRoles) {
  if (!token) {
    throw new Error('Sesi berakhir. Silakan login kembali.');
  }

  let sess = null;
  const cached = CacheService.getScriptCache().get('sess_' + token);
  if (cached) {
    sess = safeJsonParse_(cached, null);
  } else {
    const rows = readSheetObjects_(SHEETS.SESSIONS.name, SHEETS.SESSIONS.headers);
    const match = rows.find(function(r) { return String(r.token) === String(token); });
    if (match && Number(match.expiresAt) > Date.now()) {
      sess = {
        username: String(match.username),
        role: normalizeRole_(match.role),
        nama: String(match.nama),
        nisn: String(match.nisn || ''),
        kelas: String(match.kelas || ''),
        expiresAt: Number(match.expiresAt)
      };
      CacheService.getScriptCache().put('sess_' + token, JSON.stringify(sess), APP_CONFIG.sessionTtlSeconds);
    }
  }

  if (!sess || (sess.expiresAt && Number(sess.expiresAt) < Date.now())) {
    throw new Error('Sesi Anda telah kedaluwarsa. Silakan login kembali.');
  }

  if (allowedRoles && allowedRoles.length > 0 && allowedRoles.indexOf(sess.role) === -1) {
    throw new Error('Akses ditolak untuk peran ' + sess.role + '.');
  }
  return sess;
}

function generateSalt_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function hashPassword_(password, salt) {
  const raw = String(salt) + ':' + String(password);
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(function(b) {
    const hex = (b < 0 ? b + 256 : b).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

function safeEqual_(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function normalizeYesNo_(val) {
  const clean = String(val || '').trim().toUpperCase();
  return (clean === 'YA' || clean === 'YES' || clean === 'TRUE' || clean === '1') ? 'YA' : 'TIDAK';
}

function isRecordActive_(val) {
  const clean = String(val === null || val === undefined ? '' : val).trim().toUpperCase();
  if (!clean) return true; // Jika kolom aktif dibiarkan kosong di Spreadsheet, anggap aktif
  return clean === 'YA' || clean === 'YES' || clean === 'TRUE' || clean === '1' || clean === 'AKTIF';
}

function normalizeAnswerKey_(val) {
  const clean = String(val || '').trim().toUpperCase().replace(/[^A-E]/g, '');
  return clean.length === 1 ? clean : String(val || '').trim().toUpperCase();
}

function normalizeRole_(val) {
  const r = String(val || '').trim().toLowerCase();
  if (['admin', 'guru', 'kepala', 'siswa'].indexOf(r) !== -1) return r;
  return 'siswa';
}

function isClassEligible_(examKelas, studentKelas) {
  const target = String(examKelas || '').trim();
  if (!target) return false;
  if (target.toUpperCase() === 'SEMUA') return true;
  const studentK = String(studentKelas || '').trim().toLowerCase();
  if (!studentK) return false;
  const list = target.split(',').map(function(x) { return x.trim().toLowerCase(); });
  return list.indexOf(studentK) !== -1;
}

function parseSheetDate_(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  const str = String(val).trim();
  if (!str) return null;

  // Dukung format tanggal Indonesia: DD/MM/YYYY [HH:mm[:ss]] atau DD-MM-YYYY [HH.mm]
  const idMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[ T]+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?)?$/);
  if (idMatch) {
    const day = parseInt(idMatch[1], 10);
    const month = parseInt(idMatch[2], 10) - 1;
    const year = parseInt(idMatch[3], 10);
    const hour = idMatch[4] ? parseInt(idMatch[4], 10) : 0;
    const min = idMatch[5] ? parseInt(idMatch[5], 10) : 0;
    const sec = idMatch[6] ? parseInt(idMatch[6], 10) : 0;
    const d = new Date(year, month, day, hour, min, sec);
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateIso_(val) {
  const d = parseSheetDate_(val);
  return d ? d.toISOString() : '';
}

function formatLocalDateTime_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Jakarta', 'dd/MM/yyyy HH:mm');
}

function computeEffectiveDeadline_(startedAt, durasiMenit, examEndAt, deductionSeconds) {
  const baseMs = Math.max(0, Number(durasiMenit) || 0) * 60 * 1000;
  const deductMs = Math.max(0, Number(deductionSeconds) || 0) * 1000;
  const durationDeadline = new Date(startedAt.getTime() + Math.max(0, baseMs - deductMs));
  if (examEndAt && examEndAt.getTime() < durationDeadline.getTime()) {
    return examEndAt;
  }
  return durationDeadline;
}

function shuffleArray_(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function safeJsonParse_(str, fallback) {
  try {
    if (!str) return fallback;
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}
