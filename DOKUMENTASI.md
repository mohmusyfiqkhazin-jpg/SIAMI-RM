# Arsitektur & Skema Database SI-AMI

## 1. Arsitektur Teknologi (Recommendation)
Sistem ini dirancang menggunakan pola **Full-Stack Web App** dengan penekanan pada integritas data dan audit trail.

- **Frontend**: React.js 18+ (Vite)
  - *Tailwind CSS*: Untuk styling responsif dan cepat.
  - *Framer Motion*: Untuk transisi halus antara modul (Planning -> LEKA -> KKA).
  - *Lucide React*: Set ikon standar industri.
- **Backend**: Node.js (Express)
  - Digunakan sebagai API Gateway dan pemrosesan logika bisnis (skoring otomatis).
- **Database**: Relational Database (PostgreSQL/MySQL)
  - Alasan: Struktur data Audit memiliki relasi *one-to-many* dan *many-to-many* yang ketat (misal: satu standar memiliki banyak indikator, satu tim audit memiliki banyak auditor).
- **Authentication**: Firebase Auth atau JWT.
- **Storage**: Firebase Storage atau AWS S3 (untuk unggah link dokumen bukti Data Dukung).

---

## 2. Skema Database (SQL)

```sql
-- 1. Tabel Master Pengguna
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role ENUM('ADMIN', 'AUDITOR', 'AUDITEE', 'PIMPINAN') NOT NULL,
    id_unit UUID -- Relasi ke Prodi/Fakultas
);

-- 2. Tabel Master Standar Mutu
CREATE TABLE standar_mutu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode VARCHAR(20) UNIQUE,
    nama_standar TEXT NOT NULL,
    deskripsi TEXT
);

-- 3. Tabel Indikator & Rubrik (Setiap Standar punya banyak Indikator)
CREATE TABLE indikator_mutu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_standar UUID REFERENCES standar_mutu(id),
    kode_indikator VARCHAR(20),
    pernyataan_standar TEXT NOT NULL,
    rubrik_skor_4 TEXT,
    rubrik_skor_3 TEXT,
    rubrik_skor_2 TEXT,
    rubrik_skor_1 TEXT,
    rubrik_skor_0 TEXT
);

-- 4. Tabel Program/Siklus Audit (Audit Cycle)
CREATE TABLE audit_cycle (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tahun_akademik VARCHAR(10) NOT NULL,
    semester ENUM('GANJIL', 'GENAP'),
    status ENUM('PLANNING', 'SELF_EVAL', 'FIELD_AUDIT', 'RTM', 'CLOSED') DEFAULT 'PLANNING'
);

-- 5. Tabel Penugasan Audit (Mapping Cycle ke Unit & Team)
CREATE TABLE audit_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_cycle UUID REFERENCES audit_cycle(id),
    id_unit UUID, -- Prodi yang diaudit
    id_ketua_auditor UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Tabel Kertas Kerja Auditor (KKA) & Penilaian
CREATE TABLE kka_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_assignment UUID REFERENCES audit_assignments(id),
    id_indikator UUID REFERENCES indikator_mutu(id),
    
    -- Bagian Auditee (LEKA)
    skor_self_eval INT CHECK (skor_self_eval BETWEEN 0 AND 4),
    link_bukti_pendukung TEXT,
    catatan_auditee TEXT,
    
    -- Bagian Auditor (KKA)
    deskripsi_kondisi TEXT,
    skor_auditor INT CHECK (skor_auditor BETWEEN 0 AND 4),
    status_temuan ENUM('S', 'TS', 'M'), -- Sesuai, Tidak Sesuai, Melampaui
    kategori_temuan ENUM('MAYOR', 'MINOR', 'OBS', 'NONE'),
    akar_masalah TEXT,
    rekomendasi TEXT,
    
    -- Tindak Lanjut (RTL)
    rencana_tindak_lanjut TEXT,
    target_waktu DATE,
    pic_tindak_lanjut UUID REFERENCES users(id),
    status_rtl ENUM('OPEN', 'CLOSE') DEFAULT 'OPEN',
    
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. Alur Kerja (Workflow)
1. **LPM/Admin**: Membuat `audit_cycle` baru dan `audit_assignments`.
2. **Auditee**: Mengisi `skor_self_eval` dan `link_bukti_pendukung` di tabel `kka_assessments`.
3. **Auditor**: Mengisi `deskripsi_kondisi`, `skor_auditor`, dan `rekomendasi`.
4. **Auditee**: Merespons dengan `rencana_tindak_lanjut` jika terdapat temuan.
5. **Auditor/LPM**: Memvalidasi perbaikan untuk mengubah status menjadi `CLOSE`.
