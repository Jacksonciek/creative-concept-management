"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Upload } from "tus-js-client";
import { deleteMedia, registerUpload, reorderMedia, retryMedia, setCover, updateCaption } from "@/app/admin/actions";
import { publicEnv } from "@/lib/env";
import type { UploadLimits } from "@/lib/media/storage";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { ConfirmButton } from "./confirm-dialog";

export type AdminMediaItem = {
  id: string;
  kind: "image" | "video";
  status: "pending" | "processing" | "ready" | "failed";
  error: string | null;
  thumbnailUrl: string | null;
  caption: { id: string; en: string; "zh-CN": string };
};

// Must match the `originals` bucket allowed_mime_types (supabase/migrations/..._storage.sql).
// The worker re-checks the real file content (CLAUDE.md 6.7).
const TYPES: Record<string, { kind: "image" | "video"; ext: string }> = {
  "image/jpeg": { kind: "image", ext: "jpg" },
  "image/png": { kind: "image", ext: "png" },
  "image/webp": { kind: "image", ext: "webp" },
  "video/mp4": { kind: "video", ext: "mp4" },
  "video/quicktime": { kind: "video", ext: "mov" },
  "video/webm": { kind: "video", ext: "webm" },
};

type Progress = { name: string; percent: number; failed?: boolean };

