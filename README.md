<div align="center">
  <p>
    <a href="https://hackos.scaler.com/wispr/">
      <img src="docs/assets/scaler-wispr-badge.svg" alt="Scaler x Wispr Flow Hackathon - Team Lotux" height="48" />
    </a>
  </p>

  <h1>Fluency Mirror</h1>
  <p><strong>Think clearly. Speak precisely.</strong></p>
  <p>
    Voice-first spoken clarity and technical interview coach built by
    <strong>Yumnam Adit Singh</strong> (<strong>Team Lotux</strong>) for the
    <strong>Scaler x Wispr Flow Hackathon</strong>.
  </p>
  <p>
    <strong>Live App:</strong>
    <a href="https://fluencymirror.onrender.com">https://fluencymirror.onrender.com</a>
    &nbsp;&middot;&nbsp;
    <strong>Demo Video:</strong>
    <a href="https://www.youtube.com/watch?v=So0GeOfIn-c">YouTube Walkthrough (2:49)</a>
  </p>

  <p>
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/wispr-flow-logo-dark.svg" />
      <img src="public/assets/icons/wispr-flow-logo.svg" alt="Powered by Wispr Flow" height="30" />
    </picture>
  </p>
</div>

---

## Demo Video

<div align="center">
  <a href="https://www.youtube.com/watch?v=So0GeOfIn-c">
    <img src="docs/assets/demo-thumbnail.jpg" alt="Watch the Fluency Mirror Demo Video on YouTube" width="760" />
  </a>
  <p>
    <a href="https://www.youtube.com/watch?v=So0GeOfIn-c"><strong>Watch the Demo on YouTube &rarr;</strong></a>
  </p>
</div>

---

## Overview

Candidates often write clean code and strong technical notes, yet lose clarity when speaking live. Live transcription tools allow speakers to pause, glance at words appearing on screen, and mentally backspace mid-sentence, masking the hesitations and crutch phrases that surface in real interviews.

**Fluency Mirror** flips that loop by pairing **Wispr Flow** with raw 16 kHz microphone telemetry inside a 45-second **Blind Capture** session:

1. **Scenario Setup & Role Calibration**: Choose a timed drill (`Campus Placement`, `US Client Standup`, or `HR Behavioral`) or sync your target Job Description and Resume PDF to generate role-specific drills and preload stack terms into Wispr Flow's `dictionary_context`.
2. **Blind Capture (45s)**: Speak while dictated text remains hidden so you cannot read or self-edit live. In `Wispr Desktop + Mic` mode, browser `AudioWorklet` captures 16 kHz mono PCM audio, boosts low-volume speech by `3.2x` in Hostel Whisper Mode, and logs acoustic freezes longer than 1.2 seconds alongside Wispr Flow's cleaned dictation.
3. **Diagnostic Mirror & Waveform Scrubbing**: Compare verbatim pauses and fillers against Wispr Flow's clean output. Inspect Time-to-Point (target under 5 seconds), Hinglish and English filler markers mapped to exact timestamps, three Anchor Beats derived from your own spoken content, a tightened 30-second script, and role-calibrated follow-up interviewer probes. Clicking any marker scrubs the recorded WAV playback directly to that second.
4. **Attempt 2 Re-Speak Delta**: Re-speak from your three Anchor Beats and measure concrete improvements across Time-to-Point, crutches per minute, and silence freezes.

---

## Product Screenshots

### Landing Overview (`/`)
Presents the spoken clarity workflow, Wispr Flow dual-stream diagnostic preview, and direct entry into the workspace.

<p align="center">
  <img src="docs/screenshots/landing-page.png" alt="Fluency Mirror Landing Page showing hero headline and diagnostic preview card" width="900" />
</p>

### Practice Workspace & Role Calibration (`/app`)
Allows candidates to pick a timed scenario, sync their Resume PDF and target Job Description into Wispr Flow's `dictionary_context`, toggle `3.2x` Hostel Whisper Mode, and track cross-session crutch patterns.

<p align="center">
  <img src="docs/screenshots/product-setup.png" alt="Fluency Mirror Workspace Setup showing tailored drills, Hostel Whisper Mode, and Target Role profile" width="900" />
</p>

### Blind Capture (`45s` Recording)
Live transcript remains masked while 16 kHz PCM audio monitors input volume, Hostel Whisper gain, and silence freezes longer than 1.2 seconds.

<p align="center">
  <img src="docs/screenshots/blind-capture.png" alt="Fluency Mirror Blind Capture recording interface with 44s countdown timer and masked dictation" width="900" />
</p>

### Real-Time Analysis Pipeline
Progressive 3-step diagnostic screen scanning 16 kHz freezes, Hinglish/filler markers, and role-to-resume calibration before opening results.

<p align="center">
  <img src="docs/screenshots/analysis-screen.png" alt="Fluency Mirror 3-step speech analysis progress screen" width="900" />
</p>

### Fluency Mirror Results & AI Follow-Up Probes
Interactive waveform timeline with clickable filler and freeze markers, Time-to-Point target gauge (`<5s`), Crutch & Pause Map, 3 Anchor Beats (`LEAD`, `PROOF`, `IMPACT`), and role-aligned interviewer probes.

