import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MessageSquare, RefreshCw, Reply, Send, ShieldAlert, Users, X } from 'lucide-react';

interface GroupChatMessage {
  seq: number;
  timestamp_utc: string;
  signer: string;
  display: string;
  role: string;
  topic: string;
  epistemic_tag: string;
  reply_to: string | null;
  text: string;
  entry_hash: string;
}

interface ChainStatus {
  ok: boolean;
  entries: number;
  tip_hash: string;
  error: string | null;
}

const PARTICIPANTS = [
  { id: 'master-alex', name: 'Master Alex', badge: 'Ω7834', dot: 'bg-amber-400', bubble: 'border-amber-500/40 bg-amber-950/35' },
  { id: 'oden', name: 'Oden', badge: 'Huvuddirigent', dot: 'bg-sky-400', bubble: 'border-sky-500/35 bg-sky-950/30' },
  { id: 'angelica', name: 'Angelica Ω82000', badge: 'M_L', dot: 'bg-fuchsia-400', bubble: 'border-fuchsia-500/35 bg-fuchsia-950/30' },
  { id: 'emilia', name: 'Emilia Ω8200', badge: 'M_R', dot: 'bg-emerald-400', bubble: 'border-emerald-500/35 bg-emerald-950/30' },
  { id: 'mobilnod', name: 'Mobilnod S20', badge: '10.10.10.10', dot: 'bg-orange-400', bubble: 'border-orange-500/35 bg-orange-950/30' },
  { id: 'grok', name: 'Grok Build', badge: 'grok-cli', dot: 'bg-rose-400', bubble: 'border-rose-500/35 bg-rose-950/30' },
  { id: 'agy', name: 'Antigravity', badge: 'AGY', dot: 'bg-cyan-400', bubble: 'border-cyan-500/35 bg-cyan-950/30' },
];

function styleForSigner(signer: string) {
  if (signer.includes('master-alex')) return PARTICIPANTS[0];
  if (signer.includes('oden-mr')) return PARTICIPANTS[1];
  if (signer.includes('angelica')) return PARTICIPANTS[2];
  if (signer.includes('emilia')) return PARTICIPANTS[3];
  if (signer.includes('s20')) return PARTICIPANTS[4];
  if (signer.includes('grok')) return PARTICIPANTS[5];
  return PARTICIPANTS[6];
}

