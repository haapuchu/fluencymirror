import { GoogleGenAI } from '@google/genai';
import {
  analyzeTranscriptSubstance,
  buildLocalFluencyAnalysis,
  buildLowSubstanceGuidance,
  detectCrutchesAndTimestamps,
  extractLocalResumeContext,
} from './localAnalyzer.js';

function extractJsonObject(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) return null;
  return JSON.parse(raw.slice(firstBrace, lastBrace + 1));
}

function extractCleanErrorMessage(err) {
  const raw = String(err?.message || err || 'Unknown LLM error');
  try {
    const start = raw.indexOf('{');
    if (start !== -1) {
      const parsed = JSON.parse(raw.slice(start));
      if (parsed?.error?.message) {
        return String(parsed.error.message).split('\n')[0].trim();
      }
    }
  } catch {
    // Use truncated raw string if error body is not JSON
  }
  return raw.split('\n')[0].slice(0, 180).trim();
}

async function callGemini({ apiKey, model, promptText }) {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 12000 } });
  const candidates = [
    ...new Set(
      [
        model,
        process.env.GEMINI_MODEL,
        'gemini-3.6-flash',
        'gemini-3.5-flash',
        'gemini-3.5-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.8-flash',
        'gemini-3-flash-preview',
        'gemini-2.5-flash',
      ].filter(Boolean)
    ),
  ];

  let lastErr;
  for (const modelToUse of candidates) {
    try {
      const response = await ai.models.generateContent({
        model: modelToUse,
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          abortSignal: AbortSignal.timeout(12000),
        },
      });
      return response.text;
    } catch (err) {
      lastErr = err;
      const msg = `${err?.name || ''} ${err?.message || ''}`;
      const retryable = /503|502|504|500|429|404|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|high demand|fetch failed|network|ECONNRESET|ETIMEDOUT|timeout|TimeoutError|AbortError|aborted/i.test(
        msg
      );
      if (!retryable) throw new Error(extractCleanErrorMessage(err));
    }
  }
  throw new Error(extractCleanErrorMessage(lastErr) || 'Gemini request failed across fallback models.');
}

