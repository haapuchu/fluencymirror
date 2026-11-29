# Personalized Demo Speeches — Adit Singh (Fluency Mirror)

Use with [Adit_Singh_Resume.pdf](./Adit_Singh_Resume.pdf) and [Adit_Target_Job_Description.md](./Adit_Target_Job_Description.md) (or click **Load Demo** inside `/app`).

These lines are engineered against Fluency Mirror's exact acoustic & text rules (`Time-to-Point` preamble detector, Hinglish map, English fillers, `>1.2s` RMS freeze detector, and Wispr Flow `dictionary_context` technical terms) so every diagnostic feature lights up clearly during a live demo.

---

## Speech Pack 1: Project Pitch ("Explain Fluency Mirror")
*Ideal for: Tailored Project Prompt or Campus Placement (`Explain Final-Year Project`)*

### Attempt 1 — Intentionally Unpolished (~22–24 seconds)
> "So basically hi everyone, uhh honestly first of all thank you for watching today, actually before I jump into the codebase I just want to share why we started thinking about this...
> **[PAUSE SILENTLY FOR 1.5 SECONDS]**
> ...matlab millions of Indian grads write clean code, toh like under live interview pressure they freeze or ramble. Basically we built Fluency Mirror using Wispr Flow with AudioWorklet at 16 kilohertz, plus Hostel Whisper Mode, to catch pauses and fillers and tighten answers under 5 seconds."

**What this showcases live in Fluency Mirror:**
- **Time-to-Point (`>5s` delay):** Triggered cleanly (`~7–9s`) by the `"So basically hi everyone, uhh honestly first of all thank you for watching today..."` warm-up preamble before getting to Fluency Mirror.
- **Hinglish Crutch Pins (Purple):** `matlab` (`-> that means`) and `toh` (`-> so`).
- **English Filler Pins (Amber):** `basically`, `actually`, `like`.
- **Acoustic Freeze Band & Pin (Red):** `Freeze (1.5s)` from the silent pause, scrubbable directly on the 64-bar waveform.
- **`dictionary_context` Accuracy:** Wispr Flow cleanly spells `Fluency Mirror`, `Wispr Flow`, `AudioWorklet`, and `Hostel Whisper Mode`.

### Attempt 2 — Tightened Re-Speak from 3 Anchor Beats (~14 seconds)
> "I built Fluency Mirror, a voice-first interview coach powered by Wispr Flow and Gemini that helps Indian engineers stop stalling and rambling in the first 60 seconds. Using 16 kilohertz AudioWorklet capture and 3.2x Hostel Whisper Mode, it pins exact fillers and freezes onto an interactive waveform, then guides candidates to re-speak from three Anchor Beats until their Time-to-Point drops below 5 seconds."

**What this showcases live on Re-Speak Delta:**
- **Time-to-Point:** Drops to `~2s` (**On Target (<5s)** green badge).
- **Crutches / min & Freezes `>1.2s`:** Drops cleanly to **0** across all three delta tiles (`Attempt 1 -> Attempt 2`).

---

## Speech Pack 2: US Client Standup Update (Engineering Tradeoffs)
*Ideal for: `US Client Standup` drill or Tailored Architecture Prompt*

### Attempt 1 — Intentionally Unpolished (~20 seconds)
> "Good morning everyone, umm actually before giving my status today I wanted to mention we had a lot of campus network fluctuations last night, so yeah...
> **[PAUSE SILENTLY FOR 1.5 SECONDS]**
> ...matlab when campus Wi-Fi dropped packets on the Wispr Flow WebSocket stream or returned under 8 words, toh basically our diagnostics stalled. So like today I am wiring the REST audio fallback and deterministic offline analyzer before 4 PM IST."

### Attempt 2 — Tightened Metric-First Standup (~12 seconds)
> "Yesterday I resolved packet-drop stalls on our Wispr Flow WebSocket pipeline. If a stream fails or returns under 8 words, the app automatically retries via the REST audio endpoint and falls back to our offline rule engine. All smoke tests are passing and the Render deploy ships today."

---

## Speech Pack 3: End-to-End Ownership & Deployment (`HR Behavioral` Tailored Drill)
*Ideal for: Tailored HR Behavioral drill ("Ownership in Hackathon Delivery")*

### Attempt 1 — Intentionally Unpolished (~20 seconds)
> "Actually during the Scaler x Wispr Flow hackathon, basically I saw how friends from Tier 2 colleges froze on interviews even when their code worked...
> **[PAUSE SILENTLY FOR 1.5 SECONDS]**
> ...matlab everyone gave them accent scripts, toh we shipped Fluency Mirror end-to-end with zero-secret Docker deployment on Render, Hostel Whisper Mode, and offline fallbacks so anyone can open it with zero signup."

### Attempt 2 — Tightened STAR Answer (~13 seconds)
> "I took Fluency Mirror from a Scaler x Wispr Flow hackathon concept to live zero-secret Docker production on Render. Recognizing that Tier 2 and Tier 3 students stall in shared hostels, I shipped 3.2x Hostel Whisper Mode, Blind Capture masking, and full offline fallback so candidates run a full voice diagnostic in under 60 seconds with zero signup."

---

## Speech Pack 4: Follow-Up Probe Response (Click `Answer This Probe ->`)
*Ideal for: Demonstrating Card 4 (`AI Interviewer Follow-Up Probes`) live*

### Direct Architecture Defense (~15 seconds)
> "We hide dictated text during Blind Capture because seeing live words lets speakers pause and self-edit, hiding the exact disfluencies that hurt live interviews. Keeping text masked forces genuine spoken recall while Wispr Flow generates clean text and 16 kilohertz browser audio isolates silent freezes over 1.2 seconds."
