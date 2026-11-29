import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { analyzeFluency, extractResumeContext } from './lib/llm.js';
import { fetchJobPostingFromUrl } from './lib/jobFetcher.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      envKeys: {
        gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
        openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
        wispr: Boolean(process.env.WISPR_FLOW_API_KEY?.trim()),
      },
    });
  });

  // Mint short-lived Wispr Flow JWT using BYOK key (header/body) or server env fallback
  app.post('/api/wispr/token', async (req, res) => {
    const wisprApiKey =
      req.headers['x-wispr-key']?.toString().trim() ||
      req.body?.wisprApiKey?.trim() ||
      process.env.WISPR_FLOW_API_KEY?.trim();

    if (!wisprApiKey) {
      return res.status(400).json({
        error: 'KEY_NOT_SET',
        message: 'Wispr Flow API key not set. Add your BYOK key in API Settings or use Wispr Desktop / Browser Voice mode.',
      });
    }

    try {
      const response = await fetch('https://platform-api.wisprflow.ai/api/v1/dash/generate_access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: wisprApiKey.startsWith('Bearer ') ? wisprApiKey : `Bearer ${wisprApiKey}`,
        },
        body: JSON.stringify({
          client_id: req.body?.clientId || `fluency_mirror_${Date.now()}`,
          duration_secs: 3600,
          metadata: { app: 'fluency-mirror', environment: 'prototype' },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.access_token) {
        return res.status(response.status || 502).json({
          error: 'WISPR_TOKEN_ERROR',
          message: data?.message || data?.detail || 'Failed to generate Wispr Flow access token.',
        });
      }

      return res.json({
        access_token: data.access_token,
        expires_in: data.expires_in || 3600,
      });
    } catch (err) {
      return res.status(502).json({
        error: 'WISPR_NETWORK_ERROR',
        message: err.message || 'Unable to reach Wispr Flow token endpoint.',
      });
    }
  });

  // REST fallback for Wispr Flow when WebSocket fails or audio < 8 words / dropped socket
  app.post('/api/wispr/rest-fallback', async (req, res) => {
    const clientToken = req.body?.clientToken?.trim();
    const audio = req.body?.audio;
    const language = req.body?.language || ['en', 'hi'];
    const context = req.body?.context || { app: { name: 'Fluency Mirror', type: 'other' } };

    if (!clientToken || !audio) {
      return res.status(400).json({ error: 'INVALID_REQUEST', message: 'clientToken and base64 WAV audio are required.' });
    }

    try {
      const response = await fetch('https://platform-api.wisprflow.ai/api/v1/dash/client_api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: clientToken.startsWith('Bearer ') ? clientToken : `Bearer ${clientToken}`,
        },
        body: JSON.stringify({ audio, language, context }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(response.status || 502).json({
          error: 'WISPR_REST_ERROR',
          message: data?.message || data?.detail || 'Wispr Flow REST transcription failed.',
        });
      }
      return res.json(data);
    } catch (err) {
      return res.status(502).json({
        error: 'WISPR_NETWORK_ERROR',
        message: err.message || 'Unable to reach Wispr Flow REST endpoint.',
      });
    }
  });

  // Fetch LinkedIn / Job Posting URL metadata and readable description
  app.post('/api/job-context', async (req, res) => {
    try {
      const jobUrl = req.body?.jobUrl?.trim() || '';
      if (!jobUrl) {
        return res.status(400).json({ error: 'EMPTY_URL', message: 'Provide a job posting URL.' });
      }
      const result = await fetchJobPostingFromUrl(jobUrl);
      return res.json(result);
    } catch (err) {
      return res.status(400).json({
        error: 'JOB_FETCH_ERROR',
        message: err.message || 'Unable to parse job posting URL.',
      });
    }
  });

  // Resume + Job Posting Context Agent (supports plain text, PDF upload, and job description/URL)
  app.post('/api/resume-context', async (req, res) => {
    try {
      let resumeText = req.body?.resumeText?.trim() || '';
      const jobText = req.body?.jobText?.trim() || '';
      const jobUrl = req.body?.jobUrl?.trim() || '';

      if (req.body?.pdfBase64) {
        try {
          const buffer = Buffer.from(req.body.pdfBase64, 'base64');
          const parsedPdf = await pdfParse(buffer);
          const pdfText = parsedPdf.text?.trim() || '';
          if (!pdfText) {
            return res.status(400).json({
              error: 'EMPTY_PDF_TEXT',
              message: 'Could not extract readable text from this PDF (it may be scanned or image-only). Please copy-paste your resume text below.',
            });
          }
          resumeText = pdfText;
        } catch {
          return res.status(400).json({
            error: 'INVALID_PDF',
            message: 'Unable to read this PDF file. Please verify it is a valid PDF or copy-paste your resume text below.',
          });
        }
      }

      if (!resumeText && !jobText) {
        return res.status(400).json({
          error: 'EMPTY_CONTEXT',
          message: 'Provide resume/project text, upload a PDF, or paste a job description.',
        });
      }

      const provider = req.body?.llmProvider === 'openai' ? 'openai' : 'gemini';
      const byokKey =
        provider === 'openai'
          ? req.headers['x-openai-key']?.toString().trim() || req.body?.llmApiKey?.trim() || process.env.OPENAI_API_KEY?.trim()
          : req.headers['x-gemini-key']?.toString().trim() || req.body?.llmApiKey?.trim() || process.env.GEMINI_API_KEY?.trim();

      let result;
      try {
        result = await extractResumeContext({
          provider,
          apiKey: byokKey,
          resumeText,
          jobText,
          jobUrl,
        });
      } catch (llmErr) {
        const fallback = await extractResumeContext({
          provider,
          apiKey: '',
          resumeText,
          jobText,
          jobUrl,
        });
        result = {
          ...fallback,
          llmWarning: `LLM temporary spike (${llmErr.message?.slice(0, 120)}); synced locally instead.`,
        };
      }

      return res.json({
        ...result,
        extractedResumeText: resumeText ? resumeText.slice(0, 6000) : '',
      });
    } catch (err) {
      return res.status(500).json({
        error: 'RESUME_CONTEXT_ERROR',
        message: err.message || 'Failed to extract resume context.',
      });
    }
  });

  // Fluency Mirror diagnostic analysis (compares raw spoken stream + silence freezes vs Wispr cleaned transcript)
  app.post('/api/analyze', async (req, res) => {
    try {
      const {
        prompt,
        category = 'Campus Placement',
        roleFocus = '',
        rawTranscript = '',
        cleanedTranscript = '',
        durationSec = 30,
        silenceFreezes = [],
        dictionaryContext = [],
        resumeContextText = '',
        jobContextText = '',
        jobUrl = '',
        llmProvider = 'gemini',
        llmApiKey = '',
      } = req.body || {};

      if (!rawTranscript.trim() && !cleanedTranscript.trim()) {
        return res.status(400).json({
          error: 'NO_TRANSCRIPT',
          message: 'No speech transcript was captured. Please re-record or dictate via Wispr Flow.',
        });
      }

      const provider = llmProvider === 'openai' ? 'openai' : 'gemini';
      const resolvedKey =
        provider === 'openai'
          ? req.headers['x-openai-key']?.toString().trim() || llmApiKey.trim() || process.env.OPENAI_API_KEY?.trim()
          : req.headers['x-gemini-key']?.toString().trim() || llmApiKey.trim() || process.env.GEMINI_API_KEY?.trim();

      let analysis;
      try {
        analysis = await analyzeFluency({
          provider,
          apiKey: resolvedKey,
          prompt: prompt || 'Explain your work clearly',
          category,
          roleFocus,
          rawTranscript,
          cleanedTranscript,
          durationSec,
          silenceFreezes,
          dictionaryContext,
          resumeContextText,
          jobContextText,
          jobUrl,
        });
      } catch (llmErr) {
        // Graceful fallback to local deterministic analyzer if LLM key fails or hits quota
        const fallback = await analyzeFluency({
          provider,
          apiKey: '',
          prompt: prompt || 'Explain your work clearly',
          category,
          roleFocus,
          rawTranscript,
          cleanedTranscript,
          durationSec,
          silenceFreezes,
          dictionaryContext,
          resumeContextText,
          jobContextText,
          jobUrl,
        });
        analysis = {
          ...fallback,
          llmWarning: `LLM unavailable (${String(llmErr.message || 'transient error').slice(0, 160)}); showing local deterministic analysis.`,
        };
      }

      return res.json(analysis);
    } catch (err) {
      return res.status(500).json({
        error: 'ANALYZE_ERROR',
        message: err.message || 'Failed to analyze fluency session.',
      });
    }
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.send('Fluency Mirror API server running. Run "npm run build" to serve the frontend bundle.');
    });
  }

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORT || 3000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`Fluency Mirror listening on http://localhost:${port}`);
  });
}
