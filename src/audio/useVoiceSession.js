import { useCallback, useEffect, useRef, useState } from 'react';
import { encodeWavBytes, mergeInt16Chunks, uint8ToBase64 } from './wavUtils.js';

const DEFAULT_DICTIONARY = [
  'CGPA',
  'internship',
  'backend',
  'API',
  'deployment',
  'React',
  'Node.js',
  'PostgreSQL',
  'Docker',
  'microservices',
  'latency',
  'Wispr Flow',
];

export function useVoiceSession() {
  const [status, setStatus] = useState('idle'); // idle | connecting | recording | finalizing | error
  const [elapsedSec, setElapsedSec] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [noiseWarning, setNoiseWarning] = useState('');
  const [liveNudge, setLiveNudge] = useState('');
  const [silenceFreezes, setSilenceFreezes] = useState([]);
  const [rawTranscript, setRawTranscript] = useState('');
  const [cleanedTranscript, setCleanedTranscript] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [captureError, setCaptureError] = useState('');

  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const workletRef = useRef(null);
  const recognitionRef = useRef(null);
  const wsRef = useRef(null);
  const timerRef = useRef(null);

  const pcmChunksRef = useRef([]);
  const packetPosRef = useRef(0);
  const wisprTokenRef = useRef('');
  const wisprTranscriptRef = useRef('');
  const rawTranscriptRef = useRef('');
  const freezesRef = useRef([]);
  const silenceStartRef = useRef(null);
  const speechStartedRef = useRef(false);
  const startTsRef = useRef(0);
  const ambientSamplesRef = useRef([]);
  const nudge15FiredRef = useRef(false);
  const targetSecRef = useRef(45);
  const modeRef = useRef('wispr_desktop');
  const languageRef = useRef(['en', 'hi']);
  const dictionaryRef = useRef(DEFAULT_DICTIONARY);

  const cleanupMedia = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (workletRef.current) {
      try {
        workletRef.current.disconnect();
      } catch {
        // ignore
      }
      workletRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupMedia();
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, [cleanupMedia]);

  const stopRecording = useCallback(
    async ({ manualDictatedText = '' } = {}) => {
      setStatus('finalizing');
      const totalDuration = Math.max(1, Number(((Date.now() - startTsRef.current) / 1000).toFixed(1)));

      // Close any open silence freeze at end of recording
      if (silenceStartRef.current !== null) {
        const freezeDur = (Date.now() - silenceStartRef.current) / 1000;
        if (freezeDur >= 1.2) {
          freezesRef.current = [
            ...freezesRef.current,
            {
              startSec: Number(((silenceStartRef.current - startTsRef.current) / 1000).toFixed(1)),
              durationSec: Number(freezeDur.toFixed(1)),
            },
          ];
        }
        silenceStartRef.current = null;
      }
      setSilenceFreezes(freezesRef.current);

      cleanupMedia();

      // Build playable WAV blob for pill timestamp scrubbing
      const merged = mergeInt16Chunks(pcmChunksRef.current);
      let fullWavBase64 = '';
      if (merged.length > 0) {
        const wavBytes = encodeWavBytes(merged, 16000);
        const blob = new Blob([wavBytes], { type: 'audio/wav' });
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        fullWavBase64 = uint8ToBase64(wavBytes);
      }

      let finalClean = manualDictatedText.trim() || wisprTranscriptRef.current.trim();
      const finalRaw = rawTranscriptRef.current.trim();

      // If in Wispr API mode, commit WebSocket and retry REST fallback if needed
      if (modeRef.current === 'wispr_api' && wsRef.current) {
        const ws = wsRef.current;
        const wsPromise = new Promise((resolve) => {
          const timeout = setTimeout(() => resolve(wisprTranscriptRef.current), 4000);
          ws.addEventListener('message', (event) => {
            try {
              const msg = JSON.parse(event.data);
              if (msg?.text || msg?.transcript || msg?.body?.text) {
                const text = msg.text || msg.transcript || msg.body?.text || '';
                wisprTranscriptRef.current = text;
                if (msg.status === 'formatted' || msg.final || msg.type === 'final') {
                  clearTimeout(timeout);
                  resolve(text);
                }
              }
            } catch {
              // ignore non-json
            }
          });
          ws.addEventListener('close', () => {
            clearTimeout(timeout);
            resolve(wisprTranscriptRef.current);
          });
          ws.addEventListener('error', () => {
            clearTimeout(timeout);
            resolve(wisprTranscriptRef.current);
          });
        });

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'commit',
              total_packets: packetPosRef.current,
            })
          );
        }

        finalClean = (await wsPromise)?.trim() || finalClean;
        try {
          ws.close();
        } catch {
          // ignore
        }
        wsRef.current = null;

        // Automatic REST fallback if WS returned empty or <8 words
        const wordCount = finalClean ? finalClean.split(/\s+/).filter(Boolean).length : 0;
        if (wordCount < 8 && fullWavBase64 && wisprTokenRef.current) {
          try {
            const restRes = await fetch('/api/wispr/rest-fallback', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                clientToken: wisprTokenRef.current,
                audio: fullWavBase64,
                language: languageRef.current,
                context: {
                  app: { name: 'Fluency Mirror', type: 'other' },
                  dictionary_context: dictionaryRef.current,
                },
              }),
            });
            if (restRes.ok) {
              const restData = await restRes.json();
              const restText = restData?.text || restData?.transcript || '';
              if (restText.trim()) finalClean = restText.trim();
            }
          } catch {
            // keep existing transcript if REST retry fails
          }
        }
      }

      if (!finalClean && finalRaw) {
        finalClean = finalRaw;
      }

      setCleanedTranscript(finalClean);
      setRawTranscript(finalRaw || finalClean);
      setStatus('idle');

      return {
        rawTranscript: finalRaw || finalClean,
        cleanedTranscript: finalClean || finalRaw,
        durationSec: totalDuration,
        silenceFreezes: freezesRef.current,
      };
    },
    [cleanupMedia]
  );

  const startRecording = useCallback(
    async ({
      captureMode = 'wispr_desktop',
      whisperMode = false,
      targetSec = 45,
      language = ['en', 'hi'],
      dictionaryContext = [],
      wisprApiKey = '',
      onAutoTimerEnd,
    }) => {
      setCaptureError('');
      setNoiseWarning('');
      setLiveNudge('');
      setSilenceFreezes([]);
      setRawTranscript('');
      setCleanedTranscript('');
      setElapsedSec(0);

      modeRef.current = captureMode;
      targetSecRef.current = targetSec;
      languageRef.current = language;
      dictionaryRef.current = [...new Set([...DEFAULT_DICTIONARY, ...dictionaryContext])].slice(0, 40);
      pcmChunksRef.current = [];
      packetPosRef.current = 0;
      wisprTokenRef.current = '';
      wisprTranscriptRef.current = '';
      rawTranscriptRef.current = '';
      freezesRef.current = [];
      silenceStartRef.current = null;
      speechStartedRef.current = false;
      ambientSamplesRef.current = [];
      nudge15FiredRef.current = false;

      setStatus('connecting');

      try {
        // If Wispr API mode is selected, mint short-lived JWT first
        if (captureMode === 'wispr_api') {
          const tokenRes = await fetch('/api/wispr/token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(wisprApiKey ? { 'x-wispr-key': wisprApiKey } : {}),
            },
            body: JSON.stringify({ clientId: `fm_${Date.now()}` }),
          });
          const tokenData = await tokenRes.json();
          if (!tokenRes.ok || !tokenData.access_token) {
            throw new Error(tokenData.message || 'Wispr Flow API key not set or invalid.');
          }
          wisprTokenRef.current = tokenData.access_token;

          const wsUrl = `wss://platform-api.wisprflow.ai/api/v1/dash/client_ws?client_key=${encodeURIComponent(
            `Bearer ${tokenData.access_token}`
          )}`;
          const ws = new WebSocket(wsUrl);
          wsRef.current = ws;

          await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Wispr WebSocket connection timed out.')), 6000);
            ws.onopen = () => {
              clearTimeout(timer);
              ws.send(
                JSON.stringify({
                  type: 'auth',
                  access_token: tokenData.access_token,
                  language: languageRef.current,
                  context: {
                    app: { name: 'Fluency Mirror', type: 'other' },
                    dictionary_context: dictionaryRef.current,
                  },
                })
              );
              resolve();
            };
            ws.onerror = () => {
              clearTimeout(timer);
              reject(new Error('Wispr WebSocket connection failed.'));
            };
          });

          ws.onmessage = (event) => {
            try {
              const msg = JSON.parse(event.data);
              const txt = msg?.text || msg?.transcript || msg?.body?.text;
              if (txt) wisprTranscriptRef.current = txt;
            } catch {
              // ignore
            }
          };
        }

        // Request microphone with browser noiseSuppression + echoCancellation
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: !whisperMode,
          },
        });
        streamRef.current = stream;

        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioCtxRef.current = audioCtx;
        await audioCtx.audioWorklet.addModule('/pcm-worklet.js');

        const source = audioCtx.createMediaStreamSource(stream);
        const gainNode = audioCtx.createGain();
        // Hostel Whisper Mode boosts quiet speech 3.2x
        gainNode.gain.value = whisperMode ? 3.2 : 1.0;

        const workletNode = new AudioWorkletNode(audioCtx, 'pcm-16k-worklet');
        workletRef.current = workletNode;

        const silentSink = audioCtx.createGain();
        silentSink.gain.value = 0;

        source.connect(gainNode);
        gainNode.connect(workletNode);
        workletNode.connect(silentSink);
        silentSink.connect(audioCtx.destination);

        const rmsSpeechThreshold = whisperMode ? 0.01 : 0.015;
        startTsRef.current = Date.now();

        workletNode.port.onmessage = (event) => {
          const { type, rms, pcm } = event.data;
          const now = Date.now();
          const secElapsed = (now - startTsRef.current) / 1000;

          if (type === 'rms') {
            setVolumeLevel(Math.min(100, Math.round(rms * 600)));

            // Ambient noise check in first 2 seconds
            if (secElapsed <= 2.0) {
              ambientSamplesRef.current.push(rms);
              if (ambientSamplesRef.current.length >= 10 && !whisperMode) {
                const avg =
                  ambientSamplesRef.current.reduce((a, b) => a + b, 0) / ambientSamplesRef.current.length;
                if (avg > 0.085) {
                  setNoiseWarning('High background noise detected: move closer or enable Whisper Mode.');
                }
              }
            }

            // Speech vs >1.2s freeze tracking
            if (rms >= rmsSpeechThreshold) {
              speechStartedRef.current = true;
              if (silenceStartRef.current !== null) {
                const freezeDur = (now - silenceStartRef.current) / 1000;
                if (freezeDur >= 1.2) {
                  const newFreeze = {
                    startSec: Number(((silenceStartRef.current - startTsRef.current) / 1000).toFixed(1)),
                    durationSec: Number(freezeDur.toFixed(1)),
                  };
                  freezesRef.current = [...freezesRef.current, newFreeze];
                  setSilenceFreezes(freezesRef.current);
                }
                silenceStartRef.current = null;
                setLiveNudge('');
              }
            } else if (speechStartedRef.current) {
              if (silenceStartRef.current === null) {
                silenceStartRef.current = now;
              } else {
                const gap = (now - silenceStartRef.current) / 1000;
                if (gap >= 2.4) {
                  setLiveNudge('Nudge: Take a quick breath and state your next concrete point.');
                }
              }
            }
          }

          if (type === 'chunk' && pcm) {
            const int16 = new Int16Array(pcm);
            pcmChunksRef.current.push(int16);

            // Stream 1-second WAV chunk over Wispr WebSocket if connected
            if (modeRef.current === 'wispr_api' && wsRef.current?.readyState === WebSocket.OPEN) {
              const wavBytes = encodeWavBytes(int16, 16000);
              const base64Audio = uint8ToBase64(wavBytes);
              wsRef.current.send(
                JSON.stringify({
                  type: 'append',
                  position: packetPosRef.current,
                  audio_packets: {
                    packets: [base64Audio],
                    volumes: [Number(rms.toFixed(4))],
                    packet_duration: 1,
                    audio_encoding: 'wav',
                    byte_encoding: 'base64',
                  },
                })
              );
              packetPosRef.current += 1;
            }
          }
        };

        // Parallel verbatim Web Speech API pass (preserves fillers & Hinglish crutches locally)
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-IN';
          let committedFinal = '';

          recognition.onresult = (evt) => {
            let interim = '';
            for (let i = evt.resultIndex; i < evt.results.length; i++) {
              const transcript = evt.results[i][0].transcript;
              if (evt.results[i].isFinal) {
                committedFinal += `${transcript} `;
              } else {
                interim += transcript;
              }
            }
            const combined = `${committedFinal}${interim}`.trim();
            rawTranscriptRef.current = combined;
            setRawTranscript(combined);
          };

          recognition.onerror = () => {
            // Non-fatal: audio recording + Wispr still work cleanly
          };

          try {
            recognition.start();
            recognitionRef.current = recognition;
          } catch {
            // ignore if already running
          }
        }

        setStatus('recording');

        timerRef.current = setInterval(() => {
          const sec = Math.floor((Date.now() - startTsRef.current) / 1000);
          setElapsedSec(sec);
          if (sec >= 15 && !nudge15FiredRef.current) {
            nudge15FiredRef.current = true;
            setLiveNudge('15s mark: Make sure you have stated your direct core answer!');
          }
          if (sec >= targetSecRef.current && onAutoTimerEnd) {
            onAutoTimerEnd();
          }
        }, 250);
      } catch (err) {
        cleanupMedia();
        setStatus('error');
        setCaptureError(err.message || 'Microphone or Wispr connection error.');
      }
    },
    [cleanupMedia]
  );

  return {
    status,
    elapsedSec,
    volumeLevel,
    noiseWarning,
    liveNudge,
    silenceFreezes,
    rawTranscript,
    cleanedTranscript,
    audioUrl,
    captureError,
    startRecording,
    stopRecording,
    setRawTranscript,
    setCleanedTranscript,
  };
}
