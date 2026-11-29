import React from 'react';

export function getCaptureModeLabel(captureMode, hasWisprApiKey) {
  if (captureMode === 'wispr_desktop') return 'Wispr Desktop + Mic';
  if (captureMode === 'wispr_api') return hasWisprApiKey ? 'Wispr API Live' : 'Wispr API (No Key)';
  return 'Browser Voice';
}

export function ApiKeyPanel({ isOpen, onClose, settings, onChange, envKeys }) {
  if (!isOpen) return null;

  return (
    <div id="fm-capture-settings" className="card p-5 mb-6 fade-in border-zinc-300 scroll-mt-6">
      <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-zinc-100">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Capture &amp; Model Settings</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Wispr Desktop + Mic is recommended for zero-key dictation alongside live silence tracking.
          </p>
        </div>
        <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
          Done
        </button>
      </div>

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
          <label className="block font-medium text-zinc-700 mb-1.5">
            Wispr Flow API Key <span className="text-xs font-normal text-zinc-400">(Optional)</span>
          </label>
          <input
            type="password"
            value={settings.wisprKey}
            onChange={(e) => onChange({ ...settings, wisprKey: e.target.value })}
            placeholder={envKeys.wispr ? 'Configured via server .env' : 'fl-… (only needed for Wispr API mode)'}
            className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
          />
        </div>

        <div>
          <label className="block font-medium text-zinc-700 mb-1.5">LLM Provider</label>
          <select
            value={settings.llmProvider}
            onChange={(e) => onChange({ ...settings, llmProvider: e.target.value })}
            className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
          >
            <option value="gemini">Google Gemini</option>
            <option value="openai">OpenAI</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-zinc-700 mb-1.5">
            {settings.llmProvider === 'openai' ? 'OpenAI' : 'Gemini'} API Key
          </label>
          <input
            type="password"
            value={settings.llmProvider === 'openai' ? settings.openaiKey : settings.geminiKey}
            onChange={(e) =>
              onChange(
                settings.llmProvider === 'openai'
                  ? { ...settings, openaiKey: e.target.value }
                  : { ...settings, geminiKey: e.target.value }
              )
            }
            placeholder={
              settings.llmProvider === 'openai'
                ? envKeys.openai ? 'Configured via server .env' : 'sk-… (leave blank for Keyless Fallback)'
                : envKeys.gemini ? 'Configured via server .env' : 'AQ… or AIza… (leave blank for Keyless Fallback)'
            }
            className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
          />
        </div>

        <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-zinc-100">
          <span className="text-xs text-zinc-500">Keys are stored in your browser&apos;s localStorage only.</span>
          <button
            type="button"
            onClick={() => onChange({ ...settings, geminiKey: '', openaiKey: '', wisprKey: '' })}
            className="text-xs text-red-600 hover:text-red-800 font-medium"
          >
            Clear all keys
          </button>
        </div>
      </div>
    </div>
  );
}
