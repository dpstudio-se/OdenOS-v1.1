import type { Server as HttpServer } from 'http';
import { LiveServerMessage, Modality } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import { getBetaAi } from './geminiClients';

const ALLOWED_VOICES = new Set(['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede', 'Leda']);

interface ClientLiveMessage {
  type?: 'start' | 'audio' | 'text' | 'stop';
  voiceName?: string;
  systemInstruction?: string;
  data?: string;
  text?: string;
}

export function attachLiveVoiceBridge(server: HttpServer): void {
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<ReturnType<typeof getBetaAi>['live']['connect']>> | null =
      null;
    let isClosing = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const closeSession = () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
    };

    clientWs.on('message', async (raw) => {
      let msg: ClientLiveMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientLiveMessage;
      } catch {
        safeSend({ type: 'error', message: 'Ogiltigt meddelandeformat.' });
        return;
      }

      if (msg.type === 'start') {
        if (liveSession) {
          closeSession();
          isClosing = false;
        }
        const voiceName =
          typeof msg.voiceName === 'string' && ALLOWED_VOICES.has(msg.voiceName)
            ? msg.voiceName
            : 'Zephyr';
        const customPrompt =
          typeof msg.systemInstruction === 'string' && msg.systemInstruction.trim()
            ? msg.systemInstruction.trim().slice(0, 1200)
            : 'Du är Angelica, röstassistent i OdinOS. Svara naturligt, kortfattat och sakligt på svenska eller det språk användaren talar.';

        try {
          const liveAi = getBetaAi();
          liveSession = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: customPrompt,
            },
            callbacks: {
              onopen: () => {
                safeSend({ type: 'ready', voiceName });
              },
              onmessage: (serverMsg: LiveServerMessage) => {
                const sc = serverMsg.serverContent;
                if (sc?.modelTurn?.parts) {
                  for (const part of sc.modelTurn.parts) {
                    if (part.inlineData?.data) {
                      safeSend({ type: 'audio', data: part.inlineData.data });
                    }
                  }
                }
                if (sc?.interrupted) {
                  safeSend({ type: 'interrupted' });
                }
                if (sc?.inputTranscription?.text) {
                  safeSend({ type: 'input_transcript', text: sc.inputTranscription.text });
                }
                if (sc?.outputTranscription?.text) {
                  safeSend({ type: 'output_transcript', text: sc.outputTranscription.text });
                }
                if (sc?.turnComplete) {
                  safeSend({ type: 'turn_complete' });
                }
              },
              onerror: (err: unknown) => {
                const detail =
                  err instanceof Error
                    ? err.message
                    : typeof err === 'object' && err !== null && 'message' in err
                      ? String((err as { message: unknown }).message)
                      : 'Röstsessionen tappade kontakten.';
                safeSend({ type: 'error', message: detail });
              },
              onclose: () => {
                if (!isClosing) {
                  safeSend({ type: 'closed' });
                }
              },
            },
          });
        } catch (err: unknown) {
          const detail = err instanceof Error ? err.message : 'Kunde inte starta Gemini Live.';
          safeSend({
            type: 'error',
            message:
              detail === 'GEMINI_API_KEY_MISSING'
                ? 'GEMINI_API_KEY saknas på servern.'
                : `Kunde inte ansluta till Gemini Live: ${detail}`,
          });
        }
        return;
      }

      if (msg.type === 'audio' && typeof msg.data === 'string' && liveSession) {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } catch {
          // ignore transient stream frame errors while closing
        }
        return;
      }

      if (msg.type === 'text' && typeof msg.text === 'string' && liveSession) {
        const cleanText = msg.text.trim().slice(0, 2000);
        if (cleanText) {
          try {
            liveSession.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: cleanText }] }],
              turnComplete: true,
            });
          } catch (err: unknown) {
            safeSend({
              type: 'error',
              message: err instanceof Error ? err.message : 'Kunde inte skicka text.',
            });
          }
        }
        return;
      }

      if (msg.type === 'stop') {
        closeSession();
        safeSend({ type: 'closed' });
      }
    });

    clientWs.on('close', () => {
      closeSession();
    });

    clientWs.on('error', () => {
      closeSession();
    });
  });
}