<p align="center">
  <img src="docs/screenshots/results-page.png" alt="Fluency Mirror Results page showing waveform timeline, Time-to-Point, Crutch and Pause Map, 3 Anchor Beats, and AI Follow-Up Probes" width="900" />
</p>

---

## Powered By: Voice & AI Stack

Fluency Mirror integrates **Wispr Flow** as the primary speech interface alongside bring-your-own-key LLM adapters and a deterministic local fallback engine so the application remains usable offline or without external API keys.

<table align="center">
  <thead>
    <tr>
      <th align="center" width="160">Technology</th>
      <th align="left">Role in Fluency Mirror</th>
      <th align="left" width="220">Integration Surface</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="docs/assets/wispr-flow-logo-dark.svg" />
          <img src="public/assets/icons/wispr-flow-logo.svg" alt="Wispr Flow" height="24" />
        </picture>
      </td>
      <td>
        <strong>Primary Voice Interface.</strong> Produces cleaned dictation via Wispr Desktop hotkey or live WebSocket audio streaming, guided by custom technical terms injected into <code>dictionary_context</code> from the user's resume and job description.
      </td>
      <td>
        <code>Wispr Desktop + Mic</code>, <code>wss://platform-api.wisprflow.ai/api/v1/dash/client_ws</code>, <code>POST /api/wispr/token</code>, <code>POST /api/wispr/rest-fallback</code>
      </td>
    </tr>
    <tr>
      <td align="center">
        <img src="public/assets/icons/gemini.svg" alt="Google Gemini" width="32" height="32" />
        <br />
        <sub><strong>Google Gemini</strong></sub>
      </td>
      <td>
        <strong>Primary Coaching &amp; Context Engine (BYOK / Optional Env).</strong> Scores Time-to-Point, tags subtle fillers, generates evidence-grounded 3 Anchor Beats and 30-second tightened scripts, and extracts custom resume/JD drills using <code>gemini-3.6-flash</code> with automatic fallback models.
      </td>
      <td>
        <code>@google/genai</code> in <a href="server/lib/llm.js">server/lib/llm.js</a>
      </td>
    </tr>
    <tr>
      <td align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="docs/assets/openai-dark.svg" />
          <img src="public/assets/icons/openai.svg" alt="OpenAI" width="30" height="30" />
        </picture>
        <br />
        <sub><strong>OpenAI</strong></sub>
      </td>
      <td>
        <strong>Alternative BYOK Coaching Engine.</strong> Supports <code>gpt-4o-mini</code> (configurable via <code>OPENAI_MODEL</code>) for strict JSON fluency diagnostics, tightened rewrites, and follow-up interview probing when selected in Capture &amp; Model Settings.
      </td>
      <td>
        OpenAI Chat Completions API in <a href="server/lib/llm.js">server/lib/llm.js</a>
      </td>
    </tr>
    <tr>
      <td align="center">
        <img src="public/assets/icons/react.svg" alt="React" width="28" height="28" />
        &nbsp;
        <img src="public/assets/icons/nodejs.svg" alt="Node.js" width="28" height="28" />
        &nbsp;
        <img src="public/assets/icons/docker.svg" alt="Docker" width="28" height="28" />
      </td>
      <td>
        <strong>Runtime &amp; Zero-Key Deterministic Engine.</strong> React + Vite UI paired with Web Audio API (16 kHz <code>AudioWorklet</code>), Express backend, and deterministic local Hinglish/filler analysis in Docker with zero required secret keys.
      </td>
      <td>
        <a href="src/App.jsx">src/App.jsx</a>, <a href="server/index.js">server/index.js</a>, <a href="Dockerfile">Dockerfile</a>
      </td>
    </tr>
  </tbody>
</table>

---

## Core Intelligence Loops

- **Resume-to-Context Agent**: Parses uploaded PDFs (`pdf-parse`), pasted project experience, and job descriptions (`POST /api/job-context`, `POST /api/resume-context`) to extract up to 25 domain terms for Wispr Flow's dictionary and tailor 3 custom drills.
- **Live Interruption Agent**: Monitors recording duration (prompting at the 15-second mark if no core answer has been reached) and RMS signal energy (nudging after 2.4 seconds of silence) in [src/audio/useVoiceSession.js](src/audio/useVoiceSession.js).
- **Crutch Memory Agent**: Tracks recurring fillers and code-switch crutches in browser `localStorage` (`fm_crutch_memory_v1`) to surface a targeted focus cue across practice sessions.
- **Role-Calibration Agent**: Adapts diagnostics and interviewer probes across `Campus Placement` (architecture and measurable metrics), `US Client Standup` (blocker, impact, ETA upfront), and `HR Behavioral` (compressed STAR delivery).

---

## Quick Start (Docker, Zero Secret Keys Required)

The application boots cleanly out of the box without a `.env` file or API keys. When no LLM keys are configured, it runs in **Local Deterministic Fallback** mode and includes 1-click sample diagnostics so evaluators can test every workflow immediately.

