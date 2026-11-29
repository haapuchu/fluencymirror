import React, { useEffect, useState } from 'react';

function WisprMark({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 126 125" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M8.98429 0.374C4.02176 0.374 0 4.38778 0 9.34047V115.66C0 120.613 4.02176 124.626 8.98429 124.626C13.9468 124.626 17.9686 120.613 17.9686 115.66V9.34047C17.9686 4.38778 13.9468 0.374 8.98429 0.374Z" fill="currentColor" />
      <path d="M62.9648 20.6982C58.0022 20.6982 53.9805 24.712 53.9805 29.6647V94.4925C53.9805 99.4452 58.0022 103.459 62.9648 103.459C67.9273 103.459 71.9491 99.4452 71.9491 94.4925V29.6647C71.9491 24.712 67.9273 20.6982 62.9648 20.6982Z" fill="currentColor" />
      <path d="M35.9765 57.2829C31.0139 57.2829 26.9922 61.2967 26.9922 66.2494V103.206C26.9922 108.159 31.0139 112.172 35.9765 112.172C40.939 112.172 44.9608 108.159 44.9608 103.206V66.2494C44.9608 61.2967 40.939 57.2829 35.9765 57.2829Z" fill="currentColor" />
      <path d="M116.943 0.374C111.981 0.374 107.959 4.38778 107.959 9.34047V115.66C107.959 120.613 111.981 124.626 116.943 124.626C121.906 124.626 125.928 120.613 125.928 115.66V9.34047C125.928 4.38778 121.906 0.374 116.943 0.374Z" fill="currentColor" />
      <path d="M89.955 57.2829C84.9925 57.2829 80.9707 61.2967 80.9707 66.2494V103.206C80.9707 108.159 84.9925 112.172 89.955 112.172C94.9175 112.172 98.9393 108.159 98.9393 103.206V66.2494C98.9393 61.2967 94.9175 57.2829 89.955 56.9089Z" fill="currentColor" />
    </svg>
  );
}

