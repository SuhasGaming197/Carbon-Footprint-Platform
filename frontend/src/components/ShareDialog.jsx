import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Share2, X, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import ShareableFootprintCard from "@/components/ShareableFootprintCard";

export const SHARE_DIALOG_TEST_IDS = {
  container: "share-dialog-container",
  closeButton: "share-dialog-close",
  downloadButton: "share-dialog-download",
  shareButton: "share-dialog-share",
  copyButton: "share-dialog-copy",
  preview: "share-dialog-preview",
};

export default function ShareDialog({ open, onClose, data }) {
  const cardRef = useRef(null);
  const closeBtnRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      return undefined;
    }
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    // Focus close button when dialog opens for keyboard users
    const t = setTimeout(() => closeBtnRef.current?.focus(), 50);
    // Prevent body scroll while open
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const buildPng = async () => {
    if (!cardRef.current) throw new Error("card not ready");
    return await toPng(cardRef.current, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: "#163A0E",
    });
  };

  const handleDownload = async () => {
    try {
      setBusy(true);
      const url = await buildPng();
      const a = document.createElement("a");
      a.href = url;
      a.download = `verdant-${data?.date || "today"}.png`;
      a.click();
      toast.success("Downloaded.");
    } catch (e) {
      toast.error("Could not generate image.");
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    try {
      setBusy(true);
      const url = await buildPng();
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `verdant-${data?.date || "today"}.png`, {
        type: "image/png",
      });
      const canShare =
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] });
      if (canShare) {
        await navigator.share({
          files: [file],
          title: "My carbon footprint today",
          text: `${Number(data?.total ?? 0).toFixed(1)} kg CO₂e today on Verdant.`,
        });
      } else {
        // Fallback: download
        const a = document.createElement("a");
        a.href = url;
        a.download = `verdant-${data?.date || "today"}.png`;
        a.click();
        toast.success("Native share not available — image downloaded instead.");
      }
    } catch (e) {
      if (e?.name !== "AbortError") {
        toast.error("Could not share image.");
        console.error(e);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      setBusy(true);
      const url = await buildPng();
      const blob = await (await fetch(url)).blob();
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopied(true);
        toast.success("Image copied to clipboard.");
      } else {
        toast.error("Clipboard images not supported in this browser.");
      }
    } catch (e) {
      toast.error("Could not copy image.");
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid={SHARE_DIALOG_TEST_IDS.container}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#163A0E]/70 backdrop-blur-sm earth-fade-up"
      style={{ animationDuration: "300ms" }}
      onClick={onClose}
    >
      <div
        className="relative bg-[#F4F7F0] max-w-[680px] w-[92vw] max-h-[92vh] overflow-y-auto border border-[#C7D6B0]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeBtnRef}
          type="button"
          data-testid={SHARE_DIALOG_TEST_IDS.closeButton}
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-[#3F5236] hover:text-[#2E5F1F] transition-colors duration-200"
          aria-label="Close share dialog"
        >
          <X size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>

        <div className="p-8">
          <p className="earth-overline mb-2">Share today&rsquo;s footprint</p>
          <h3 id="share-dialog-title" className="font-serif text-3xl text-[#1F2A1A] tracking-tight mb-6">
            Your daily card
          </h3>

          {/* Preview — visually scaled to fit, but render at full 1080×1080 */}
          <div
            data-testid={SHARE_DIALOG_TEST_IDS.preview}
            className="bg-[#163A0E]"
            style={{
              width: "100%",
              aspectRatio: "1 / 1",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              style={{
                width: 1080,
                height: 1080,
                transform: "scale(var(--scale))",
                transformOrigin: "top left",
              }}
              ref={(el) => {
                if (!el) return;
                // Continuously match scale to parent width
                const parent = el.parentElement;
                if (parent) {
                  const w = parent.clientWidth;
                  el.style.setProperty("--scale", String(w / 1080));
                }
              }}
            >
              <ShareableFootprintCard ref={cardRef} data={data} />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              data-testid={SHARE_DIALOG_TEST_IDS.copyButton}
              onClick={handleCopy}
              disabled={busy}
              className="earth-btn-ghost flex items-center gap-2"
            >
              {copied ? (
                <Check size={14} strokeWidth={1.5} />
              ) : (
                <Copy size={14} strokeWidth={1.5} />
              )}
              {copied ? "Copied" : "Copy image"}
            </button>
            <button
              type="button"
              data-testid={SHARE_DIALOG_TEST_IDS.downloadButton}
              onClick={handleDownload}
              disabled={busy}
              className="earth-btn-ghost flex items-center gap-2"
            >
              <Download size={14} strokeWidth={1.5} />
              Download
            </button>
            <button
              type="button"
              data-testid={SHARE_DIALOG_TEST_IDS.shareButton}
              onClick={handleShare}
              disabled={busy}
              className="earth-btn flex items-center gap-2"
            >
              <Share2 size={14} strokeWidth={1.5} />
              {busy ? "Working…" : "Share"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
