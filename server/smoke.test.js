import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './index.js';

const app = createApp();
const server = http.createServer(app);

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

try {
  // 1. Health check (must work without keys)
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);

  // 2. Analyze works cleanly with resume + job posting context and returns tailoredQuestions
  const analyzeRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Explain your final-year project in 45 seconds',
      category: 'Campus Placement',
      rawTranscript: 'So basically matlab I built an attendance system using React and Node and actually it reduced manual work.',
      cleanedTranscript: 'I built an attendance system using React and Node that reduced manual work.',
      durationSec: 22,
      silenceFreezes: [{ startSec: 8.4, durationSec: 1.6 }],
      resumeContextText: 'Built SmartQueue with React, Node.js, PostgreSQL, and Docker.',
      jobContextText: 'Full Stack Engineer requiring React, Node.js, Redis, and Docker experience.',
    }),
  });
  assert.equal(analyzeRes.status, 200);
  const analysis = await analyzeRes.json();
  assert.ok(typeof analysis.timeToPointSec === 'number');
  assert.ok(Array.isArray(analysis.events) && analysis.events.length >= 2);
  assert.ok(Array.isArray(analysis.anchorBeats) && analysis.anchorBeats.length === 3);
  assert.ok(analysis.tightenedScript.length > 10);
  assert.ok(Array.isArray(analysis.tailoredQuestions) && analysis.tailoredQuestions.length >= 1);

  // 3. Resume + job context extraction works
  const resumeRes = await fetch(`${baseUrl}/api/resume-context`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      resumeText: 'Built SmartQueue using React, Node.js, PostgreSQL, and Docker for campus clinics.',
      jobText: 'Seeking Backend/Full-Stack Intern skilled in Redis, Kafka, and Node.js.',
    }),
  });
  assert.equal(resumeRes.status, 200);
  const resumeData = await resumeRes.json();
  assert.ok(Array.isArray(resumeData.dictionaryContext));
  assert.ok(resumeData.dictionaryContext.some((t) => /react/i.test(t)));

  // 4. Job URL SSRF protection rejects localhost URLs
  const jobGuardRes = await fetch(`${baseUrl}/api/job-context`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobUrl: 'http://127.0.0.1:3000/' }),
  });
  assert.equal(jobGuardRes.status, 400);

  // 5. PDF upload overrides existing resumeText and invalid PDFs return 400
  const makeMinimalPdf = (text) => {
    const safe = text.replace(/[()\\]/g, '\\$&');
    const stream = `BT /F1 12 Tf 72 720 Td (${safe}) Tj ET`;
    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf));
      pdf += obj;
    }
    const xrefOffset = Buffer.byteLength(pdf);
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return Buffer.from(pdf, 'utf8').toString('base64');
  };

  const pdfOverrideRes = await fetch(`${baseUrl}/api/resume-context`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      resumeText: 'Old demo resume text that must be replaced',
      pdfBase64: makeMinimalPdf('Built MediQueue with PostgreSQL and Kafka'),
      jobText: 'Backend Engineer requiring Kafka and PostgreSQL.',
    }),
  });
  assert.equal(pdfOverrideRes.status, 200);
  const pdfOverrideData = await pdfOverrideRes.json();
  assert.match(pdfOverrideData.extractedResumeText, /Built MediQueue with PostgreSQL and Kafka/);

  const badPdfRes = await fetch(`${baseUrl}/api/resume-context`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pdfBase64: Buffer.from('not-a-valid-pdf').toString('base64'),
    }),
  });
  assert.equal(badPdfRes.status, 400);
  const badPdfData = await badPdfRes.json();
  assert.equal(badPdfData.error, 'INVALID_PDF');

  // 6. Evidence-grounding check: filler-only transcript does not invent technical claims in local fallback
  const emptyRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Explain Redis caching tradeoffs in 45 seconds',
      category: 'US Client Standup',
      rawTranscript: 'um basically matlab hello testing',
      cleanedTranscript: 'hello testing',
      durationSec: 12,
      llmApiKey: '',
    }),
  });
  assert.equal(emptyRes.status, 200);
  const emptyData = await emptyRes.json();
  assert.ok(typeof emptyData.durationSec === 'number');
  assert.match(emptyData.anchorBeats[0], /No core answer|No substantive/i);

  console.log('ALL BACKEND SMOKE TESTS PASSED', {
    modeUsedInTest: analysis.mode,
    eventsDetected: analysis.events.length,
    tailoredQuestionsCount: analysis.tailoredQuestions.length,
    dictionaryCount: resumeData.dictionaryContext.length,
  });
} finally {
  server.close();
}