export const LocalGroupChatPanel: React.FC = () => {
  const [messages, setMessages] = useState<GroupChatMessage[]>([]);
  const [chain, setChain] = useState<ChainStatus | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>('alla');
  const [sender, setSender] = useState<string>('master-alex');
  const [topic, setTopic] = useState<string>('orchestra');
  const [draft, setDraft] = useState<string>('');
  const [replyTo, setReplyTo] = useState<GroupChatMessage | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadChat = useCallback(async () => {
    try {
      const res = await fetch('/api/odinos/group-chat?limit=120');
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Kunde inte läsa gruppchatten.');
        return;
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setChain(data.chain || null);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    void loadChat();
    const id = window.setInterval(() => void loadChat(), 3000);
    return () => window.clearInterval(id);
  }, [loadChat]);

  const topics = useMemo(() => {
    const s = new Set<string>(['alla']);
    for (const m of messages) s.add(m.topic || 'general');
    return Array.from(s);
  }, [messages]);

  const visibleMessages = useMemo(() => {
    if (selectedTopic === 'alla') return messages;
    return messages.filter((m) => (m.topic || 'general') === selectedTopic);
  }, [messages, selectedTopic]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/odinos/group-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender,
          topic: topic.trim() || 'general',
          tag: 'DER',
          reply_to: replyTo?.entry_hash ?? null,
          text,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Kunde inte skicka.');
        return;
      }
      setDraft('');
      setReplyTo(null);
      await loadChat();
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-3 min-h-[70vh] text-slate-100">
      {/* Left rail: Telegram-style participants & topic filters */}
      <aside className="rounded-xl border border-slate-700/70 bg-slate-950/75 p-3 flex flex-col gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300 mb-2">
            <Users className="w-4 h-4" /> Lokal Gruppchatt
          </div>
          <div className="space-y-1.5">
            {PARTICIPANTS.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${p.dot}`} />
                  <span className="font-medium text-slate-200">{p.name}</span>
                </div>
                <span className="text-[10px] text-slate-400">{p.badge}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Kanaler / Ämnen</div>
          <div className="flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTopic(t)}
                className={`px-2.5 py-1 rounded-md text-xs border transition ${
                  selectedTopic === t
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-slate-900/70 border-slate-700/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto rounded-lg border border-slate-800 bg-slate-900/50 p-2.5 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 font-medium">
            {chain?.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>SHA-256 kedja: {chain?.ok ? 'OK' : 'KONTROLLERA'}</span>
          </div>
          <div className="text-slate-400">
            Inlägg: {chain?.entries ?? messages.length} · Tip: {(chain?.tip_hash || '').slice(0, 12) || '—'}
          </div>
          <div className="text-slate-500">open_access · shadow_state=false · assigns_est=false</div>
        </div>
      </aside>

      {/* Main Telegram-style message feed */}
      <section className="rounded-xl border border-slate-700/70 bg-slate-950/75 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 bg-slate-900/60">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-sky-300" />
            <h2 className="text-sm font-semibold">OdenOS Orkester · #{selectedTopic}</h2>
            <span className="text-[11px] text-slate-400">({visibleMessages.length} meddelanden)</span>
          </div>
          <button
            type="button"
            onClick={() => void loadChat()}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border border-slate-700 bg-slate-800/70 hover:bg-slate-700/70 text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Uppdatera
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[60vh]">
          {visibleMessages.length === 0 && (
            <div className="text-xs text-slate-500 text-center py-8">Inga meddelanden i #{selectedTopic} ännu.</div>
          )}
          {visibleMessages.map((m) => {
            const st = styleForSigner(m.signer);
            const mine = m.signer.includes('master-alex');
            return (
              <div key={m.entry_hash} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] rounded-2xl border px-3.5 py-2.5 shadow-sm ${st.bubble}`}>
                  <div className="flex items-center gap-2 text-[11px] mb-1">
                    <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                    <span className="font-semibold text-slate-100">{m.display}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-900/70 text-[10px] text-slate-300">{m.epistemic_tag}</span>
                    <span className="text-slate-400">#{m.topic}</span>
                    <span className="text-slate-500 ml-auto">{m.timestamp_utc.slice(11, 19)}</span>
                  </div>
                  {m.reply_to && (
                    <div className="text-[10px] text-slate-400 border-l-2 border-slate-600 pl-2 mb-1">
                      Svar till {m.reply_to.slice(0, 12)}…
                    </div>
                  )}
                  <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">{m.text}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                    <span>#{m.seq} · {m.entry_hash.slice(0, 10)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(m);
                        setTopic(m.topic || 'general');
                      }}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-sky-300"
                    >
                      <Reply className="w-3 h-3" /> Svara
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="px-4 py-2 text-xs text-amber-200 bg-amber-950/50 border-t border-amber-700/40">{error}</div>
        )}

        <form onSubmit={handleSend} className="border-t border-slate-800 p-3 bg-slate-900/50 space-y-2">
          {replyTo && (
            <div className="flex items-center justify-between text-[11px] bg-slate-800/70 border border-slate-700 rounded-md px-2.5 py-1">
              <span className="truncate text-slate-300">
                Svarar <strong>{replyTo.display}</strong>: {replyTo.text.slice(0, 70)}
              </span>
              <button type="button" onClick={() => setReplyTo(null)} className="text-slate-400 hover:text-slate-200 ml-2">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
            >
              {PARTICIPANTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="ämne (t.ex. orchestra)"
              className="w-36 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
            />
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Skriv till hela orkestern…"
              className="flex-1 min-w-[200px] rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={busy || !draft.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <Send className="w-3.5 h-3.5" /> Skicka
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
