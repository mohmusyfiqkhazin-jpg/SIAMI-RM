import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import fs from "fs";
import path from "path";

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
const MAX_EVIDENCE_BYTES = 15 * 1024 * 1024; // 15 MB

const VALID_AUDIT_STATUSES = [
  "Tidak mencapai target",
  "mencapai target terakreditasi",
  "mencapai target unggul",
  "melampaui target unggul",
] as const;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".zip",
  ".rar",
  ".txt",
  ".csv",
]);

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".zip": "application/zip",
  ".rar": "application/vnd.rar",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
};

function sanitizeSegment(raw: string, maxLen: number): string {
  return raw
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLen);
}

function normalizeAuditStatus(rawStatus: string): (typeof VALID_AUDIT_STATUSES)[number] {
  const cleaned = rawStatus.trim().toLowerCase();
  if (cleaned === "tidak mencapai target") return "Tidak mencapai target";
  if (cleaned === "mencapai target terakreditasi") return "mencapai target terakreditasi";
  if (cleaned === "mencapai target unggul") return "mencapai target unggul";
  if (cleaned === "melampaui target unggul") return "melampaui target unggul";
  if (cleaned.includes("melampaui")) return "melampaui target unggul";
  if (cleaned.includes("unggul")) return "mencapai target unggul";
  if (cleaned.includes("terakreditasi")) return "mencapai target terakreditasi";
  return "Tidak mencapai target";
}

