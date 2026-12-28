import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import {
  Bot,
  Bug,
  Gauge,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  api,
  canSyncWithServer,
  type TutorConversationSummary,
  type TutorMessage,
  type TutorMode,
} from '@/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { PROBLEMS, PROBLEM_MAP } from '@/data/problems';
import { PATTERN_MAP } from '@/data/patterns';
import { useProgressStore } from '@/store/useProgressStore';
import { cn } from '@/lib/utils';

const MODES: { id: TutorMode; label: string; icon: React.ElementType; desc: string }[] = [
  { id: 'chat', label: 'Chat', icon: Bot, desc: 'Ask any DSA question' },
  { id: 'hint', label: 'Hint', icon: Lightbulb, desc: 'Socratic nudge without spoilers' },
  { id: 'debug', label: 'Debug', icon: Bug, desc: 'Spot root causes & bugs' },
  { id: 'complexity', label: 'Complexity', icon: Gauge, desc: 'Time & space analysis' },
  { id: 'explain', label: 'Explain', icon: HelpCircle, desc: 'Step-by-step walkthrough' },
  { id: 'edge_cases', label: 'Edge Cases', icon: ShieldAlert, desc: 'Find tricky inputs' },
];

const STARTER_PROMPTS = [
  'When should I use Sliding Window instead of Two Pointers?',
  'Explain how Kahn’s algorithm detects cycles in a graph.',
  'How do I recognize a Dynamic Programming problem quickly?',
  'Walk me through Binary Search off-by-one rules.',
];

function demoReply(mode: TutorMode, message: string, problemTitle?: string, problemPattern?: string): string {
  const title = problemTitle || 'this topic';
  if (mode === 'hint') {
    return `### Socratic Hint — ${title}\n\n- Look at what you recompute repeatedly in the brute-force approach.\n- Ask whether **${problemPattern || 'a hash map or two pointers'}** can remember that state in **O(1)**.\n- Trace a tiny 4-element example by hand before writing code.`;
  }
  if (mode === 'complexity') {
    return `### Complexity Guide\n\n- Count nested loops vs single passes.\n- Watch out for hidden **O(n log n)** (`.concat('`.sort()`') + `) or **O(n)** inside loops (`.concat('`.includes()`') + `).`;
  }
  if (mode === 'edge_cases') {
    return `### Edge Cases for ${title}\n\n1. Empty or 1-element input\n2. All duplicate values\n3. Negative numbers / zero\n4. Answer at index ` + '`0` or `n - 1`' + `\n5. No valid answer exists`;
  }
  return `### Code Space AI Tutor (Demo Mode)\n\nGreat question on **${title}**: *"${message.slice(0, 120)}"*\n\n1. Start with the simplest working approach.\n2. Identify the repeated work.\n3. Apply **${problemPattern || 'the matching pattern from /patterns'}** to optimize.\n\n*Sign in with OAuth to persist conversations to MongoDB and use the live backend LLM provider.*`;
}

