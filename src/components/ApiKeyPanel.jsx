import React, { useState } from 'react';

export function getCaptureModeLabel(captureMode, hasWisprApiKey) {
  if (captureMode === 'wispr_desktop') return 'Wispr Desktop + Mic';
  if (captureMode === 'wispr_api') return hasWisprApiKey ? 'Wispr API Live' : 'Wispr API (No Key)';
  return 'Browser Voice';
}

export function ApiKeyPanel({ isOpen, onClose, settings, onChange, envKeys, focusTarget = 'capture-mode' }) {
  const [showLlmKey, setShowLlmKey] = useState(false);

  if (!isOpen) return null;

  const isOpenAi = settings.llmProvider === 'openai';
  const browserKey = isOpenAi ? settings.openaiKey : settings.geminiKey;
  const hasBrowserLlmKey = Boolean(browserKey?.trim());
  const hasEnvLlmKey = Boolean(isOpenAi ? envKeys?.openai : envKeys?.gemini);
  const hasActiveLlmKey = hasBrowserLlmKey || hasEnvLlmKey;

  const providerName = isOpenAi ? 'OpenAI' : 'Google Gemini';
  const acquireUrl = isOpenAi ? 'https://platform.openai.com/api-keys' : 'https://aistudio.google.com/apikey';
  const acquireLabel = isOpenAi ? 'OpenAI Platform' : 'Google AI Studio';

  return (
    <div id="fm-capture-settings" className="card p-5 mb-6 fade-in border-zinc-300 scroll-mt-6">
      <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-zinc-100">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-900">Capture &amp; Model Settings</h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200/80">
              BYOK Ready
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Fluency Mirror uses a Bring Your Own Key architecture. Evaluators can test offline fallback immediately or paste a personal LLM key below.
          </p>
        </div>
        <button type="button" onClick={onClose} className="btn btn-ghost btn-sm shrink-0">
          Done
        </button>
      </div>

      {/* Adaptive BYOK Status Strip */}
      {!hasActiveLlmKey ? (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
          <div className="text-amber-950 leading-relaxed">
            <span className="font-semibold">No LLM key configured yet.</span>{' '}
            Local rule-based scoring is active — paste your own {providerName} key below to unlock full AI coaching &amp; tailored drills.
          </div>
          <a
            href={acquireUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-2 shrink-0"
          >
            Get {isOpenAi ? 'OpenAI' : 'free Gemini'} key ↗
          </a>
        </div>
      ) : (
        <div className="mb-4 px-3.5 py-2 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>
              {hasBrowserLlmKey ? (
                <><strong>{providerName} BYOK key active</strong> · Saved only in your browser&apos;s <code className="text-[11px]">localStorage</code>.</>
              ) : (
                <><strong>{providerName} key configured via server <code className="text-[11px]">.env</code></strong> · Paste your own key below anytime to override.</>
              )}
            </span>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 text-sm">
        <div>
          <label htmlFor="fm-capture-mode-select" className="block font-medium text-zinc-700 mb-1.5">
            Speech Capture Mode
          </label>
          <select
            id="fm-capture-mode-select"
            value={settings.captureMode}
            onChange={(e) => onChange({ ...settings, captureMode: e.target.value })}
            className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="wispr_desktop">Wispr Desktop + Mic (Recommended)</option>
            <option value="browser_voice">Browser Voice (No Wispr Needed)</option>
            <option value="wispr_api">Wispr Flow API (Requires fl-… Key)</option>
          </select>
          <p className="text-xs text-zinc-500 mt-1">
            {settings.captureMode === 'wispr_desktop'
              ? 'Recommended: browser tracks mic freezes while Wispr Flow desktop types clean text.'
              : settings.captureMode === 'browser_voice'
                ? 'Uses browser Web Speech API directly without external dictation apps.'
                : 'Streams 16kHz PCM chunks to Wispr Flow WebSocket API using your BYOK key.'}
          </p>
        </div>

        <div>
          <label htmlFor="fm-wispr-key-input" className="block font-medium text-zinc-700 mb-1.5">
            Wispr Flow API Key <span className="text-xs font-normal text-zinc-400">(Optional)</span>
          </label>
          <input
            id="fm-wispr-key-input"
            type="password"
            value={settings.wisprKey}
            onChange={(e) => onChange({ ...settings, wisprKey: e.target.value })}
            placeholder={envKeys.wispr ? 'Configured via server .env' : 'fl-… (only needed for Wispr API mode)'}
            className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <p className="text-xs text-zinc-500 mt-1">
            {settings.captureMode === 'wispr_api' ? (
              <>
                Required for direct API streaming — obtain a developer key at{' '}
                <a
                  href="https://platform.wisprflow.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline underline-offset-2 font-medium"
                >
                  platform.wisprflow.ai
                </a>.
              </>
            ) : (
              'Not required when using Wispr Desktop + Mic or Browser Voice.'
            )}
          </p>
        </div>

        <div>
          <label htmlFor="fm-llm-provider-select" className="block font-medium text-zinc-700 mb-1.5">
            LLM Provider <span className="text-xs font-normal text-zinc-400">(BYOK)</span>
          </label>
          <select
            id="fm-llm-provider-select"
            value={settings.llmProvider}
            onChange={(e) => onChange({ ...settings, llmProvider: e.target.value })}
            className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="gemini">Google Gemini (Recommended Free Tier)</option>
            <option value="openai">OpenAI (gpt-4o-mini)</option>
          </select>
          <p className="text-xs text-zinc-500 mt-1">
            Powers Time-to-Point coaching, rewritten scripts, and tailored interviewer probes.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="fm-llm-key-input" className="block font-medium text-zinc-700">
              {isOpenAi ? 'OpenAI' : 'Gemini'} API Key
            </label>
            <span
              className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                hasActiveLlmKey
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                  : 'bg-amber-50 text-amber-800 border border-amber-200/80'
              }`}
            >
              {hasBrowserLlmKey ? 'BYOK Active' : hasEnvLlmKey ? '.env Active' : 'Not Set'}
            </span>
          </div>
          <div className="relative">
            <input
              id="fm-llm-key-input"
              type={showLlmKey ? 'text' : 'password'}
              value={browserKey}
              onChange={(e) =>
                onChange(
                  isOpenAi
                    ? { ...settings, openaiKey: e.target.value }
                    : { ...settings, geminiKey: e.target.value }
                )
              }
              placeholder={
                isOpenAi
                  ? hasEnvLlmKey ? 'Configured via server .env (paste to override)' : 'sk-… (paste OpenAI key here)'
                  : hasEnvLlmKey ? 'Configured via server .env (paste to override)' : 'AIza… or AQ… (paste Gemini key here)'
              }
              className={`w-full bg-white border rounded-lg pl-3 pr-14 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                focusTarget === 'llm-key' && !hasActiveLlmKey ? 'border-blue-400 ring-2 ring-blue-600/15' : 'border-zinc-200'
              }`}
            />
            {browserKey && (
              <button
                type="button"
                onClick={() => setShowLlmKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 px-1.5 py-0.5 rounded"
              >
                {showLlmKey ? 'Hide' : 'Show'}
              </button>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            {isOpenAi ? 'Create an API key at ' : 'Get a free key at '}
            <a
              href={acquireUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 underline underline-offset-2 font-medium"
            >
              {acquireLabel}
            </a>{' '}
            and paste it in this box (auto-saves locally; or set <code className="text-[11px]">{isOpenAi ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY'}</code> in <code className="text-[11px]">.env</code>).
          </p>
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
          <span className="text-xs text-zinc-500">
            Keys never leave your browser except via request headers to analyze your session.
          </span>
          <button
            type="button"
            onClick={() => onChange({ ...settings, geminiKey: '', openaiKey: '', wisprKey: '' })}
            className="text-xs text-red-600 hover:text-red-800 font-medium"
          >
            Clear browser keys
          </button>
        </div>
      </div>
    </div>
  );
}
