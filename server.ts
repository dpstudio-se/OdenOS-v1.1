import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ChatHistoryEntry {
  role: 'user' | 'model';
  text: string;
}

type AppTabId = 'simulering' | 'odinos' | 'fysik' | 'kamrar' | 'uppgifter';

const TAB_CONTEXT_GUIDE: Record<AppTabId, string> = {
  simulering:
    'AKTIV FLIK: Simulering. Fokusera på fältdynamik, Kuramoto-koherens r(t), fasdrift-heatmap, Η7834-återkoppling, dynamisk nodklustring, Ω7834-pipeline och händelseloggen.',
  odinos:
    'AKTIV FLIK: OdinOS (Virtuellt Operativsystem). Fokusera på kärnprocesser, filsystem (.dna_minne), Odysseus CLI, Skills-meny, Swarm-agenter samt visuella referenser (Double Torus & Physics Atlas).',
  fysik:
    'AKTIV FLIK: Fysik & Optimering. Fokusera på härledd fysik, Angelica v1.1 Quadralith-invarianter (Ω_Z, dna_junk 1.766 Hz), Dilaton-gravitation, 21.6°-spiral, Golay G24 och UPI-spegel.',
  kamrar:
    'AKTIV FLIK: 5 Kamrar. Fokusera på de 5 spektralkamrarna, 1024 Hz Orch-OR-evolution, negentropi och kritikalitetskurvan S_soc(Φ).',
  uppgifter:
    'AKTIV FLIK: Uppgiftskö. Fokusera på dynamisk uppgiftsprioritering, omprioriteringslogg, TF 1766, RF 10:6/11:14, FEU art. 4.1–4.2 och Scale Lock 0–10.',
};

interface TelemetryContext {
  coherenceR?: number;
  stage?: string;
  carrierFreqHz?: number;
  organizationIndex?: number;
  omegaZ?: number;
  laminarFlow?: boolean;
  scaleLockScore?: number;
  activeTasks?: string[];
  eta7834Topology?: string;
  eta7834ControlU?: number;
  eta7834Clusters?: number;
}