export default function AiTutorPage() {
  const [searchParams] = useSearchParams();
  const initialProblemId = searchParams.get('problem') || '';
  const initialMode = (searchParams.get('mode') as TutorMode) || 'chat';

  const token = useAuthStore((s) => s.token);
  const drafts = useProgressStore((s) => s.drafts);

  const [conversations, setConversations] = useState<TutorConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [selectedProblemId, setSelectedProblemId] = useState<string>(initialProblemId);
  const [mode, setMode] = useState<TutorMode>(initialMode);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeProblem = selectedProblemId ? PROBLEM_MAP[selectedProblemId] : undefined;

  useEffect(() => {
    if (!canSyncWithServer(token)) return;
    api
      .listConversations(token)
      .then((rows) => setConversations(rows))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const loadConversation = async (id: string) => {
    if (!canSyncWithServer(token)) return;
    try {
      const conv = await api.getConversation(token, id);
      setActiveConvId(conv.id);
      setMessages(conv.messages);
      if (conv.problemId) setSelectedProblemId(conv.problemId);
    } catch {
      toast.error('Failed to load conversation');
    }
  };

  const handleDelete = async (id: string) => {
    if (!canSyncWithServer(token)) return;
    try {
      await api.deleteConversation(token, id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      toast.success('Conversation deleted');
    } catch {
      toast.error('Failed to delete conversation');
    }
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    setInput('');
  };

  const sendMessage = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || sending) return;

    const userMsg: TutorMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      mode,
      provider: 'user',
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    const problemPattern = activeProblem ? PATTERN_MAP[activeProblem.pattern].name : '';
    const code = activeProblem ? drafts[activeProblem.id] || activeProblem.starterCode : '';

    try {
      if (canSyncWithServer(token)) {
        const res = await api.askTutor(token, {
          conversationId: activeConvId,
          message: text,
          mode,
          problemId: activeProblem?.id || null,
          problemTitle: activeProblem?.title || '',
          problemPattern,
          code,
        });
        setActiveConvId(res.conversation.id);
        setMessages(res.conversation.messages);
        const list = await api.listConversations(token);
        setConversations(list);
      } else {
        await new Promise((r) => window.setTimeout(r, 450));
        const reply = demoReply(mode, text, activeProblem?.title, problemPattern);
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: reply,
            mode,
            provider: 'demo-tutor',
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI Tutor failed to respond');
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex h-full min-h-[calc(100vh-3.5rem)] max-w-6xl gap-4 p-4 md:p-6">
      {/* Left History Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border border-border bg-card lg:flex">
        <div className="border-b border-border p-3">
          <Button className="w-full gap-2 text-xs" size="sm" onClick={startNewChat}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Tutor Session
          </Button>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {conversations.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs text-muted-foreground">
              {canSyncWithServer(token)
                ? 'No saved sessions yet.'
                : 'Demo mode uses local session only.'}
            </p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                className={cn(
                  'group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors',
                  activeConvId === c.id ? 'bg-primary/15 text-foreground font-medium' : 'text-muted-foreground hover:bg-muted'
                )}
              >
                <button
                  onClick={() => loadConversation(c.id)}
                  className="flex-1 truncate text-left"
                >
                  {c.title}
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="ml-1 opacity-0 transition-opacity hover:text-rose-500 group-hover:opacity-100"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-none">AI DSA Tutor</h1>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Socratic hints, debugging, complexity review &amp; edge cases
              </p>
            </div>
          </div>

          <select
            value={selectedProblemId}
            onChange={(e) => setSelectedProblemId(e.target.value)}
            className="h-8 max-w-[220px] rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">General DSA Topic</option>
            {PROBLEMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.number}. {p.title}
              </option>
            ))}
          </select>
        </div>

        {/* Mode Pills */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-muted/20 px-4 py-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                mode === m.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
              title={m.desc}
            >
              <m.icon className="h-3.5 w-3.5" />
              {m.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-lg flex-col items-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold">Ask anything about DSA</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Pick a problem above to automatically include your current code draft for hints, debugging, or Big-O analysis.
              </p>
              <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-border bg-muted/30 p-3 text-left text-xs text-foreground/85 transition-colors hover:border-primary/40 hover:bg-muted/60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={cn('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={cn(
                    'max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed',
                    msg.role === 'user'
                      ? 'rounded-tr-sm bg-primary text-primary-foreground'
                      : 'rounded-tl-sm border border-border bg-muted/40 text-foreground'
                  )}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="prose prose-xs max-w-none dark:prose-invert">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  )}
                  {msg.role === 'assistant' && (
                    <p className="mt-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                      {msg.mode} · {msg.provider}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Thinking...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-border bg-muted/20 p-3">
          <div className="flex items-end gap-2 rounded-xl border border-input bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-ring">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={
                activeProblem
                  ? `Ask AI Tutor about ${activeProblem.title} (${mode})...`
                  : `Ask a DSA question (${mode})...`
              }
              rows={1}
              className="max-h-32 flex-1 resize-none bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
            <Button
              size="icon-sm"
              disabled={!input.trim() || sending}
              onClick={() => void sendMessage()}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