export function ScenarioSetup({
  scenarios,
  selectedScenario,
  onSelectScenario,
  activeFilter,
  onChangeFilter,
  whisperMode,
  onToggleWhisperMode,
  languageCode,
  onChangeLanguageCode,
  captureModeLabel,
  isWisprDesktop,
  hasLlmKey = false,
  onOpenSettings,
  onOpenLlmSettings,
  dictionaryContext,
  resumeText,
  onChangeResumeText,
  jobUrl,
  onChangeJobUrl,
  jobText,
  onChangeJobText,
  onFetchJobUrl,
  jobFetching,
  jobFetchError,
  jobFetchSuccess,
  onExtractContext,
  onLoadDemoProfile,
  contextLoading,
  contextSummary,
  onClearProfile,
  analyzing,
  onStartSpeaking,
  onRunSampleDemo,
  highlightProfile = false,
}) {
  const [termsExpanded, setTermsExpanded] = useState(false);

  const tailoredScenarios = scenarios.filter((s) => s.isTailored);
  const tailoredCount = tailoredScenarios.length;

  useEffect(() => {
    if (activeFilter === 'Tailored' && tailoredCount === 0) {
      onChangeFilter('All');
    }
  }, [activeFilter, onChangeFilter, tailoredCount]);

  const filterTabs = [
    { key: 'All', label: 'All' },
    ...(tailoredCount > 0 ? [{ key: 'Tailored', label: 'Tailored', count: tailoredCount }] : []),
    { key: 'Placement', label: 'Placement', category: 'Campus Placement' },
    { key: 'Standup', label: 'Standup', category: 'US Client Standup' },
    { key: 'Behavioral', label: 'Behavioral', category: 'HR Behavioral' },
  ];

  const visibleScenarios = scenarios.filter((item) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Tailored') return Boolean(item.isTailored);
    const tab = filterTabs.find((t) => t.key === activeFilter);
    return tab?.category ? item.category === tab.category : true;
  });

  const handlePdfUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      onExtractContext({ pdfError: 'PDF file exceeds the 10 MB limit. Upload a smaller PDF or paste your resume text.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      onExtractContext({ resumeText: '', pdfBase64: base64 });
    };
    reader.onerror = () => {
      onExtractContext({ pdfError: 'Unable to read the selected PDF file.' });
    };
    reader.readAsDataURL(file);
  };

  const hasContextInput = Boolean(resumeText.trim() || jobText.trim());
  const isSynced = Boolean(contextSummary || dictionaryContext.length > 0 || tailoredCount > 0);
  const hasSavedProfile = Boolean(jobUrl.trim() || hasContextInput || isSynced);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start fade-in">
      {/* Left Column (~60%): Unified Studio Practice Deck */}
      <section className="lg:col-span-7">
        <div className="card overflow-hidden">
          {/* Compact Brand Accent Visual Strip inside Setup Deck Header */}
          <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-slate-200/80 bg-gradient-to-r from-slate-50/90 via-white to-blue-50/40 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-950 tracking-tight">
                    Choose a 45-Second Drill
                  </h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200/80">
                    Blind Capture
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Speak with text hidden so real pauses and crutches appear on playback.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onChangeFilter(tab.key)}
                  className={`cat-pill inline-flex items-center gap-1.5 ${activeFilter === tab.key ? 'active' : ''}`}
                >
                  <span>{tab.label}</span>
                  {tab.count ? (
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full tabular-nums ${
                        activeFilter === tab.key ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          {/* Drill List */}
          <div className="p-3.5 sm:px-5 sm:py-3.5 space-y-2 bg-white">
            {visibleScenarios.map((item) => {
              const isSelected = selectedScenario?.id === item.id;
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectScenario(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectScenario(item);
                    }
                  }}
                  className={`rounded-xl px-3.5 py-3 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/30 ring-1 ring-blue-600/15 shadow-sm'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="badge badge-neutral">{item.category}</span>
                      {item.isTailored && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200">
                          Tailored
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-zinc-500 font-medium tabular-nums">
                        {item.targetSec}s
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded-full flex items-center justify-center border transition-colors ${
                          isSelected
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-zinc-300 bg-white'
                        }`}
                      >
                        {isSelected && (
                          <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <polyline points="3.5 8.5 6.5 11.5 12.5 5" />
                          </svg>
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="font-semibold text-sm text-zinc-950">{item.title}</div>
                  <p className="text-xs text-zinc-600 mt-0.5 leading-snug line-clamp-2">{item.prompt}</p>
                </div>
              );
            })}
          </div>

          {/* Integrated Capture Settings & Launch Dock */}
          <div className="border-t border-zinc-200 bg-zinc-50/80 px-4 py-3.5 sm:px-5 sm:py-4 space-y-3">
            {/* Capture Mode & Whisper Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-zinc-700">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-zinc-900 text-white">
                  <WisprMark size={10} />
                </span>
                <span>
                  <strong className="text-zinc-950">{captureModeLabel}</strong>
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Ready
                </span>
                {isWisprDesktop && (
                  <span className="badge badge-success">Primary</span>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-zinc-600 hover:text-zinc-950 font-medium underline underline-offset-2"
              >
                Switch capture mode
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-zinc-200/80">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <div
                  className={`toggle-track ${whisperMode ? 'on' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onToggleWhisperMode(!whisperMode);
                  }}
                >
                  <div className="toggle-thumb" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-medium text-zinc-900">Hostel Whisper Mode</span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${whisperMode ? 'bg-amber-100 text-amber-800' : 'bg-zinc-200/70 text-zinc-600'}`}>
                      3.2× gain
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500">Boosts quiet speech in shared rooms</p>
                </div>
              </label>

              <div className="flex items-center gap-2">
                <label htmlFor="code-switch-select" className="text-xs font-medium text-zinc-600">
                  Language:
                </label>
                <select
                  id="code-switch-select"
                  value={languageCode}
                  onChange={(e) => onChangeLanguageCode(e.target.value)}
                  className="bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <option value="hi">EN + Hindi</option>
                  <option value="ta">EN + Tamil</option>
                  <option value="te">EN + Telugu</option>
                  <option value="bn">EN + Bengali</option>
                  <option value="mr">EN + Marathi</option>
                </select>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <button
                type="button"
                onClick={onStartSpeaking}
                disabled={!selectedScenario || analyzing}
                className="btn btn-accent btn-lg w-full sm:flex-1 justify-center shadow-sm"
              >
                Start Blind Capture ({selectedScenario?.targetSec || 45}s) →
              </button>
              <button
                type="button"
                onClick={onRunSampleDemo}
                disabled={!selectedScenario || analyzing}
                aria-busy={Boolean(analyzing)}
                className="btn btn-ghost bg-white border border-zinc-200 hover:border-zinc-300 w-full sm:w-auto justify-center inline-flex items-center gap-2"
              >
                {analyzing && (
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-90" d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                )}
                <span>{analyzing ? 'Analyzing Sample…' : 'Try Sample Answer'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Right Column (~40%): Target Role & Resume Profile */}
      <aside id="fm-role-profile" className="lg:col-span-5 scroll-mt-6">
        <div
          className={`card p-4 sm:p-5 space-y-3.5 transition-all ${
            highlightProfile ? 'ring-2 ring-rose-500 border-rose-300 shadow-md' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-zinc-950 tracking-tight">
                Target Role &amp; Resume Profile
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Syncs your stack to Wispr Flow&apos;s dictionary and tailors drills.
              </p>
            </div>
            {hasSavedProfile ? (
              <button
                type="button"
                onClick={onClearProfile}
                className="text-xs text-zinc-400 hover:text-red-600 font-medium shrink-0"
              >
                Clear Profile
              </button>
            ) : (
              onLoadDemoProfile && (
                <button
                  type="button"
                  onClick={onLoadDemoProfile}
                  disabled={contextLoading}
                  className="text-xs font-medium text-blue-600 hover:text-blue-800 shrink-0"
                >
                  Load Demo
                </button>
              )
            )}
          </div>

          {/* Target Job Posting */}
          <div className="p-3 rounded-xl bg-zinc-50/70 border border-zinc-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="job-url-input" className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wide">
                Target Job Posting
              </label>
              {jobText.trim() && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Ready
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="job-url-input"
                type="url"
                value={jobUrl}
                onChange={(e) => onChangeJobUrl(e.target.value)}
                placeholder="https://www.linkedin.com/jobs/view/…"
                className="flex-1 min-w-0 bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={onFetchJobUrl}
                disabled={jobFetching || !jobUrl.trim()}
                className="btn btn-ghost btn-sm bg-white border border-zinc-200 shrink-0 w-full sm:w-auto justify-center"
              >
                {jobFetching ? 'Fetching…' : 'Fetch URL'}
              </button>
            </div>

            {jobFetchError && (
              <p className="text-xs text-amber-700 leading-snug">
                Could not fetch this URL automatically (common on LinkedIn). Paste the job description below instead.
              </p>
            )}
            {!jobFetchError && jobFetchSuccess && (
              <p className="text-xs text-emerald-700 leading-snug">{jobFetchSuccess}</p>
            )}

            <textarea
              rows={3}
              value={jobText}
              onChange={(e) => onChangeJobText(e.target.value)}
              placeholder="Paste the job description, required stack, or responsibilities…"
              className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
            />
          </div>

          {/* Resume / Projects */}
          <div className="p-3 rounded-xl bg-zinc-50/70 border border-zinc-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wide">
                Resume / Projects
              </label>
              <label className="btn btn-ghost btn-sm bg-white border border-zinc-200 cursor-pointer shrink-0">
                Upload Resume PDF
                <input type="file" accept=".pdf" onChange={handlePdfUpload} className="hidden" />
              </label>
            </div>
            <textarea
              rows={3}
              value={resumeText}
              onChange={(e) => onChangeResumeText(e.target.value)}
              placeholder="Paste your resume bullets, internships, or shipped projects…"
              className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
            />
          </div>

          <button
            type="button"
            disabled={contextLoading || !hasContextInput}
            onClick={() => onExtractContext({ resumeText, jobText, jobUrl })}
            className={`btn w-full ${
              contextLoading || !hasContextInput
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                : 'btn-primary'
            }`}
          >
            {contextLoading ? 'Syncing Role & Generating Drills…' : 'Sync Role & Generate Drills'}
          </button>

          {!hasLlmKey && onOpenLlmSettings && (
            <p className="text-[11px] text-zinc-500 text-center leading-snug">
              BYOK product · Running local extractor until you{' '}
              <button
                type="button"
                onClick={onOpenLlmSettings}
                className="text-blue-600 hover:text-blue-800 font-medium underline underline-offset-2"
              >
                add a free Gemini or OpenAI key
              </button>
              .
            </p>
          )}

          {/* Compact Synced Role Alignment Summary + Collapsible Wispr Dictionary */}
          {isSynced && (
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 space-y-2 fade-in">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Role Context Active
                </span>
              </div>

              {contextSummary && (
                <p className="text-xs text-zinc-800 leading-relaxed line-clamp-2" title={contextSummary}>
                  {contextSummary}
                </p>
              )}

              {dictionaryContext.length > 0 && (
                <div className="pt-1.5 border-t border-emerald-200/60">
                  <button
                    type="button"
                    onClick={() => setTermsExpanded((v) => !v)}
                    className="text-xs font-medium text-zinc-700 hover:text-zinc-950 flex items-center gap-1.5"
                  >
                    <WisprMark size={11} />
                    <span>
                      {dictionaryContext.length} terms synced to Wispr dictionary {termsExpanded ? '▴' : '▾'}
                    </span>
                  </button>
                  {termsExpanded && (
                    <div className="mt-2 flex flex-wrap gap-1 fade-in">
                      {dictionaryContext.map((term, i) => (
                        <span key={i} className="badge bg-white border border-zinc-200 text-zinc-700">{term}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
