import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { TutorialStep } from '../engine/tutorialSteps';

interface TutorialOverlayProps {
  isOpen: boolean;
  steps: TutorialStep[];
  stepIndex: number;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onFinish: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  isOpen,
  steps,
  stepIndex,
  onNext,
  onBack,
  onSkip,
  onFinish,
}) => {
  const step = steps[stepIndex];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: 320,
    height: 170,
  });
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex >= steps.length - 1) {
          onFinish();
        } else {
          onNext();
        }
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, stepIndex, steps.length, onNext, onBack, onSkip, onFinish]);

  useEffect(() => {
    if (!isOpen || !step) return;

    const findTargetEl = (): HTMLElement | null => {
      const primary = document.querySelector(
        `[data-tutorial-target="${step.targetId}"]`
      ) as HTMLElement | null;
      if (primary) return primary;
      if (step.fallbackTargetId) {
        return document.querySelector(
          `[data-tutorial-target="${step.fallbackTargetId}"]`
        ) as HTMLElement | null;
      }
      return null;
    };

    const measure = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const el = findTargetEl();
      if (!el) {
        setTargetRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
        right: r.right,
        bottom: r.bottom,
      });
    };

    const el = findTargetEl();
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 12 || r.bottom > window.innerHeight - 12) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    const rafId = window.requestAnimationFrame(measure);
    const settleTimer = window.setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, step]);

  useLayoutEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setCardSize({ width: r.width, height: r.height });
    }
  }, [isOpen, stepIndex, viewport.width]);

  if (!isOpen || !step) return null;

  const isLastStep = stepIndex >= steps.length - 1;
  const margin = 12;
  const pad = 8;
  const cardW = Math.min(328, viewport.width - 24);
  const cardH = cardSize.height;

  let cardLeft = Math.round((viewport.width - cardW) / 2);
  let cardTop = Math.round((viewport.height - cardH) / 2);

  if (targetRect) {
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const clampedX = Math.max(
      12,
      Math.min(viewport.width - cardW - 12, Math.round(targetCenterX - cardW / 2))
    );

    const spaceBelow = viewport.height - targetRect.bottom - pad - margin;
    const spaceAbove = targetRect.top - pad - margin;

    if (step.placement === 'bottom' && spaceBelow >= cardH + 12) {
      cardLeft = clampedX;
      cardTop = Math.round(targetRect.bottom + pad + margin);
    } else if (step.placement === 'top' && spaceAbove >= cardH + 12) {
      cardLeft = clampedX;
      cardTop = Math.round(targetRect.top - pad - margin - cardH);
    } else if (spaceBelow >= cardH + 12) {
      cardLeft = clampedX;
      cardTop = Math.round(targetRect.bottom + pad + margin);
    } else if (spaceAbove >= cardH + 12) {
      cardLeft = clampedX;
      cardTop = Math.round(targetRect.top - pad - margin - cardH);
    } else if (viewport.width >= 640) {
      cardLeft = viewport.width - cardW - 24;
      cardTop = Math.max(16, viewport.height - cardH - 24);
    } else {
      cardLeft = 12;
      cardTop = Math.max(12, viewport.height - cardH - 12);
    }
  }

  return (
    <div
      data-testid="tutorial-overlay"
      data-tutorial-step={step.id}
      className="fixed inset-0 z-50"
    >
      <div
        aria-hidden="true"
        className={`fixed inset-0 ${targetRect ? 'bg-transparent' : 'bg-[#080a0e]/70'}`}
      />

      {targetRect && (
        <div
          aria-hidden="true"
          data-testid="tutorial-spotlight"
          className="pointer-events-none fixed rounded-lg border border-sky-400/70 transition-all duration-200"
          style={{
            top: Math.max(4, targetRect.top - pad),
            left: Math.max(4, targetRect.left - pad),
            width: Math.min(viewport.width - 8, targetRect.width + pad * 2),
            height: Math.min(viewport.height - 8, targetRect.height + pad * 2),
            boxShadow: '0 0 0 9999px rgba(8, 10, 14, 0.62)',
          }}
        />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-step-title"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardW,
        }}
        className="fixed z-10 rounded-lg border border-white/15 bg-[#131722] p-4 text-slate-100 shadow-2xl shadow-black/60 transition-all duration-200"
      >
        <div className="flex items-center justify-between text-[11px] font-mono-typing text-slate-400">
          <span className="text-sky-400 font-medium">
            {stepIndex + 1} / {steps.length}
          </span>
          <span>{step.tabLabel}</span>
        </div>

        <h2
          id="tutorial-step-title"
          className="mt-2 text-sm font-semibold text-white"
        >
          {step.title}
        </h2>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {step.summary}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="tutorial-skip-btn"
            onClick={onSkip}
            className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:border-white/25 hover:text-slate-100 transition-colors cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                data-testid="tutorial-back-btn"
                onClick={onBack}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
            )}

            {!isLastStep ? (
              <button
                type="button"
                data-testid="tutorial-next-btn"
                onClick={onNext}
                className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="tutorial-finish-btn"
                onClick={onFinish}
                className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
