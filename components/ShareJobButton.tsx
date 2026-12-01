"use client";

import { useState, useCallback, useRef, useEffect, type MouseEvent } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ShareJobButtonProps {
  jobId: string;
  jobTitle?: string;
  variant?: "outline" | "ghost";
  size?: "sm" | "default" | "icon";
  className?: string;
}

/**
 * Fallback clipboard copy using a temporary readonly textarea for environments
 * where `navigator.clipboard.writeText` is unavailable or blocked.
 */
function copyWithExecCommand(text: string): boolean {
  if (typeof document === "undefined" || !document.body) return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.width = "2em";
  textarea.style.height = "2em";
  textarea.style.padding = "0";
  textarea.style.border = "none";
  textarea.style.outline = "none";
  textarea.style.boxShadow = "none";
  textarea.style.background = "transparent";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";

  const previousActiveElement =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  document.body.appendChild(textarea);

  let success = false;
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    success = document.execCommand("copy");
  } catch {
    success = false;
  } finally {
    document.body.removeChild(textarea);
    if (previousActiveElement && typeof previousActiveElement.focus === "function") {
      try {
        previousActiveElement.focus({ preventScroll: true });
      } catch {
        // Ignore focus restoration errors
      }
    }
  }

  return success;
}

/**
 * Writes text to the clipboard directly within the click gesture so it never
 * loses user activation or window focus to `navigator.share`.
 */
async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  return copyWithExecCommand(text);
}

export default function ShareJobButton({
  jobId,
  jobTitle,
  variant = "ghost",
  size = "icon",
  className = "",
}: ShareJobButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const showCopiedFeedback = useCallback(() => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }
    setCopied(true);
    resetTimerRef.current = setTimeout(() => {
      setCopied(false);
      resetTimerRef.current = null;
    }, 2000);
  }, []);

  const handleShare = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (typeof window === "undefined" || !jobId) return;

      const url = `${window.location.origin}/jobs/${jobId}`;

      void copyTextToClipboard(url).then((didCopy) => {
        if (didCopy) {
          showCopiedFeedback();
          return;
        }

        try {
          window.prompt("Copy this job link:", url);
        } catch {
          // Ignore if prompt is blocked by sandboxed iframe
        }
      });
    },
    [jobId, showCopiedFeedback]
  );

  const defaultLabel = jobTitle ? `Copy share link for ${jobTitle}` : "Copy job link";

  return (
    <span className="relative inline-flex shrink-0">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleShare}
        className={cn(
          className,
          copied && "border-emerald-300 bg-emerald-50 text-emerald-600"
        )}
        title={copied ? "Link copied!" : defaultLabel}
        aria-label={copied ? "Link copied" : defaultLabel}
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" />
        ) : (
          <Share2 className="h-4 w-4" />
        )}
      </Button>
      {copied && (
        <span
          role="status"
          aria-live="polite"
          style={{ color: "#ffffff" }}
          className="pointer-events-none absolute -top-8 right-0 z-50 whitespace-nowrap rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold shadow-sm"
        >
          Copied!
        </span>
      )}
    </span>
  );
}