async function callOpenAI({ apiKey, model, promptText }) {
  const modelToUse = model || process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelToUse,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are Fluency Mirror, a concise spoken-clarity coach. Always return valid JSON.' },
        { role: 'user', content: promptText },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

export async function analyzeFluency({
  provider,
  apiKey,
  prompt,
  category,
  roleFocus,
  rawTranscript,
  cleanedTranscript,
  durationSec,
  silenceFreezes,
  dictionaryContext = [],
  resumeContextText = '',
  jobContextText = '',
  jobUrl = '',
}) {
  const sourceRaw = (rawTranscript || cleanedTranscript || '').trim();
  const sourceClean = (cleanedTranscript || rawTranscript || '').trim();
  const deterministic = detectCrutchesAndTimestamps(sourceRaw, durationSec, silenceFreezes);

  if (!apiKey) {
    return buildLocalFluencyAnalysis({
      prompt,
      category,
      rawTranscript: sourceRaw,
      cleanedTranscript: sourceClean,
      durationSec,
      silenceFreezes,
      resumeContextText,
      jobContextText,
    });
  }

  const hasRoleContext = Boolean(resumeContextText.trim() || jobContextText.trim());

  const systemPrompt = `You are Fluency Mirror, a spoken-clarity coach and realistic technical interviewer for Tier 2/3 Indian college graduates and early-career engineers.
Never critique accent. Focus ONLY on:
1) Time-to-Point (how many seconds passed before the speaker stated the direct core answer).
2) Hinglish/regional code-switch crutches ("matlab", "toh", "yaar", "achha", etc.) and English filler crutches ("basically", "actually", "like", "you know", "um", "uh").
3) Tightening the user's OWN explanation into a crisp 30-second version (60-80 words) using their natural vocabulary — NOT stiff corporate jargon — plus 3 short Anchor Beats so they don't memorize a script like a teleprompter.
4) Role Calibration for "${category}" (${roleFocus || 'Clear, direct delivery'}).
5) Follow-Up Interviewer Questions: Read what the candidate just spoke alongside their Resume/Projects and Target Job Posting (if provided) and ask 3 sharp, realistic follow-up questions probing alignment, missing depth, metrics, or requirements from the job posting.

STRICT EVIDENCE-GROUNDING RULE:
- NEVER invent technical claims, metrics, numbers, project details, tools, or ideas that the user did NOT actually say in rawTranscript or cleanedTranscript.
- Every anchorBeat and every sentence in tightenedScript MUST strictly reflect ONLY what the speaker actually said.
- If the user's transcript is empty, off-topic, filler-only, or contains no substantive answer to the prompt, do NOT fabricate technical talking points from the prompt. Instead, explicitly state in anchorBeats and tightenedScript that no core answer was spoken yet and guide them on what concrete opening sentence/point to state first.

Context:
- Prompt asked: "${prompt}"
- Duration: ${durationSec}s
- Raw spoken stream (with fillers/hesitations): "${sourceRaw}"
- Wispr-cleaned transcript: "${sourceClean}"
- Acoustic silence freezes (>1.2s): ${JSON.stringify(silenceFreezes || [])}
- Custom dictionary terms: ${JSON.stringify(dictionaryContext)}
- Pre-detected crutch timestamps: ${JSON.stringify(deterministic.events.slice(0, 20))}
- Candidate Resume / Projects: ${resumeContextText.trim() ? `"""\n${resumeContextText.trim().slice(0, 3500)}\n"""` : 'Not provided'}
- Target Job Posting${jobUrl ? ` (${jobUrl})` : ''}: ${jobContextText.trim() ? `"""\n${jobContextText.trim().slice(0, 3500)}\n"""` : 'Not provided'}

Return strictly a JSON object with this exact shape:
{
  "timeToPointSec": number,
  "timeToPointVerdict": "1-sentence diagnosis of how long the preamble lasted",
  "extraCrutches": [
    { "word": "phrase", "kind": "filler" | "hinglish", "suggestion": "short English replacement or 'cut filler'", "timestampSec": number }
  ],
  "anchorBeats": ["Beat 1 (<=12 words)", "Beat 2 (<=12 words)", "Beat 3 (<=12 words)"],
  "tightenedScript": "60-80 word tightened 30-second version in the user's natural vocabulary",
  "roleFeedback": "1-2 sentences calibrated specifically for ${category}${hasRoleContext ? ' and how well their answer fits the target job + resume' : ''}",
  "followUpQuestion": "1 short primary unexpected follow-up question based on their speech, resume, and job posting",
  "tailoredQuestions": [
    {
      "question": "Specific follow-up interview question grounded in what they spoke + their resume/projects + the job posting",
      "focus": "2-4 word tag (e.g. 'Job Stack Probe', 'Resume Claim', 'System Tradeoff')",
      "whyAsked": "1 short sentence explaining why the interviewer is asking this based on their speech/resume/JD"
    }
  ]
}`;

  const rawJsonText =
    provider === 'openai'
      ? await callOpenAI({ apiKey, promptText: systemPrompt })
      : await callGemini({ apiKey, promptText: systemPrompt });

  const parsed = extractJsonObject(rawJsonText);
  if (!parsed) {
    throw new Error('LLM returned non-JSON output');
  }

  // Merge deterministic acoustic freezes + raw filler timestamps with any extra LLM crutches (deduping nearby duplicates)
  const mergedEvents = [...deterministic.events];
  if (Array.isArray(parsed.extraCrutches)) {
    for (const item of parsed.extraCrutches) {
      if (!item?.word) continue;
      const wordLower = String(item.word).toLowerCase();
      const ts = Number(item.timestampSec || 0);
      const alreadyExists = mergedEvents.some(
        (ev) => ev.word.toLowerCase() === wordLower && Math.abs(ev.timestampSec - ts) < 1.5
      );
      if (!alreadyExists) {
        mergedEvents.push({
          id: `llm-${mergedEvents.length}`,
          word: String(item.word),
          kind: item.kind === 'hinglish' ? 'hinglish' : 'filler',
          suggestion: String(item.suggestion || 'simplify'),
          timestampSec: Number(Math.max(0, Math.min(durationSec || 45, ts)).toFixed(1)),
        });
      }
    }
  }
  mergedEvents.sort((a, b) => a.timestampSec - b.timestampSec);

  const crutchCount = mergedEvents.filter((e) => e.kind !== 'freeze').length;
  const freezeCount = mergedEvents.filter((e) => e.kind === 'freeze').length;
  const effDur = Math.max(Number(durationSec) || 15, 5);

  const tailoredQuestions = Array.isArray(parsed.tailoredQuestions)
    ? parsed.tailoredQuestions
        .filter((q) => q && (q.question || typeof q === 'string'))
        .slice(0, 3)
        .map((q) =>
          typeof q === 'string'
            ? { question: q, focus: 'Follow-Up Probe', whyAsked: 'Generated from your answer context.' }
            : {
                question: String(q.question || ''),
                focus: String(q.focus || 'Follow-Up Probe'),
                whyAsked: String(q.whyAsked || 'Grounded in your speech, resume, and target role.'),
              }
        )
    : [];

  const primaryFollowUp =
    String(parsed.followUpQuestion || '').trim() ||
    tailoredQuestions[0]?.question ||
    'What trade-off did you make and why?';

  if (tailoredQuestions.length === 0) {
    tailoredQuestions.push({
      question: primaryFollowUp,
      focus: 'Follow-Up Probe',
      whyAsked: 'Direct follow-up based on your answer.',
    });
  }

  const { lowSubstance } = analyzeTranscriptSubstance(sourceRaw, sourceClean);
  const lowGuidance = lowSubstance ? buildLowSubstanceGuidance(prompt) : null;

  return {
    mode: provider === 'openai' ? 'openai_byok' : 'gemini_byok',
    durationSec: effDur,
    timeToPointSec: Number(parsed.timeToPointSec ?? deterministic.timeToPointSec),
    timeToPointVerdict: String(parsed.timeToPointVerdict || 'Review opening preamble vs. direct answer.'),
    crutchCount,
    freezeCount,
    crutchesPerMin: Number((((crutchCount + freezeCount) / effDur) * 60).toFixed(1)),
    wordCount: deterministic.wordCount,
    wordsPerMin: deterministic.wordsPerMin,
    events: mergedEvents,
    anchorBeats: lowGuidance
      ? lowGuidance.anchorBeats
      : Array.isArray(parsed.anchorBeats) && parsed.anchorBeats.length >= 3
        ? parsed.anchorBeats.slice(0, 3)
        : ['Lead: State the core answer first.', 'Proof: Name 1 real build/metric.', 'Impact: End with the outcome.'],
    tightenedScript: lowGuidance ? lowGuidance.tightenedScript : String(parsed.tightenedScript || sourceClean),
    roleFeedback: String(parsed.roleFeedback || ''),
    followUpQuestion: primaryFollowUp,
    tailoredQuestions,
  };
}

export async function extractResumeContext({ provider, apiKey, resumeText = '', jobText = '', jobUrl = '' }) {
  if (!apiKey) {
    return extractLocalResumeContext(resumeText, jobText);
  }

  const promptText = `Extract key technical terms, domain keywords, project names, and company/role acronyms from this candidate's resume/projects and target job posting for Wispr Flow's dictionary_context, and generate 3 custom 45-second interview drills aligned to both.

Candidate Resume / Projects:
"""
${resumeText.trim() ? resumeText.slice(0, 4000) : 'Not provided'}
"""

Target Job Posting${jobUrl ? ` (${jobUrl})` : ''}:
"""
${jobText.trim() ? jobText.slice(0, 4000) : 'Not provided'}
"""

Return strictly JSON:
{
  "dictionaryContext": ["Term1", "Term2", "... up to 25 terms"],
  "summary": "1-sentence summary of detected candidate stack & target job alignment",
  "customQuestions": [
    {
      "id": "role-fit-1",
      "category": "Campus Placement",
      "title": "Short title (4-6 words)",
      "prompt": "45-second spoken prompt connecting their actual resume/project experience to a requirement in the job posting",
      "targetSec": 45,
      "roleFocus": "Specific coaching cue"
    },
    {
      "id": "role-tradeoff-2",
      "category": "US Client Standup",
      "title": "Short title (4-6 words)",
      "prompt": "45-second spoken prompt probing a technical stack choice or project metric relevant to the role",
      "targetSec": 45,
      "roleFocus": "Metric-first delivery cue"
    },
    {
      "id": "role-behavioral-3",
      "category": "HR Behavioral",
      "title": "Short title (4-6 words)",
      "prompt": "45-second behavioral prompt tailored to ownership or collaboration expectations in the job posting",
      "targetSec": 45,
      "roleFocus": "STAR compression: Situation <10s, Action + Result first"
    }
  ]
}`;

  const rawJsonText =
    provider === 'openai'
      ? await callOpenAI({ apiKey, promptText })
      : await callGemini({ apiKey, promptText });

  const parsed = extractJsonObject(rawJsonText);
  if (!parsed) {
    return extractLocalResumeContext(resumeText, jobText);
  }

  return {
    mode: provider === 'openai' ? 'openai_byok' : 'gemini_byok',
    dictionaryContext: Array.isArray(parsed.dictionaryContext) ? parsed.dictionaryContext.slice(0, 25) : [],
    summary: String(parsed.summary || 'Custom context extracted from resume and job posting.'),
    customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions.slice(0, 3) : [],
  };
}