```bash
git clone https://github.com/haapuchu/fluencymirror.git
cd fluencymirror
docker compose up --build
```

Once running, open [http://localhost:3000](http://localhost:3000) for the landing overview and [http://localhost:3000/app](http://localhost:3000/app) for the practice workspace.

---

## Local Development (Node 22+)

```bash
npm install
npm run build
npm start
```

For concurrent Express API and Vite HMR development:

```bash
npm run dev
```

Run automated backend and PDF extraction smoke checks:

```bash
npm run test:smoke
```

---

## Environment Variables & BYOK Key Setup

All variables in [.env.example](.env.example) are optional. Fluency Mirror follows a **Bring Your Own Key (BYOK)** model: evaluatable out of the box in offline deterministic mode, with full AI coaching unlocked when you paste a key into **Capture & Model Settings** (saved only in browser `localStorage`) or configure `.env`:

- **Google Gemini (Recommended Free Tier):** Create a key in [Google AI Studio](https://aistudio.google.com/apikey) (`aistudio.google.com/apikey`) and paste it into **Capture & Model Settings > Gemini API Key** (top-right pill in `/app`).
- **OpenAI:** Create a key on [OpenAI Platform](https://platform.openai.com/api-keys), switch **LLM Provider** to **OpenAI**, and paste your `sk-...` key.
- **Wispr Flow API (Optional):** Only needed if switching from **Wispr Desktop + Mic** to **Wispr Flow API** streaming; obtain an `fl-...` developer key from [Wispr Flow Platform](https://platform.wisprflow.ai).

| Variable | Purpose | Default / Behavior When Omitted |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `3000` |
| `GEMINI_API_KEY` | Enables live Gemini coaching and custom drill generation | Falls back to UI BYOK key or deterministic local analysis |
| `GEMINI_MODEL` | Primary Gemini model identifier | `gemini-3.6-flash` (with automatic model fallback cascade) |
| `OPENAI_API_KEY` | Optional OpenAI key when `OpenAI` is selected in UI | Falls back to UI BYOK key or deterministic local analysis |
| `OPENAI_MODEL` | OpenAI model identifier | `gpt-4o-mini` |
| `WISPR_FLOW_API_KEY` | Optional `fl-...` key for live `/client_ws` streaming | Uses `Wispr Desktop + Mic` or `Browser Voice` mode |

### Supported Capture Modes

1. **Wispr Desktop + Mic (Default)**: Captures 16 kHz mono WAV audio in the browser (`AudioWorklet`), applies optional `3.2x` Hostel Whisper gain, records silence freezes over 1.2s, and keeps a masked dictation box focused for your Wispr Flow desktop hotkey.
2. **Wispr Flow API (BYOK `fl-...`)**: Mints a client token via `POST /api/wispr/token`, streams 1-second PCM WAV chunks to `wss://platform-api.wisprflow.ai/api/v1/dash/client_ws`, and automatically retries `POST /api/wispr/rest-fallback` if the socket closes early or returns fewer than 8 words.
3. **Browser Voice Fallback**: Uses browser `SpeechRecognition` alongside 16 kHz WAV recording when Wispr Desktop or a Wispr API key is unavailable.

---

## API Surface & Repository Structure

### Backend Routes (`server/index.js`)

- `GET /api/health` returns server status and boolean key availability (`envKeys.gemini`, `envKeys.openai`, `envKeys.wispr`).
- `POST /api/wispr/token` mints a short-lived Wispr Flow access token using BYOK headers or `WISPR_FLOW_API_KEY`.
- `POST /api/wispr/rest-fallback` proxies base64 WAV audio to Wispr Flow's REST transcription endpoint.
- `POST /api/job-context` parses public job posting metadata with SSRF and private-IP validation.
- `POST /api/resume-context` extracts stack terms (`dictionaryContext`), alignment summary, and custom drills from resume text or uploaded PDF files (`pdf-parse`).
- `POST /api/analyze` merges deterministic acoustic freeze timestamps and filler markers with Gemini/OpenAI or local fallback diagnostics.

### Project Structure

```text
fluencymirror/
├── docs/assets/          Dark/light SVG wordmarks and Scaler x Wispr Flow badge
├── demo/                 Sample resume PDF, LaTeX source, and job posting fixture
├── public/               Worklet audio processor (pcm-worklet.js) and static assets
├── server/               Express API server, LLM adapters, SSRF-checked URL parser, smoke tests
├── src/                  React application, landing page, Web Audio session hook, UI components
├── .env.example          Placeholder environment variable reference
├── Dockerfile            Multi-stage Node 22 Alpine container build
└── docker-compose.yml    Single-command container orchestration exposing port 3000
```

---

## Team & Credits

- **Author:** Yumnam Adit Singh
- **Team:** Team Lotux
- **Event:** Scaler x Wispr Flow Hackathon
- **Live App:** [https://fluencymirror.onrender.com](https://fluencymirror.onrender.com)
- **Repository:** [https://github.com/haapuchu/fluencymirror](https://github.com/haapuchu/fluencymirror)
