import React from 'react';
import { RespeakComparison } from '../components/RespeakComparison.jsx';
import { FluencyMirror } from '../components/FluencyMirror.jsx';

const SPOKEN_TEXT =
  "I built Fluency Mirror to catch live speech freezes and cut rambling under 5 seconds. Using a 16 kilohertz AudioWorklet pipeline and Wispr Flow's dictionary context, it delivers real-time voice diagnostics for Indian engineers.";

const DEMO_SCENARIO = {
  id: 'role-fit-1',
  category: 'Campus Placement',
  title: 'Explaining Low Latency Audio Architecture',
  prompt:
    'You are presenting your flagship project, Fluency Mirror, to a non-technical US product lead at ClarionVoice. Explain how your 16 kHz AudioWorklet pipeline and Wispr Flow dictionary_context work in 45 seconds.',
  targetSec: 45,
  isTailored: true,
};

const ATTEMPT_1_BASELINE = {
  timeToPointSec: 24,
  crutchesPerMin: 14,
  freezeCount: 2,
};

const ATTEMPT_2_OPTIMAL = {
  mode: 'gemini_byok',
  durationSec: 14,
  wordCount: 36,
  wordsPerMin: 154,
  timeToPointSec: 1.8,
  timeToPointVerdict:
    'Strong direct opening: you stated Fluency Mirror, the core problem solved, and your <5s target within 1.8 seconds with zero conversational fluff.',
  roleFeedback:
    'Standup-ready delivery for ClarionVoice Labs. You followed all 3 Anchor Beats sequentially, articulated AudioWorklet and Wispr Flow terms cleanly, and eliminated every >1.2s freeze.',
  crutchCount: 0,
  freezeCount: 0,
  crutchesPerMin: 0,
  events: [],
  anchorBeats: [
    'Built Fluency Mirror to catch freezes and cut rambling under 5s.',
    'Engineered 16 kHz AudioWorklet capture with Wispr Flow dictionary context.',
    'Delivers real-time voice diagnostics for Indian engineers.',
  ],
  tightenedScript: SPOKEN_TEXT,
  tailoredQuestions: [
    {
      focus: 'Audio Latency',
      question:
        'Why did you resample to 16 kHz mono inside an AudioWorklet instead of running ScriptProcessor on the main UI thread?',
      whyAsked:
        'AudioWorklet keeps frame resampling off the React UI thread so live animations and timer updates never stutter during 45s capture.',
    },
    {
      focus: 'Wispr Calibration',
      question:
        'How does preloading dictionary_context improve transcription reliability for Indian technical speakers?',
      whyAsked:
        'Directly validates the ClarionVoice stack match by preventing misspellings of terms like AudioWorklet, Wispr Flow, and PostgreSQL.',
    },
    {
      focus: 'Resilience',
      question:
        'What keeps diagnostics working if Wispr Flow WebSockets drop or a candidate has no Gemini API key?',
      whyAsked:
        'Follows up on your single-container Docker + offline local fallback engine architecture listed on your resume.',
    },
  ],
};

export function OptimalAttempt2Page({ onBackToApp, onBackToLanding }) {
  return (
    <div className="fm-app">
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7">
        {/* Product Header matching /app */}
        <header className="mb-4 sm:mb-5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-4 border-b border-zinc-200/80">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
              <button
                type="button"
                onClick={onBackToApp}
                className="inline-flex items-center gap-1 text-zinc-700 hover:text-zinc-950 font-medium transition-colors"
              >
                ← Back to Practice Drills
              </button>
              <span className="text-zinc-300" aria-hidden="true">/</span>
              <a
                href="/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onBackToLanding();
                }}
                className="text-zinc-400 hover:text-zinc-800 transition-colors"
              >
                Overview
              </a>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 leading-none">
              Fluency Mirror
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              Think clearly. Speak precisely.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0">
            <button
              type="button"
              onClick={onBackToApp}
              className="px-3 py-1.5 rounded-full border text-xs font-medium transition-colors shrink-0 border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
            >
              ? How it works
            </button>

            <button
              type="button"
              onClick={onBackToApp}
              className="status-pill flex-1 sm:flex-none justify-between sm:justify-start min-w-0"
            >
              <span className="status-dot active" />
              <span className="truncate">Wispr Desktop + Mic · Gemini BYOK Active</span>
              <span className="text-zinc-400 text-[11px] shrink-0">▾</span>
            </button>
          </div>
        </header>

        <RespeakComparison attempt1={ATTEMPT_1_BASELINE} attempt2={ATTEMPT_2_OPTIMAL} />

        <FluencyMirror
          scenario={DEMO_SCENARIO}
          attemptNumber={2}
          analysis={ATTEMPT_2_OPTIMAL}
          rawTranscript={SPOKEN_TEXT}
          cleanedTranscript={SPOKEN_TEXT}
          audioUrl=""
          hasRoleContext={true}
          showcaseMode={true}
          onStartRespeak={onBackToApp}
          onPracticeFollowUp={onBackToApp}
          onRetrySameAttempt={onBackToApp}
          onBackToSetup={onBackToApp}
        />
      </main>
    </div>
  );
}