function resolveFileExtension(fileName: string, mimeType: string): string {
  const extFromName = path.extname(path.basename(fileName || "")).toLowerCase();
  if (extFromName) return extFromName;
  const lowerMime = (mimeType || "").toLowerCase();
  if (lowerMime.includes("pdf")) return ".pdf";
  if (lowerMime.includes("png")) return ".png";
  if (lowerMime.includes("jpeg") || lowerMime.includes("jpg")) return ".jpg";
  if (lowerMime.includes("webp")) return ".webp";
  if (lowerMime.includes("wordprocessingml")) return ".docx";
  if (lowerMime.includes("spreadsheetml")) return ".xlsx";
  if (lowerMime.includes("ms-excel")) return ".xls";
  if (lowerMime.includes("csv")) return ".csv";
  if (lowerMime.includes("text/plain")) return ".txt";
  return "";
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  // API Endpoint: Upload berkas eviden audit / ATL
  app.post(
    "/api/evidence/upload",
    express.raw({ type: "*/*", limit: "20mb" }),
    (req, res) => {
      try {
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (buffer.length === 0) {
          res.status(400).json({
            success: false,
            message: "Berkas kosong atau gagal dibaca server.",
          });
          return;
        }
        if (buffer.length > MAX_EVIDENCE_BYTES) {
          res.status(413).json({
            success: false,
            message: "Ukuran berkas melebihi batas maksimal 15 MB.",
          });
          return;
        }

        const rawHeaderName = String(req.headers["x-file-name"] || "eviden.pdf");
        let decodedName = "eviden.pdf";
        try {
          decodedName = decodeURIComponent(rawHeaderName);
        } catch {
          decodedName = rawHeaderName;
        }
        const baseNameOnly = path.basename(decodedName);
        const ext = path.extname(baseNameOnly).toLowerCase();

        if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
          res.status(400).json({
            success: false,
            message:
              "Format berkas tidak didukung. Gunakan PDF, Word, Excel, PPT, gambar, atau ZIP.",
          });
          return;
        }

        const rawCode = String(req.headers["x-item-code"] || "ITEM");
        const safeCode = sanitizeSegment(rawCode, 24) || "ITEM";
        const nameWithoutExt = path.basename(baseNameOnly, ext);
        const safeBase = sanitizeSegment(nameWithoutExt, 64) || "berkas_eviden";
        const storedFileName = `${Date.now()}_${safeCode}__${safeBase}${ext}`;
        const destPath = path.join(UPLOADS_DIR, storedFileName);

        fs.writeFileSync(destPath, buffer);

        res.status(201).json({
          success: true,
          url: `/api/evidence/${encodeURIComponent(storedFileName)}`,
          fileName: baseNameOnly,
          storedFileName,
          size: buffer.length,
        });
      } catch (error) {
        console.error("[Evidence Upload Error]", error);
        res.status(500).json({
          success: false,
          message: "Gagal menyimpan berkas eviden di server.",
        });
      }
    }
  );

  // API Endpoint: Unduh / Pratinjau berkas eviden
  app.get("/api/evidence/:fileName", (req, res) => {
    try {
      const requested = path.basename(String(req.params.fileName || ""));
      if (!requested || !/^[a-zA-Z0-9._-]+$/.test(requested)) {
        res.status(400).json({ success: false, message: "Nama berkas tidak valid." });
        return;
      }

      const filePath = path.resolve(UPLOADS_DIR, requested);
      if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
        res.status(404).json({ success: false, message: "Berkas eviden tidak ditemukan." });
        return;
      }

      const ext = path.extname(requested).toLowerCase();
      const mimeType = MIME_BY_EXT[ext] || "application/octet-stream";
      const sepIdx = requested.indexOf("__");
      const displayFileName =
        sepIdx >= 0 ? requested.slice(sepIdx + 2) : requested;

      res.setHeader("Content-Type", mimeType);
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${displayFileName.replace(/"/g, "")}"`
      );
      res.sendFile(filePath);
    } catch (error) {
      console.error("[Evidence Read Error]", error);
      res.status(500).json({ success: false, message: "Gagal membuka berkas eviden." });
    }
  });

  // API Endpoint: Hapus berkas eviden
  app.delete("/api/evidence/:fileName", (req, res) => {
    try {
      const requested = path.basename(String(req.params.fileName || ""));
      if (!requested || !/^[a-zA-Z0-9._-]+$/.test(requested)) {
        res.status(400).json({ success: false, message: "Nama berkas tidak valid." });
        return;
      }

      const filePath = path.resolve(UPLOADS_DIR, requested);
      if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("[Evidence Delete Error]", error);
      res.status(500).json({ success: false, message: "Gagal menghapus berkas eviden." });
    }
  });

  // API Endpoint: Analisis Otomatis Berkas Eviden dengan Gemini AI
  app.post(
    "/api/audit/analyze-evidence",
    express.json({ limit: "22mb" }),
    async (req, res) => {
      try {
        const body = (req.body || {}) as {
          evidenceUrl?: string;
          fileBase64?: string;
          fileName?: string;
          mimeType?: string;
          indicator?: {
            code?: string;
            groupName?: string;
            indikatorJudul?: string;
            aspek?: string;
            sumberData?: string;
            targetTerakreditasi?: string;
            targetUnggul?: string;
            targetSiklus?: string;
            tahunAkademik?: string;
            unitName?: string;
          };
        };

        const indicator = body.indicator;
        if (!indicator || !indicator.aspek) {
          res.status(400).json({
            success: false,
            message: "Data indikator audit tidak lengkap untuk dianalisis.",
          });
          return;
        }

        let fileBuffer: Buffer | null = null;
        let resolvedFileName = String(body.fileName || "eviden");
        let resolvedMimeType = String(body.mimeType || "");

        if (typeof body.fileBase64 === "string" && body.fileBase64.length > 0) {
          fileBuffer = Buffer.from(body.fileBase64, "base64");
        } else if (
          typeof body.evidenceUrl === "string" &&
          body.evidenceUrl.startsWith("/api/evidence/")
        ) {
          const rawName = decodeURIComponent(
            body.evidenceUrl.slice("/api/evidence/".length).split("?")[0]
          );
          const baseOnly = path.basename(rawName);
          if (!baseOnly || !/^[a-zA-Z0-9._-]+$/.test(baseOnly)) {
            res.status(400).json({
              success: false,
              message: "Nama berkas eviden tidak valid.",
            });
            return;
          }
          const resolvedPath = path.resolve(UPLOADS_DIR, baseOnly);
          if (
            !resolvedPath.startsWith(UPLOADS_DIR + path.sep) ||
            !fs.existsSync(resolvedPath)
          ) {
            res.status(404).json({
              success: false,
              message: "Berkas eviden tidak ditemukan di server.",
            });
            return;
          }
          fileBuffer = fs.readFileSync(resolvedPath);
          const sepIdx = baseOnly.indexOf("__");
          resolvedFileName = sepIdx >= 0 ? baseOnly.slice(sepIdx + 2) : baseOnly;
        } else if (
          typeof body.evidenceUrl === "string" &&
          body.evidenceUrl.startsWith("https://firebasestorage.googleapis.com/")
        ) {
          const parsedUrl = new URL(body.evidenceUrl);
          if (
            parsedUrl.protocol !== "https:" ||
            parsedUrl.hostname !== "firebasestorage.googleapis.com"
          ) {
            res.status(400).json({
              success: false,
              message: "Sumber berkas tidak diizinkan.",
            });
            return;
          }
          const remoteRes = await fetch(parsedUrl.toString(), {
            signal: AbortSignal.timeout(15000),
          });
          if (!remoteRes.ok) {
            res.status(502).json({
              success: false,
              message: "Gagal mengunduh berkas eviden dari penyimpanan untuk dianalisis.",
            });
            return;
          }
          const arrBuf = await remoteRes.arrayBuffer();
          fileBuffer = Buffer.from(arrBuf);
          resolvedMimeType =
            resolvedMimeType || remoteRes.headers.get("content-type") || "";
        }

        if (!fileBuffer || fileBuffer.length === 0) {
          res.status(400).json({
            success: false,
            message: "Berkas eviden belum tersedia atau kosong.",
          });
          return;
        }

        if (fileBuffer.length > MAX_EVIDENCE_BYTES) {
          res.status(413).json({
            success: false,
            message: "Ukuran berkas melebihi batas maksimal 15 MB untuk analisis AI.",
          });
          return;
        }

        const ext = resolveFileExtension(resolvedFileName, resolvedMimeType);
        const contentParts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];

        if (ext === ".pdf") {
          contentParts.push({
            inlineData: {
              mimeType: "application/pdf",
              data: fileBuffer.toString("base64"),
            },
          });
        } else if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
          const imgMime =
            ext === ".png"
              ? "image/png"
              : ext === ".webp"
                ? "image/webp"
                : "image/jpeg";
          contentParts.push({
            inlineData: {
              mimeType: imgMime,
              data: fileBuffer.toString("base64"),
            },
          });
        } else if (ext === ".docx") {
          const extracted = await mammoth.extractRawText({ buffer: fileBuffer });
          const text = extracted.value.trim();
          if (!text) {
            res.status(422).json({
              success: false,
              message:
                "Dokumen Word (.docx) tidak memiliki teks yang dapat dibaca (kemungkinan berisi gambar scan saja). Konversi ke PDF/gambar agar AI dapat membacanya.",
            });
            return;
          }
          contentParts.push({
            text: `[ISI DOKUMEN WORD: ${resolvedFileName}]\n${text.slice(0, 60000)}`,
          });
        } else if (ext === ".xlsx" || ext === ".xls") {
          const workbook = XLSX.read(fileBuffer, { type: "buffer" });
          const sheetTexts = workbook.SheetNames.slice(0, 8).map((sheetName) => {
            const sheet = workbook.Sheets[sheetName];
            const csv = XLSX.utils.sheet_to_csv(sheet);
            return `--- Sheet: ${sheetName} ---\n${csv}`;
          });
          const combined = sheetTexts.join("\n\n").trim();
          if (!combined) {
            res.status(422).json({
              success: false,
              message: "File Excel kosong atau tidak memiliki isi sel yang dapat dibaca.",
            });
            return;
          }
          contentParts.push({
            text: `[ISI SPREADSHEET EXCEL: ${resolvedFileName}]\n${combined.slice(0, 60000)}`,
          });
        } else if (ext === ".csv" || ext === ".txt") {
          const text = fileBuffer.toString("utf8").trim();
          if (!text) {
            res.status(422).json({
              success: false,
              message: "Berkas teks/CSV kosong.",
            });
            return;
          }
          contentParts.push({
            text: `[ISI BERKAS ${ext.toUpperCase()}: ${resolvedFileName}]\n${text.slice(0, 60000)}`,
          });
        } else {
          res.status(422).json({
            success: false,
            message: `Format berkas (${ext || "tidak dikenal"}) belum didukung untuk pembacaan isi otomatis AI. Gunakan format PDF, Word (.docx), Excel (.xlsx/.xls/.csv), teks (.txt), atau gambar (JPG/PNG/WEBP).`,
          });
          return;
        }

        const analysisPrompt = [
          "Tugas Anda sebagai Auditor Mutu Internal (AMI) Perguruan Tinggi adalah membaca berkas eviden terlampir secara teliti, lalu mengusulkan pernyataan Realisasi Audit dan Status Pelampauan/Capaian.",
          "",
          "DATA INDIKATOR YANG DIAUDIT:",
          `- Kode Butir: ${indicator.code || "-"}`,
          `- Klaster / Kriteria: ${indicator.groupName || "-"}`,
          `- Unit / Prodi: ${indicator.unitName || "STAI Imam Syafi'i Cianjur"}`,
          `- Siklus Audit: ${indicator.tahunAkademik || "-"}`,
          `- Judul Indikator: ${indicator.indikatorJudul || "-"}`,
          `- Aspek Penilaian: ${indicator.aspek}`,
          `- Rujukan / Sumber Data Wajib: ${indicator.sumberData || "-"}`,
          `- Target Minimal Terakreditasi: ${indicator.targetTerakreditasi || "-"}`,
          `- Target Siklus Ini: ${indicator.targetSiklus?.trim() || "Mengacu langsung ke Target Akhir (Unggul)"}`,
          `- Target Akhir (Unggul): ${indicator.targetUnggul || "-"}`,
          `- Nama Berkas Eviden: ${resolvedFileName}`,
          "",
          "ATURAN PENILAIAN STATUS PELAMPAUAN (PILIH TEPAT SALAH SATU):",
          "1. 'Tidak mencapai target' -> apabila bukti dokumen tidak relevan dengan aspek, tidak lengkap secara substantif, atau angkanya/faktanya berada di bawah Target Minimal Terakreditasi / Target Siklus.",
          "2. 'mencapai target terakreditasi' -> apabila bukti dokumen memenuhi Target Minimal Terakreditasi (dan target siklus bila bertahap), namun belum memenuhi penuh seluruh kriteria Target Akhir (Unggul).",
          "3. 'mencapai target unggul' -> apabila bukti dokumen secara nyata dan terverifikasi memenuhi tepat standar Target Akhir (Unggul).",
          "4. 'melampaui target unggul' -> apabila bukti dokumen menunjukkan capaian kuantitatif/kualitatif yang lebih tinggi atau melampaui ambang batas Target Akhir (Unggul).",
          "",
          "INSTRUKSI PENULISAN:",
          "- Jangan mengarang angka, nomor SK, atau fakta yang tidak ada di dalam berkas.",
          "- Jika berkas yang diunggah tidak sesuai/kurang relevan dengan aspek penilaian indikator ini, nyatakan secara jujur di realisasi dan pilih status 'Tidak mencapai target'.",
          "- Gunakan bahasa Indonesia baku akademik penjaminan mutu (PPEPP/AMI).",
        ].join("\n");

        contentParts.push({ text: analysisPrompt });

        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: { parts: contentParts },
          config: {
            systemInstruction:
              "Anda adalah Asisten Auditor Mutu Internal (AMI) Perguruan Tinggi yang objektif, akurat, dan berbasis bukti dokumen. Keluarkan JSON valid sesuai skema yang diminta.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                realisasi: {
                  type: Type.STRING,
                  description:
                    "Pernyataan Realisasi Audit yang objektif berdasarkan isi berkas (2-4 kalimat, sertakan nomor SK/tanggal/angka/fakta nyata dari berkas).",
                },
                status: {
                  type: Type.STRING,
                  enum: [...VALID_AUDIT_STATUSES],
                  description:
                    "Status pelampauan/capaian indikator yang paling sesuai berdasarkan perbandingan bukti dokumen terhadap target.",
                },
                alasanStatus: {
                  type: Type.STRING,
                  description:
                    "Penjelasan singkat (1-2 kalimat) alasan penetapan status pelampauan/capaian tersebut dibandingkan target.",
                },
                catatanRtlRekomendasi: {
                  type: Type.STRING,
                  description:
                    "Saran catatan temuan atau Rencana Tindak Lanjut (RTL) / peningkatan mutu berdasarkan isi berkas.",
                },
              },
              required: [
                "realisasi",
                "status",
                "alasanStatus",
                "catatanRtlRekomendasi",
              ],
            },
          },
        });

        const rawJson = (response.text ?? "{}").trim();
        let parsed: {
          realisasi?: string;
          status?: string;
          alasanStatus?: string;
          catatanRtlRekomendasi?: string;
        } = {};
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          res.status(502).json({
            success: false,
            message: "Respons AI tidak dapat diproses. Silakan coba analisis ulang.",
          });
          return;
        }

        const realisasi = String(parsed.realisasi || "").trim().slice(0, 4000);
        const status = normalizeAuditStatus(String(parsed.status || ""));
        const alasanStatus = String(parsed.alasanStatus || "").trim().slice(0, 1000);
        const catatanRtlRekomendasi = String(parsed.catatanRtlRekomendasi || "")
          .trim()
          .slice(0, 2000);

        if (!realisasi) {
          res.status(502).json({
            success: false,
            message: "AI tidak menghasilkan ringkasan realisasi dari berkas tersebut.",
          });
          return;
        }

        res.status(200).json({
          success: true,
          realisasi,
          status,
          alasanStatus,
          catatanRtlRekomendasi,
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error("[Analyze Evidence Error]", error);
        if (msg.includes("MISSING_GEMINI_API_KEY")) {
          res.status(503).json({
            success: false,
            message:
              "GEMINI_API_KEY belum tersedia di Settings > Secrets pada proyek ini.",
          });
          return;
        }
        res.status(500).json({
          success: false,
          message: `Gagal menganalisis berkas dengan AI: ${msg}`,
        });
      }
    }
  );

  app.use(express.json());

  // API Endpoint: Contoh Simpan Kertas Kerja Auditor (KKA)
  // Sesuai permintaan: "Sistem menyimpan hasil temuan, skor, dan status kesesuaian"
  app.post("/api/kka/save", async (req, res) => {
    try {
      const { assessmentId, skor, temuan, status, rekomendasi } = req.body;

      // Logika di sini biasanya menyimpan ke Firestore via Firebase Admin SDK
      // Untuk demo ini, kita log dan kirim respons sukses
      console.log(`[Audit System] Saving KKA for ${assessmentId}:`, {
        skor,
        temuan,
        status,
        rekomendasi
      });

      res.status(200).json({
        success: true,
        message: "Data Kertas Kerja Auditor (KKA) berhasil disimpan secara permanen.",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ success: false, message: "Terjadi kesalahan server" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SI-AMI Server running on http://localhost:${PORT}`);
  });
}

startServer();
