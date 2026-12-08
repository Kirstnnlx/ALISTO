import React from "react";
import type { MayaBubbleResult, MayaPose } from "../../lib/utils/resolveMayaState";


import mayaWelcomeImg from "../assets/maya-welcome.jpg";
import mayaThoughtfulImg from "../assets/maya-thoughtful.jpg";
import mayaAlertImg from "../assets/maya-alert.jpg";
import mayaCheerfulImg from "../assets/maya-cheerful.jpg";
import mayaHarvestImg from "../assets/maya-harvest.jpg";

const POSE_IMAGES: Record<MayaPose, string> = {
  joyful: mayaWelcomeImg,
  thoughtful: mayaThoughtfulImg,
  alert: mayaAlertImg,
  cheerful: mayaCheerfulImg,
  harvest: mayaHarvestImg,
};

type MayaSpeechBubbleProps = {
  bubble: MayaBubbleResult;
  onNavigate?: (route: string) => void;
  onDismiss?: (dismissKey: string) => void;
};

export const MayaSpeechBubble: React.FC<MayaSpeechBubbleProps> = ({
  bubble,
  onNavigate,
  onDismiss,
}) => {
  const isAlert = bubble.pose === "alert";

  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
        isAlert
          ? "border-amber-300 bg-amber-50/90 text-amber-950"
          : "border-stone-200 bg-white text-stone-900"
      }`}
    >
      <img
        src={POSE_IMAGES[bubble.pose]}
        alt={`Maya (${bubble.pose})`}
        className="h-14 w-14 shrink-0 rounded-xl object-cover bg-stone-100"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm leading-snug">{bubble.message}</p>

          {bubble.dismissKey && onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(bubble.dismissKey!)}
              aria-label="I-dismiss ang mensahe"
              className="shrink-0 rounded-md px-1.5 py-0.5 text-xs text-stone-400 hover:bg-stone-100 hover:text-stone-600"
            >
              ✕
            </button>
          )}
        </div>

        {(bubble.ctaLabel && bubble.targetRoute && onNavigate) && (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate(bubble.targetRoute!)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                isAlert
                  ? "bg-amber-700 text-white hover:bg-amber-800"
                  : "bg-emerald-700 text-white hover:bg-emerald-800"
              }`}
            >
              {bubble.ctaLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};