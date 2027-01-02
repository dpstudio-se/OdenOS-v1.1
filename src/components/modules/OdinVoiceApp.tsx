import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square, Volume2 } from 'lucide-react';

interface TranscriptEntry {
  id: number;
  speaker: 'user' | 'model';
  text: string;
  time: string;
}

const VOICE_OPTIONS = ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede'] as const;

function float32ToInt16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64Pcm24kToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export const OdinVoiceApp: React.FC = () => {
  const [voiceName, setVoiceName] = useState<(typeof VOICE_OPTIONS)[number]>('Zephyr');
  const [systemPrompt, setSystemPrompt] = useState(
    'Du är Angelica i OdinOS. Svara kortfattat, tydligt och sakligt på svenska eller det språk användaren talar.'
  );
  const [sessionState, setSessionState] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextStartTimeRef = useRef<number>(0);
  const mutedRef = useRef(false);
  mutedRef.current = isMuted;

  const stopPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  }, []);

  const appendTranscript = useCallback((speaker: 'user' | 'model', chunk: string) => {
    const clean = chunk.trim();
    if (!clean) return;
    const now = new Date().toLocaleTimeString('sv-SE', { hour12: false });
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker && Date.now() - last.id < 4500) {
        return [
          ...prev.slice(0, -1),
          { ...last, text: `${last.text} ${clean}`.replace(/\s+/g, ' ').trim() },
        ];
      }
      return [...prev.slice(-40), { id: Date.now() + Math.random(), speaker, text: clean, time: now }];
    });
  }, []);

  const teardown = useCallback(() => {
    stopPlayback();
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close();
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'stop' }));
      }
      wsRef.current.close();
      wsRef.current = null;
    }
    setMicLevel(0);
    setSessionState('idle');
  }, [stopPlayback]);

  useEffect(() => {
    return () => teardown();
  }, [teardown]);

  const startSession = async () => {
    setErrorMsg(null);
    setSessionState('connecting');

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = mediaStream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            voiceName,
            systemInstruction: systemPrompt,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          setSessionState('live');
          const source = inputCtx.createMediaStreamSource(mediaStream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (ev) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            const channel = ev.inputBuffer.getChannelData(0);
            let sum = 0;
            for (let i = 0; i < channel.length; i++) sum += channel[i] * channel[i];
            const rms = Math.sqrt(sum / channel.length);
            setMicLevel(mutedRef.current ? 0 : Math.min(1, rms * 6));
            if (mutedRef.current) return;
            const b64 = float32ToInt16Base64(channel);
            ws.send(JSON.stringify({ type: 'audio', data: b64 }));
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);
          return;
        }

        if (msg.type === 'audio' && typeof msg.data === 'string' && outputCtxRef.current) {
          const ctx = outputCtxRef.current;
          const samples = base64Pcm24kToFloat32(msg.data);
          const buffer = ctx.createBuffer(1, samples.length, 24000);
          buffer.getChannelData(0).set(samples);
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(ctx.destination);
          const startAt = Math.max(ctx.currentTime, nextStartTimeRef.current);
          src.start(startAt);
          nextStartTimeRef.current = startAt + buffer.duration;
          activeSourcesRef.current.push(src);
          src.onended = () => {
            activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== src);
          };
          return;
        }

        if (msg.type === 'interrupted') {
          stopPlayback();
          return;
        }

        if (msg.type === 'input_transcript' && typeof msg.text === 'string') {
          appendTranscript('user', msg.text);
          return;
        }

        if (msg.type === 'output_transcript' && typeof msg.text === 'string') {
          appendTranscript('model', msg.text);
          return;
        }

        if (msg.type === 'error' && typeof msg.message === 'string') {
          setErrorMsg(msg.message);
          teardown();
          return;
        }

        if (msg.type === 'closed') {
          teardown();
        }
      };

      ws.onerror = () => {
        setErrorMsg('WebSocket-anslutningen till /api/live misslyckades.');
        teardown();
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kunde inte öppna mikrofonen.';
      setErrorMsg(msg);
      teardown();
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
    appendTranscript('user', clean);
    setTextInput('');
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E14] text-slate-200">
      {/* Controls Header */}
      <div className="p-3 border-b border-[#1E2636] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-mono text-slate-400 uppercase">Röst:</label>
            <select
              value={voiceName}
              disabled={sessionState !== 'idle'}
              onChange={(e) => setVoiceName(e.target.value as (typeof VOICE_OPTIONS)[number])}
              className="bg-[#111620] border border-[#1E2636] px-2 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500/60"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {sessionState === 'live' && (
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className={`px-2.5 py-1 border text-xs font-mono flex items-center gap-1.5 ${
                  isMuted
                    ? 'border-amber-500/60 text-amber-300 bg-amber-500/10'
                    : 'border-[#1E2636] text-slate-300 hover:bg-[#161D2B]'
                }`}
              >
                {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {isMuted ? 'Tystad' : 'Mikrofon på'}
              </button>
            )}

            {sessionState === 'idle' ? (
              <button
                type="button"
                onClick={startSession}
                className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/30 text-xs font-mono flex items-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5" />
                Starta röstsamtal
              </button>
            ) : (
              <button
                type="button"
                onClick={teardown}
                className="px-3 py-1.5 bg-rose-500/20 border border-rose-500/60 text-rose-200 hover:bg-rose-500/30 text-xs font-mono flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" />
                Avsluta
              </button>
            )}
          </div>
        </div>

        {/* System prompt + audio level meter */}
        <input
          type="text"
          value={systemPrompt}
          disabled={sessionState !== 'idle'}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="Systeminstruktion för röstsamtalet..."
          className="w-full bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 disabled:opacity-60"
        />

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <Volume2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <div className="flex-1 h-1.5 bg-[#111620] border border-[#1E2636] overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-75"
              style={{ width: `${Math.round(micLevel * 100)}%` }}
            />
          </div>
          <span className="tabular-nums">
            {sessionState === 'live'
              ? 'LIVE 16k→24k'
              : sessionState === 'connecting'
                ? 'ANSLUTER...'
                : 'REDO'}
          </span>
        </div>

        {errorMsg && (
          <div className="p-2 border border-rose-500/50 bg-rose-500/10 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Live Transcript */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {transcript.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center px-6 text-xs text-slate-500">
            Tryck på &ldquo;Starta röstsamtal&rdquo; för dubbelriktad talkommunikation i realtid med Gemini 4 Live. Du kan avbryta modellen när som helst genom att tala.
          </div>
        ) : (
          transcript.map((item) => (
            <div
              key={item.id}
              className={`p-2.5 border text-xs ${
                item.speaker === 'user'
                  ? 'border-cyan-500/30 bg-cyan-500/5 ml-6'
                  : 'border-[#1E2636] bg-[#111620] mr-6'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1">
                <span className={item.speaker === 'user' ? 'text-cyan-300' : 'text-emerald-300'}>
                  {item.speaker === 'user' ? 'DU' : `GEMINI LIVE (${voiceName})`}
                </span>
                <span className="tabular-nums">{item.time}</span>
              </div>
              <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{item.text}</p>
            </div>
          ))
        )}
      </div>

      {/* Optional text injection during live session */}
      <form onSubmit={handleSendText} className="p-2.5 border-t border-[#1E2636] flex gap-2">
        <input
          type="text"
          value={textInput}
          disabled={sessionState !== 'live'}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder={
            sessionState === 'live'
              ? 'Skicka ett textinlägg in i röstsamtalet...'
              : 'Starta röstsession för att skicka meddelanden...'
          }
          className="flex-1 bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sessionState !== 'live' || !textInput.trim()}
          className="px-3 py-1.5 border border-cyan-500/50 text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-40 text-xs font-mono flex items-center gap-1"
        >
          <Send className="w-3.5 h-3.5" />
          Skicka
        </button>
      </form>
    </div>
  );
};