export function MediaManager({
  eventId,
  coverId,
  items,
  limits,
}: {
  eventId: string;
  coverId: string | null;
  items: AdminMediaItem[];
  limits: UploadLimits;
}) {
  const t = useTranslations("Admin.media");
  const router = useRouter();
  const [uploads, setUploads] = useState<Record<string, Progress>>({});
  const [messages, setMessages] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  // Poll while the worker still has items to process.
  const busy = items.some((i) => i.status === "pending" || i.status === "processing");
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [busy, router]);

  const run = (action: () => Promise<{ ok: boolean }>) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setMessages([t("error")]);
      router.refresh();
    });

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setMessages([]);
    const supabase = createBrowserSupabase();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return router.refresh();

    const errors: string[] = [];
    await Promise.all(
      [...files].map(async (file) => {
        const type = TYPES[file.type];
        if (!type) return errors.push(t("unsupported", { name: file.name }));
        if (file.size > (type.kind === "image" ? limits.imageBytes : limits.videoBytes)) {
          return errors.push(t("tooLarge", { name: file.name }));
        }
        const key = crypto.randomUUID();
        const path = `${eventId}/${key}.${type.ext}`;
        setUploads((u) => ({ ...u, [key]: { name: file.name, percent: 0 } }));
        try {
          await uploadResumable(file, path, session.access_token, (percent) =>
            setUploads((u) => ({ ...u, [key]: { name: file.name, percent } })),
          );
          const result = await registerUpload(eventId, path, type.kind);
          if (!result.ok) throw new Error("register");
          setUploads((u) => {
            const rest = { ...u };
            delete rest[key];
            return rest;
          });
        } catch {
          setUploads((u) => ({ ...u, [key]: { name: file.name, percent: 0, failed: true } }));
        }
      }),
    );
    setMessages(errors);
    router.refresh();
  }

  const move = (index: number, delta: number) => {
    const ids = items.map((i) => i.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    run(() => reorderMedia(eventId, ids));
  };

  return (
    <div className="mt-8 space-y-8">
      <div className="rounded-2xl border border-dashed border-border p-6">
        <label className="block">
          <span className="font-medium text-text-strong">{t("upload")}</span>
          <input
            type="file"
            multiple
            accept={Object.keys(TYPES).join(",")}
            onChange={(e) => {
              void onFiles(e.target.files);
              e.target.value = "";
            }}
            className="mt-3 block w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-accent/20 file:px-4 file:py-2 file:text-accent"
          />
        </label>
        <p className="mt-2 text-xs text-muted">
          {t("uploadHint", { imageMb: limits.imageBytes / 1048576, videoMb: limits.videoBytes / 1048576 })}
        </p>
        <ul className="mt-4 space-y-2" aria-live="polite">
          {Object.entries(uploads).map(([key, u]) => (
            <li key={key} className="text-sm">
              {u.failed ? (
                <span className="text-red-300">{t("uploadFailed", { name: u.name })}</span>
              ) : (
                <>
                  <span>{t("uploading", { name: u.name, percent: u.percent })}</span>
                  <progress value={u.percent} max={100} className="ml-3 h-1.5 w-40 align-middle" />
                </>
              )}
            </li>
          ))}
          {messages.map((m) => (
            <li key={m} role="alert" className="text-sm text-red-300">
              {m}
            </li>
          ))}
        </ul>
      </div>

      {items.length === 0 ? (
        <p className="text-muted">{t("empty")}</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <li key={item.id} className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="relative aspect-video bg-black/40">
                {item.thumbnailUrl ? (
                  // Admin preview only; public pages use next/image.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-sm text-muted">{t(item.kind)}</span>
                )}
                <span className="absolute left-2 top-2 flex gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${statusClass(item.status)}`}>{t(`status.${item.status}`)}</span>
                  {coverId === item.id && <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-canvas">{t("isCover")}</span>}
                </span>
              </div>
              <div className="space-y-3 p-4">
                {item.status === "failed" && (
                  <div className="text-sm">
                    {item.error && <p className="text-red-300">{item.error}</p>}
                    <button type="button" disabled={pending} onClick={() => run(() => retryMedia(item.id))} className="mt-1 text-accent hover:underline">
                      {t("retry")}
                    </button>
                  </div>
                )}
                <CaptionEditor item={item} disabled={pending} onSave={(caption) => run(() => updateCaption(item.id, caption))} />
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <button type="button" disabled={pending || index === 0} onClick={() => move(index, -1)} className="rounded-lg border border-border px-2 py-1 disabled:opacity-40" aria-label={t("moveUp")}>
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={pending || index === items.length - 1}
                    onClick={() => move(index, 1)}
                    className="rounded-lg border border-border px-2 py-1 disabled:opacity-40"
                    aria-label={t("moveDown")}
                  >
                    ↓
                  </button>
                  {item.kind === "image" && item.status === "ready" && coverId !== item.id && (
                    <button type="button" disabled={pending} onClick={() => run(() => setCover(eventId, item.id))} className="rounded-lg border border-border px-2 py-1">
                      {t("setCover")}
                    </button>
                  )}
                  <span className="ml-auto">
                    <ConfirmButton
                      label={t("delete")}
                      title={t("deleteConfirmTitle")}
                      body={t("deleteConfirmBody")}
                      cancelLabel={t("cancel")}
                      confirmLabel={t("confirmDelete")}
                      disabled={pending}
                      onConfirm={() => run(() => deleteMedia(item.id))}
                    />
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CaptionEditor({
  item,
  disabled,
  onSave,
}: {
  item: AdminMediaItem;
  disabled: boolean;
  onSave: (caption: AdminMediaItem["caption"]) => void;
}) {
  const t = useTranslations("Admin.media");
  const missing = useTranslations("Admin.eventForm")("missing");
  const [caption, setCaption] = useState(item.caption);
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs text-muted">{t("caption")}</legend>
      {(["id", "en", "zh-CN"] as const).map((lang) => (
        <label key={lang} className="flex items-center gap-2 text-xs">
          <span className="w-10 shrink-0 text-muted">{lang === "zh-CN" ? "中文" : lang.toUpperCase()}</span>
          <input
            lang={lang}
            value={caption[lang]}
            maxLength={500}
            placeholder={lang !== "id" && !caption[lang] ? missing : undefined}
            onChange={(e) => setCaption((c) => ({ ...c, [lang]: e.target.value }))}
            className="input py-1 text-sm"
          />
        </label>
      ))}
      <button type="button" disabled={disabled} onClick={() => onSave(caption)} className="text-xs text-accent hover:underline">
        {t("saveCaption")}
      </button>
    </fieldset>
  );
}

function statusClass(status: AdminMediaItem["status"]) {
  if (status === "ready") return "bg-emerald-500/20 text-emerald-200";
  if (status === "failed") return "bg-red-500/25 text-red-200";
  return "bg-amber-500/20 text-amber-100";
}

/** Resumable (TUS) upload straight to the private originals bucket (CLAUDE.md 6.7). */
function uploadResumable(file: File, objectName: string, accessToken: string, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const upload = new Upload(file, {
      // With a hosted project, the direct storage hostname (<ref>.storage.supabase.co) is faster.
      endpoint: `${publicEnv.supabaseUrl}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${accessToken}`, "x-upsert": "false" },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: { bucketName: "originals", objectName, contentType: file.type, cacheControl: "3600" },
      chunkSize: 6 * 1024 * 1024, // required by Supabase
      onError: reject,
      onProgress: (sent, total) => onProgress(Math.round((sent / total) * 100)),
      onSuccess: () => resolve(),
    });
    upload.start();
  });
}