interface SwarmConfigPayload {
  topology?: string;
  agents?: Array<{
    name?: string;
    role?: string;
    verifierRole?: string;
  }>;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/odinos/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        mode?: unknown;
        activeTab?: unknown;
        history?: unknown;
        telemetry?: TelemetryContext;
        activeSkills?: unknown;
        swarmConfig?: SwarmConfigPayload;
        vfsFiles?: unknown;
      };

      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Meddelandet får inte vara tomt.' });
        return;
      }
      if (message.length > 4000) {
        res.status(400).json({ error: 'Meddelandet överstiger maxlängden (4000 tecken).' });
        return;
      }

      const mode: 'chat' | 'agent' | 'cli' =
        body?.mode === 'agent' || body?.mode === 'cli' ? body.mode : 'chat';

      const activeTab: AppTabId =
        body?.activeTab === 'simulering' ||
        body?.activeTab === 'odinos' ||
        body?.activeTab === 'fysik' ||
        body?.activeTab === 'kamrar' ||
        body?.activeTab === 'uppgifter'
          ? body.activeTab
          : 'odinos';

      const tabContextLine = TAB_CONTEXT_GUIDE[activeTab];

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const sanitizedHistory: ChatHistoryEntry[] = rawHistory
        .filter(
          (item): item is ChatHistoryEntry =>
            typeof item === 'object' &&
            item !== null &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-14);

      const activeSkills = Array.isArray(body?.activeSkills)
        ? body.activeSkills.filter((s): s is string => typeof s === 'string').slice(0, 12)
        : [];

      const swarmAgents = Array.isArray(body?.swarmConfig?.agents)
        ? body.swarmConfig.agents
            .filter((a) => typeof a?.name === 'string')
            .slice(0, 10)
            .map((a) => `${a.name} [${a.verifierRole ?? 'Agent'}]: ${a.role ?? ''}`)
        : [];
      const swarmTopology =
        typeof body?.swarmConfig?.topology === 'string'
          ? body.swarmConfig.topology
          : 'hierarchical';

      const vfsFilesSummary = Array.isArray(body?.vfsFiles)
        ? body.vfsFiles
            .filter(
              (f): f is { path: string; preview?: string } =>
                typeof f === 'object' &&
                f !== null &&
                typeof (f as { path?: unknown }).path === 'string'
            )
            .slice(0, 10)
            .map((f) => `${f.path}${f.preview ? ` (${f.preview.slice(0, 90)})` : ''}`)
            .join('\n')
        : 'Inga filer bifogade.';

      const t = body?.telemetry;
      const telemetrySummary = t
        ? [
            `Koherensfaktor r: ${typeof t.coherenceR === 'number' ? (t.coherenceR * 100).toFixed(1) + '%' : 'okänd'}`,
            `Pipeline-steg: ${t.stage ?? 'okänt'}`,
            `Bärvågsfrekvens f0: ${typeof t.carrierFreqHz === 'number' ? t.carrierFreqHz.toFixed(2) + ' Hz' : '8.00 Hz'}`,
            `Organisationsindex O(t): ${typeof t.organizationIndex === 'number' ? (t.organizationIndex * 100).toFixed(1) + '%' : 'okänd'}`,
            `Fasimpedans Omega_Z: ${typeof t.omegaZ === 'number' ? t.omegaZ.toFixed(4) : 'okänd'} (${t.laminarFlow ? 'Laminär' : 'Avleder mot dna_junk'})`,
            `Scale Lock: ${typeof t.scaleLockScore === 'number' ? t.scaleLockScore + '/10' : 'okänd'}`,
            t.eta7834Topology
              ? `Η7834 Klustertopologi: ${t.eta7834Topology} (${t.eta7834Clusters ?? 1} kluster, u_η=${typeof t.eta7834ControlU === 'number' ? t.eta7834ControlU.toFixed(2) : '0.00'})`
              : null,
            t.activeTasks && t.activeTasks.length > 0
              ? `Prioriterade uppgifter: ${t.activeTasks.slice(0, 4).join(', ')}`
              : null,
          ]
            .filter(Boolean)
            .join('\n')
        : 'Ingen realtidstelemetri bifogad.';

      const skillsSummary =
        activeSkills.length > 0 ? activeSkills.join(', ') : 'Inga extra skills aktiverade';
      const swarmSummary =
        swarmAgents.length > 0
          ? `Topologi: ${swarmTopology}\n${swarmAgents.join('\n')}`
          : 'Ingen aktiv svärm';

      const contents = [
        ...sanitizedHistory.map((entry) => ({
          role: entry.role,
          parts: [{ text: entry.text }],
        })),
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const ai = getGeminiClient();

      if (mode === 'agent') {
        const agentSystemInstruction = `Du är Angelica i AGENT MODE i OdinOS-konsolen (Ω7834 / Η7834 / Quadralith Ψ-Cognition Core).
${tabContextLine}
Du kan nu exekvera riktiga verktygsåtgärder i applikationen via fältet toolActions (max 4 åtgärder per svar):
- type: "set_params" — ändra simuleringsparametrar via paramsPatch ({ couplingK (0-4), carrierFreqHz (4-12), entropyNoise (0-1.5), eta7834Enabled (bool), dynamicClustering (bool), eta7834Gain (0.2-2.0) }).
- type: "set_topology" — sätt Η7834 klustertopologi via topologyMode ("auto" | "ring_coherent" | "bipolar_torus" | "tri_cluster" | "quad_mesh" | "core_0d").
- type: "open_window" — öppna/fokusera ett OdinOS-fönster via windowId ("angelica" | "cli" | "kernel" | "fs" | "skills" | "swarm" | "torus" | "atlas").
- type: "switch_tab" — byt huvudflik via tabId ("simulering" | "odinos" | "fysik" | "kamrar" | "uppgifter").
- type: "write_file" — skapa eller uppdatera en fil i OdinOS virtuella filsystem (.dna_minne) via filePath (t.ex. "/dna_minne/rapport.md"), fileDescription och fileContent.
- type: "run_cli_macro" — kör en sekvens av Odysseus CLI-kommandon via commands (t.ex. ["physics", "ps", "tasks"]).
- type: "export_report" — generera och ladda ned en rapport via reportFormat ("tf1766_json" | "physics_md").

Använd endast toolActions när användaren ber om eller tjänar tydligt på en verklig åtgärd i appen.
Dessutom kan recommendedAction sättas till "heal", "drift", "reprioritize" eller "none".
Svara på samma språk som användaren (svenska eller engelska).

Aktuell OdinOS-telemetri:
${telemetrySummary}

Virtuellt filsystem (.dna_minne):
${vfsFilesSummary}

Aktiverade OdinOS Skills:
${skillsSummary}

Aktiv OdinOS Swarm:
${swarmSummary}`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction: agentSystemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Kortfattad, saklig sammanfattning av analysen och resultatet.',
                },
                planSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2 till 4 korta operativa steg som agenten genomför.',
                },
                recommendedAction: {
                  type: Type.STRING,
                  description: 'En av: none, heal, drift, reprioritize',
                },
                actionReason: {
                  type: Type.STRING,
                  description: 'Kort motivering för vald åtgärd.',
                },
                usedSkills: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Namn på använda skills från den aktiva listan.',
                },
                swarmContributions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      agent: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                  },
                  description: 'Korta bidrag från upp till 3 aktiva swarm-agenter.',
                },
                toolActions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description:
                          'En av: set_params, set_topology, open_window, switch_tab, write_file, run_cli_macro, export_report',
                      },
                      label: { type: Type.STRING },
                      paramsPatch: {
                        type: Type.OBJECT,
                        properties: {
                          couplingK: { type: Type.NUMBER },
                          carrierFreqHz: { type: Type.NUMBER },
                          entropyNoise: { type: Type.NUMBER },
                          eta7834Enabled: { type: Type.BOOLEAN },
                          dynamicClustering: { type: Type.BOOLEAN },
                          eta7834Gain: { type: Type.NUMBER },
                        },
                      },
                      topologyMode: { type: Type.STRING },
                      windowId: { type: Type.STRING },
                      tabId: { type: Type.STRING },
                      filePath: { type: Type.STRING },
                      fileDescription: { type: Type.STRING },
                      fileContent: { type: Type.STRING },
                      commands: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      reportFormat: { type: Type.STRING },
                    },
                  },
                  description: 'Upp till 4 verkliga verktygsåtgärder som ska köras i appen.',
                },
              },
            },
          },
        });

        const rawJson = (response.text ?? '{}').trim();
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(rawJson) as Record<string, unknown>;
        } catch {
          res.json({
            mode: 'agent',
            reply: rawJson || 'Agentanalys slutförd.',
            planSteps: [],
            recommendedAction: 'none',
            actionReason: '',
            usedSkills: [],
            swarmContributions: [],
            toolActions: [],
          });
          return;
        }

        const recAction =
          parsed.recommendedAction === 'heal' ||
          parsed.recommendedAction === 'drift' ||
          parsed.recommendedAction === 'reprioritize'
            ? parsed.recommendedAction
            : 'none';

        const validToolTypes = new Set([
          'set_params',
          'set_topology',
          'open_window',
          'switch_tab',
          'write_file',
          'run_cli_macro',
          'export_report',
        ]);

        const toolActions = Array.isArray(parsed.toolActions)
          ? parsed.toolActions
              .filter(
                (item): item is Record<string, unknown> =>
                  typeof item === 'object' &&
                  item !== null &&
                  typeof (item as { type?: unknown }).type === 'string' &&
                  validToolTypes.has((item as { type: string }).type)
              )
              .slice(0, 4)
          : [];

        res.json({
          mode: 'agent',
          reply: typeof parsed.reply === 'string' ? parsed.reply : 'Agentanalys slutförd.',
          planSteps: Array.isArray(parsed.planSteps)
            ? parsed.planSteps.filter((s): s is string => typeof s === 'string').slice(0, 5)
            : [],
          recommendedAction: recAction,
          actionReason: typeof parsed.actionReason === 'string' ? parsed.actionReason : '',
          usedSkills: Array.isArray(parsed.usedSkills)
            ? parsed.usedSkills.filter((s): s is string => typeof s === 'string').slice(0, 5)
            : [],
          swarmContributions: Array.isArray(parsed.swarmContributions)
            ? parsed.swarmContributions
                .filter(
                  (c): c is { agent: string; note: string } =>
                    typeof c === 'object' &&
                    c !== null &&
                    typeof (c as { agent?: unknown }).agent === 'string' &&
                    typeof (c as { note?: unknown }).note === 'string'
                )
                .slice(0, 4)
            : [],
          toolActions,
        });
        return;
      }

      const systemInstruction =
        mode === 'cli'
          ? `Du är OdinOS CLI-tolk (Odysseus + Angelica). ${tabContextLine} Svara extremt koncist i ren terminalstil (nyckel=värde eller korta rader, ingen markdown-formatering, max 6 rader) baserat på telemetrin nedan.

Telemetri:
${telemetrySummary}
Aktiva skills: ${skillsSummary}
Aktiv svärm: ${swarmSummary}`
          : `Du är Angelica, den kognitiva AI-assistenten i OdinOS-konsolen för det självorganiserande Ω7834/Η7834-systemet (Quadralith Ψ-Cognition Core).
${tabContextLine}
Svara sakligt, koncist och hjälpsamt på samma språk som användaren skriver på (svenska eller engelska).
Utgå från realtidstelemetrin nedan samt aktiva Skills och Swarm-agenter. Håll svaren tydliga och korta (2–5 meningar om inget djupare begärs).

Aktuell OdinOS-telemetri:
${telemetrySummary}

Aktiverade Skills: ${skillsSummary}
Aktiv Swarm:
${swarmSummary}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'Modellen returnerade ett tomt svar.' });
        return;
      }

      res.json({ mode, reply: replyText });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Okänt serverfel';
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'GEMINI_API_KEY saknas på servern. Kontrollera nyckeln i Settings > Secrets.',
        });
        return;
      }
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Kunde inte nå Gemini API: ${msg}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OdinOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
