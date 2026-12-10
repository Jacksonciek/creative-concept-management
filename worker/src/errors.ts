/**
 * Errors shown to staff in the admin (Indonesian only, CLAUDE.md 9.13). `message` is the
 * staff-facing text stored in `media.error`; the cause is logged, not shown.
 */
export class JobError extends Error {
  constructor(
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
  }
}

export const MESSAGES = {
  invalidImage: "File bukan gambar yang valid (format yang didukung: JPG, PNG, WebP).",
  invalidVideo: "File bukan video yang valid (format yang didukung: MP4, MOV, WebM).",
  tooManyAttempts: "Pemrosesan gagal berulang kali. Coba unggah ulang file ini.",
  failed: "Gagal memproses file. Coba lagi.",
};
