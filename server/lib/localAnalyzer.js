const HINGLISH_MAP = {
  matlab: 'that means',
  toh: 'so',
  yaar: '(drop)',
  achha: 'okay / well',
  accha: 'okay / well',
  samjhe: '(drop)',
  dekho: 'look / notice',
  bhai: '(drop)',
  bas: 'just',
  waise: 'by the way',
  matlab_ki: 'meaning that',
  haan: 'yes',
  na: '(drop)',
  ki: 'that',
  theek: 'okay',
  chalo: 'alright',
};

const ENGLISH_FILLERS = [
  'basically',
  'actually',
  'literally',
  'honestly',
  'like',
  'you know',
  'i mean',
  'sort of',
  'kind of',
  'so yeah',
  'umm',
  'um',
  'uh',
  'uhh',
  'erm',
];

const PREAMBLE_PATTERNS = [
  /^(so\s+)?(basically|actually|hi|hello|good\s+\w+|yeah|um+|uh+|toh|matlab|thank\s+you|first\s+of\s+all|let\s+me\s+tell|today\s+i\s+will|i\s+would\s+like\s+to|my\s+name\s+is)/i,
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectCrutchesAndTimestamps(rawTranscript = '', durationSec = 30, silenceFreezes = []) {
  const cleanText = rawTranscript.trim();
  const words = cleanText ? cleanText.split(/\s+/) : [];
  const totalWords = Math.max(words.length, 1);
  const effectiveDuration = Math.max(Number(durationSec) || 15, 5);

  const events = [];

  // Detect Hinglish fallbacks
  for (const [term, suggestion] of Object.entries(HINGLISH_MAP)) {
    const regex = new RegExp(`\\b${escapeRegExp(term.replace('_', ' '))}\\b`, 'gi');
    let match;
    while ((match = regex.exec(cleanText)) !== null) {
      const prefixWords = cleanText.slice(0, match.index).trim().split(/\s+/).filter(Boolean).length;
      const timestampSec = Number(((prefixWords / totalWords) * effectiveDuration).toFixed(1));
      events.push({
        id: `hinglish-${term}-${events.length}`,
        word: match[0],
        kind: 'hinglish',
        suggestion,
        timestampSec,
      });
    }
  }

  // Detect English filler crutches
  for (const filler of ENGLISH_FILLERS) {
    const regex = new RegExp(`\\b${escapeRegExp(filler)}\\b`, 'gi');
    let match;
    while ((match = regex.exec(cleanText)) !== null) {
      const prefixWords = cleanText.slice(0, match.index).trim().split(/\s+/).filter(Boolean).length;
      const timestampSec = Number(((prefixWords / totalWords) * effectiveDuration).toFixed(1));
      events.push({
        id: `filler-${filler}-${events.length}`,
        word: match[0],
        kind: 'filler',
        suggestion: 'cut filler',
        timestampSec,
      });
    }
  }

  // Merge acoustic RMS >1.2s silence freezes
  for (const freeze of silenceFreezes || []) {
    const startSec = Number(freeze.startSec || 0);
    const durSec = Number(freeze.durationSec || 1.3);
    events.push({
      id: `freeze-${events.length}`,
      word: `Freeze (${durSec.toFixed(1)}s)`,
      kind: 'freeze',
      suggestion: 'breathe 0.5s & start next beat',
      timestampSec: Number(startSec.toFixed(1)),
      durationSec: Number(durSec.toFixed(1)),
    });
  }

  events.sort((a, b) => a.timestampSec - b.timestampSec);

  // Estimate Time-to-Point deterministically
  let timeToPointSec = 2.0;
  if (words.length > 0) {
    const sentences = cleanText.split(/(?<=[.!?])\s+|,\s+/).filter(Boolean);
    let skippedWords = 0;
    for (const seg of sentences) {
      const trimmed = seg.trim();
      const segWords = trimmed.split(/\s+/).filter(Boolean);
      const isPreamble =
        PREAMBLE_PATTERNS.some((rx) => rx.test(trimmed)) ||
        segWords.filter((w) => HINGLISH_MAP[w.toLowerCase()] || ENGLISH_FILLERS.includes(w.toLowerCase())).length >= 2;
      if (isPreamble && skippedWords < words.length * 0.6) {
        skippedWords += segWords.length;
      } else {
        break;
      }
    }
    timeToPointSec = Number(Math.max(1.5, Math.min(effectiveDuration * 0.75, (skippedWords / totalWords) * effectiveDuration)).toFixed(1));
    // Add any initial silence freeze before speech started
    const earlyFreeze = (silenceFreezes || []).find((f) => f.startSec < 2.5);
    if (earlyFreeze) {
      timeToPointSec = Number(Math.max(timeToPointSec, earlyFreeze.startSec + earlyFreeze.durationSec).toFixed(1));
    }
  }

  const crutchCount = events.filter((e) => e.kind !== 'freeze').length;
  const freezeCount = events.filter((e) => e.kind === 'freeze').length;
  const crutchesPerMin = Number((((crutchCount + freezeCount) / effectiveDuration) * 60).toFixed(1));

  return {
    events,
    crutchCount,
    freezeCount,
    crutchesPerMin,
    timeToPointSec,
    wordCount: words.length,
    wordsPerMin: Math.round((words.length / effectiveDuration) * 60),
  };
}

export function analyzeTranscriptSubstance(rawTranscript = '', cleanedTranscript = '') {
  const baseText = (cleanedTranscript || rawTranscript || '').trim();
  let stripped = baseText;
  for (const term of Object.keys(HINGLISH_MAP)) {
    const replacement = HINGLISH_MAP[term];
    const rx = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
    stripped = stripped.replace(rx, replacement.startsWith('(') ? '' : replacement.split('/')[0].trim());
  }
  for (const filler of ENGLISH_FILLERS) {
    const rx = new RegExp(`\\b${escapeRegExp(filler)}\\b`, 'gi');
    stripped = stripped.replace(rx, '');
  }
  stripped = stripped.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();

  const words = stripped.split(/\s+/).filter(Boolean);
  const lowSubstance =
    words.length < 6 ||
    /^(hi|hello|hey|test|testing|mic check|good morning|good afternoon|um+|uh+)(\s+(hi|hello|hey|test|testing|mic|check|there|sir|everyone))*[.!?]*$/i.test(
      stripped
    );

  return { lowSubstance, stripped, words };
}

export function buildLowSubstanceGuidance(prompt = '') {
  return {
    tightenedScript:
      'No substantive answer was spoken yet — only fillers or a brief check were captured. Re-record by stating your direct answer in the very first sentence.',
    anchorBeats: [
      'Observation: No core answer or technical details were spoken in this recording.',
      `Opening Cue: Start your first sentence by directly answering "${prompt.slice(0, 65)}${prompt.length > 65 ? '…' : ''}".`,
      'Evidence Cue: Follow with 1 real action you took and 1 factual outcome you observed.',
    ],
  };
}

export function buildLocalFluencyAnalysis({
  prompt,
  category,
  rawTranscript,
  cleanedTranscript,
  durationSec,
  silenceFreezes,
  resumeContextText = '',
  jobContextText = '',
}) {
  const sourceText = (rawTranscript || cleanedTranscript || '').trim();
  const stats = detectCrutchesAndTimestamps(sourceText, durationSec, silenceFreezes);

  const { lowSubstance, words } = analyzeTranscriptSubstance(rawTranscript, cleanedTranscript);
  const lowGuidance = lowSubstance ? buildLowSubstanceGuidance(prompt) : null;

  const tightenedScript = lowGuidance
    ? lowGuidance.tightenedScript
    : words.slice(0, 75).join(' ') + (words.length > 75 ? '...' : '');

  const sentences = tightenedScript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const anchorBeats = lowGuidance
    ? lowGuidance.anchorBeats
    : [
        sentences[0] ? `Lead: ${sentences[0].slice(0, 85)}` : 'Lead: State the direct point from what you covered first.',
        sentences[1] ? `Proof: ${sentences[1].slice(0, 85)}` : 'Proof: Back your opening point with concrete facts you actually worked on.',
        sentences[2]
          ? `Impact: ${sentences[2].slice(0, 85)}`
          : 'Impact: Close cleanly in 1 short sentence summarizing the outcome.',
      ];

  const roleFeedback =
    category === 'US Client Standup'
      ? 'US Client Standup mode: Lead with status + blocker/ETA in the first 5 seconds; avoid background backstory.'
      : category === 'HR Behavioral'
        ? 'HR Behavioral mode: Keep Situation under 20% of your time; spend 60% on your Action and Result.'
        : 'Campus Placement mode: Name the core stack and problem solved upfront, then state one measurable metric.';

  const jobSkills = extractTechTerms(jobContextText);
  const resumeSkills = extractTechTerms(resumeContextText);
  const sharedSkill = jobSkills.find((s) => resumeSkills.some((r) => r.toLowerCase() === s.toLowerCase())) || jobSkills[0] || resumeSkills[0];
  const gapSkill = jobSkills.find((s) => !resumeSkills.some((r) => r.toLowerCase() === s.toLowerCase()));

  const tailoredQuestions = [];
  if (jobContextText.trim() || resumeContextText.trim()) {
    tailoredQuestions.push({
      question: sharedSkill
        ? `You mentioned your background — how would you apply ${sharedSkill} to solve a bottleneck in this target role?`
        : 'Which project from your resume best proves you are ready for the core responsibilities in this job posting?',
      focus: 'Role-to-Resume Alignment',
      whyAsked: jobContextText.trim()
        ? 'Connects what you just spoke to the target job posting requirements.'
        : 'Checks how directly your past project backs up your spoken answer.',
    });
    tailoredQuestions.push({
      question: gapSkill
        ? `The job posting emphasizes ${gapSkill}. How have you worked with it—or how would you ramp up in week one?`
        : 'What concrete metric (latency, cost, revenue, or user adoption) moved because of your work?',
      focus: gapSkill ? 'Job Requirement Probe' : 'Impact & Metrics',
      whyAsked: gapSkill
        ? `Probes "${gapSkill}" from the job description relative to your resume.`
        : 'Presses for measurable ownership beyond high-level claims.',
    });
    tailoredQuestions.push({
      question: 'If an interviewer interrupts you mid-answer and asks what failed in production or testing, how do you respond in 20 seconds?',
      focus: 'Debugging & Ownership',
      whyAsked: 'Tests clarity and composure under adversarial follow-up pressure.',
    });
  } else {
    tailoredQuestions.push({
      question: `Follow-up on "${prompt.slice(0, 50)}...": What was the single hardest bottleneck you fixed yourself, in 15 seconds?`,
      focus: 'Ownership & Depth',
      whyAsked: 'Checks whether you can pinpoint your individual contribution quickly.',
    });
    tailoredQuestions.push({
      question: 'What measurable metric improved because of this work, and how did you verify it?',
      focus: 'Quantified Impact',
      whyAsked: 'Encourages concrete numbers instead of vague adjectives.',
    });
  }

  return {
    mode: 'local_fallback',
    durationSec: Math.max(Number(durationSec) || 15, 5),
    timeToPointSec: stats.timeToPointSec,
    timeToPointVerdict:
      stats.timeToPointSec <= 5
        ? `Strong opening (${stats.timeToPointSec}s to core point).`
        : `${stats.timeToPointSec}s elapsed before stating the direct answer — trim the opening preamble.`,
    crutchCount: stats.crutchCount,
    freezeCount: stats.freezeCount,
    crutchesPerMin: stats.crutchesPerMin,
    wordCount: stats.wordCount,
    wordsPerMin: stats.wordsPerMin,
    events: stats.events,
    anchorBeats,
    tightenedScript,
    roleFeedback,
    followUpQuestion: tailoredQuestions[0]?.question || `Follow-up check on "${prompt.slice(0, 60)}...": What was the single hardest bottleneck you fixed yourself, in 15 seconds?`,
    tailoredQuestions,
  };
}

function extractTechTerms(text = '') {
  const techMatches =
    text.match(
      /\b(React|Next\.js|Node\.js|Express|TypeScript|JavaScript|Python|FastAPI|Django|Java|Spring Boot|Docker|Kubernetes|PostgreSQL|Postgres|MongoDB|Redis|AWS|GCP|Firebase|Tailwind|GraphQL|REST|WebSocket|JWT|TensorFlow|PyTorch|SQL|Git|Microservices|CI\/CD|Kafka|Go|Rust|LLM|RAG)\b/gi
    ) || [];
  return [...new Set(techMatches)];
}

export function extractLocalResumeContext(resumeText = '', jobText = '') {
  const combined = `${resumeText}\n${jobText}`.trim();
  const techMatches = extractTechTerms(combined);

  const capitalizedTokens =
    combined
      .match(/\b[A-Z][a-zA-Z0-9.+-]{2,}\b/g)
      ?.filter((w) => !['The', 'And', 'For', 'With', 'Built', 'Using', 'Project', 'Intern', 'India', 'Role', 'Job', 'Company', 'Requirements', 'Responsibilities', 'Experience', 'Skills', 'About'].includes(w)) || [];

  const dictionaryContext = [...new Set([...techMatches, ...capitalizedTokens])].slice(0, 25);
  const jobTerms = extractTechTerms(jobText);
  const resumeTerms = extractTechTerms(resumeText);

  const customQuestions = [
    {
      id: 'role-resume-pitch',
      category: 'Campus Placement',
      title: jobText ? 'Pitch Yourself for This Target Role' : 'Explain Your Top Resume Project',
      prompt: jobText
        ? `Why are your projects${resumeTerms.length ? ` (${resumeTerms.slice(0, 3).join(', ')})` : ''} a strong fit for this role${jobTerms.length ? ` (${jobTerms.slice(0, 3).join(', ')})` : ''}? Answer in 45 seconds.`
        : `Explain your main project${dictionaryContext.length ? ` (${dictionaryContext.slice(0, 3).join(', ')})` : ''} and its real-world impact in 45 seconds without jargon.`,
      targetSec: 45,
      roleFocus: 'Lead with problem + outcome first; connect your experience directly to the role.',
    },
    {
      id: 'resume-deep-dive',
      category: 'US Client Standup',
      title: jobText ? 'Defend a Technical Tradeoff for This Role' : 'Defend One Technical Tradeoff From Your Resume',
      prompt: `Why did you choose ${(resumeTerms[0] || jobTerms[0] || 'your primary stack')} and how did you handle failures or latency under load?`,
      targetSec: 45,
      roleFocus: 'Metric-first explanation: state tradeoff, decision, and measurable result.',
    },
  ];

  const parts = [];
  if (resumeText.trim()) parts.push(`resume/projects (${resumeTerms.length} stack terms)`);
  if (jobText.trim()) parts.push(`job posting (${jobTerms.length} required terms)`);

  return {
    mode: 'local_fallback',
    dictionaryContext,
    customQuestions,
    summary: dictionaryContext.length
      ? `Synced ${dictionaryContext.length} terms from ${parts.join(' + ') || 'context'} into Wispr dictionary.`
      : 'Context saved; add more stack or role details for sharper custom drills.',
  };
}
