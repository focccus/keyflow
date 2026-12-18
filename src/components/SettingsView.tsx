import React from 'react';
import type { KeyzenSettings, PracticeMode } from '../engine/keyzen';
import {
  LAYOUT_GROUPS,
  LAYOUT_ORDER,
  LAYOUT_REGISTRY,
  getLayoutDefinition,
} from '../engine/layouts';

interface SettingsViewProps {
  settings: KeyzenSettings;
  onUpdateSettings: (patch: Partial<KeyzenSettings>) => void;
  onBackToTrainer: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onBackToTrainer,
}) => {
  return (
    <div
      data-tutorial-target="settings-controls"
      className="mx-auto w-full max-w-[760px] space-y-8"
    >
      <div className="flex items-end justify-between border-b border-white/[0.06] pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">Speed &amp; Keyflow Configuration</h1>
          <p className="mt-1 text-sm text-slate-400">
            Customize target typing speed, mastery thresholds, session timer, and keyboard layout.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToTrainer}
          className="rounded-md border border-sky-400/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Back to Trainer
        </button>
      </div>

      {/* Speed & Pacing */}
      <section
        data-tutorial-target="settings-speed-timer"
        className="space-y-6 pb-6 border-b border-white/[0.06]"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Speed &amp; Timer
        </h2>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="target-wpm-slider" className="font-medium text-slate-200">
              Target Speed (WPM)
            </label>
            <span className="font-mono-typing tabular-nums text-sky-400 font-semibold">
              {settings.targetWpm === 0 ? 'Off (Free Pace)' : `${settings.targetWpm} WPM`}
            </span>
          </div>
          <input
            id="target-wpm-slider"
            type="range"
            min={0}
            max={120}
            step={5}
            value={settings.targetWpm}
            onChange={(e) => onUpdateSettings({ targetWpm: Number(e.target.value) })}
            className="w-full accent-sky-400 cursor-pointer"
          />
          <p className="text-xs text-slate-500">
            Sets your pace benchmark ({settings.targetWpm > 0 ? `${Math.round(12000 / settings.targetWpm)} ms per keystroke` : 'no latency limit'}).
          </p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-200">
              Require Target Speed for Streak Mastery
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              When enabled, keystrokes slower than your Target WPM do not advance the consecutive streak.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.requireTargetWpmForStreak}
            aria-label="Require Target Speed for Streak Mastery"
            onClick={() =>
              onUpdateSettings({
                requireTargetWpmForStreak: !settings.requireTargetWpmForStreak,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              settings.requireTargetWpmForStreak
                ? 'border-sky-400/50 bg-sky-500'
                : 'border-white/15 bg-white/[0.06]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.requireTargetWpmForStreak ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div>
          <div className="text-sm font-medium text-slate-200 mb-2">Session Duration</div>
          <div className="inline-flex flex-wrap items-center gap-0.5 rounded-md border border-white/10 p-0.5 text-xs">
            {[
              { label: 'Zen (Endless)', value: 0 },
              { label: '30s', value: 30 },
              { label: '60s', value: 60 },
              { label: '120s', value: 120 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ durationSeconds: opt.value })}
                className={`rounded px-3 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  settings.durationSeconds === opt.value
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Adaptive Progression */}
      <section
        data-tutorial-target="settings-progression"
        className="space-y-6 pb-6 border-b border-white/[0.06]"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Keyflow Progression
        </h2>

        <div>
          <div className="text-sm font-medium text-slate-200 mb-2">Practice Mode</div>
          <div className="inline-flex flex-wrap items-center gap-0.5 rounded-md border border-white/10 p-0.5 text-xs">
            {(
              [
                { id: 'drills', label: 'Adaptive Drills' },
                { id: 'words', label: 'Unlocked Words (Auto EN/DE)' },
                { id: 'speedtest', label: 'Speed Test Stream' },
              ] as { id: PracticeMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateSettings({ mode: m.id })}
                className={`rounded px-3 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  settings.mode === m.id
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium text-slate-200 mb-2">
            Consecutive Hits Required Per Key
          </div>
          <div className="inline-flex items-center gap-0.5 rounded-md border border-white/10 p-0.5 text-xs font-mono-typing">
            {[5, 10, 15, 20].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => onUpdateSettings({ consecutiveTarget: val })}
                className={`rounded px-3.5 py-1.5 transition-colors cursor-pointer ${
                  settings.consecutiveTarget === val
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="chunk-length-slider" className="font-medium text-slate-200">
              Drill Chunk Length
            </label>
            <span className="font-mono-typing tabular-nums text-sky-400 font-semibold">
              {settings.wordLength} chars
            </span>
          </div>
          <input
            id="chunk-length-slider"
            type="range"
            min={4}
            max={10}
            step={1}
            value={settings.wordLength}
            onChange={(e) => onUpdateSettings({ wordLength: Number(e.target.value) })}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>
      </section>

      {/* Keyboard & Feedback */}
      <section
        data-tutorial-target="settings-keyboard"
        className="space-y-6 pb-4"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Keyboard &amp; Guidance
        </h2>

        <div className="space-y-4">
          <div>
            <div className="text-sm font-medium text-slate-200">Keyboard Layout</div>
            <p className="mt-1 text-xs text-slate-400">
              {getLayoutDefinition(settings.layoutVariant).description}
            </p>
          </div>

          <div className="space-y-3">
            {LAYOUT_GROUPS.map((groupName) => {
              const groupLayouts = LAYOUT_ORDER.map((id) => LAYOUT_REGISTRY[id]).filter(
                (def) => def.group === groupName
              );
              return (
                <div key={groupName} className="space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    {groupName}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {groupLayouts.map((v) => {
                      const isActive = settings.layoutVariant === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => onUpdateSettings({ layoutVariant: v.id })}
                          className={`rounded-md border px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'border-sky-400/50 bg-sky-500 text-slate-950 font-semibold'
                              : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {v.name}
                          {v.formFactor === 'iso' ? ' · ISO' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-200">Physical Key Emulation</div>
            <p className="text-xs text-slate-500 mt-0.5">
              Translate hardware scancodes from your physical keyboard into the selected layout (including Shift and AltGr / Mod3 chords).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.emulateLayout}
            aria-label="Physical Key Emulation"
            onClick={() => onUpdateSettings({ emulateLayout: !settings.emulateLayout })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              settings.emulateLayout
                ? 'border-sky-400/50 bg-sky-500'
                : 'border-white/15 bg-white/[0.06]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.emulateLayout ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-200">On-Screen Keyboard</div>
            <p className="text-xs text-slate-500">
              Display the interactive keyboard beneath the typing line.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showKeyboard}
            aria-label="On-Screen Keyboard"
            onClick={() => onUpdateSettings({ showKeyboard: !settings.showKeyboard })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              settings.showKeyboard
                ? 'border-sky-400/50 bg-sky-500'
                : 'border-white/15 bg-white/[0.06]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.showKeyboard ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-200">Translucent Finger Guidance</div>
            <p className="text-xs text-slate-500">
              Show animated hands hovering over home keys and reaching for each target.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showHands}
            aria-label="Translucent Finger Guidance"
            onClick={() => onUpdateSettings({ showHands: !settings.showHands })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              settings.showHands
                ? 'border-sky-400/50 bg-sky-500'
                : 'border-white/15 bg-white/[0.06]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.showHands ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-200">Mechanical Key Sounds</div>
            <p className="text-xs text-slate-500">
              Offline Web Audio click, error clack, and level-up chime.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            aria-label="Mechanical Key Sounds"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              settings.soundEnabled
                ? 'border-sky-400/50 bg-sky-500'
                : 'border-white/15 bg-white/[0.06]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>
    </div>
  );
};
