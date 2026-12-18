import { Check, Copy, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../types/chat';

interface ChatThreadProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSelectSuggestion: (question: string) => void;
  onRetryQuestion: (question: string) => void;
}

const AI_AVATAR_PATH = '/src/assets/images/smartfaq_ai_avatar_1797483884020.jpg';
const USER_AVATAR_PATH = '/src/assets/images/smartfaq_student_avatar_1797483884257.jpg';

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function Avatar({ role }: { role: 'user' | 'assistant' }) {
  const [failed, setFailed] = useState(false);
  const src = role === 'assistant' ? AI_AVATAR_PATH : USER_AVATAR_PATH;

  if (failed) {
    return (
      <div
        className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold border ${
          role === 'assistant'
            ? 'bg-gradient-to-br from-blue-600 to-violet-600 border-cyan-400/40 text-white'
            : 'bg-slate-800 border-slate-600 text-slate-200'
        }`}
        aria-hidden="true"
      >
        {role === 'assistant' ? 'AI' : 'ST'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={role === 'assistant' ? 'SmartFAQ Assistant avatar' : 'Student user avatar'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-9 h-9 rounded-full shrink-0 object-cover border border-slate-700/80 shadow-sm"
    />
  );
}

export function ChatThread({
  messages,
  isLoading,
  onSelectSuggestion,
  onRetryQuestion,
}: ChatThreadProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  async function handleCopy(messageId: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === messageId ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts; ignore silently
    }
  }

  return (
    <div className="flex-1 overflow-y-auto smartfaq-scroll px-4 sm:px-8 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const scorePercent =
            typeof msg.similarityScore === 'number'
              ? Math.round(msg.similarityScore * 100)
              : null;

          return (
            <div
              key={msg.id}
              className={`message-enter flex items-start gap-3 ${
                isUser ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <Avatar role={msg.role} />

              <div
                className={`flex flex-col max-w-[85%] sm:max-w-[78%] ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                {/* Unboxed metadata row */}
                <div className="flex flex-wrap items-center gap-2 mb-1.5 text-xs text-slate-400">
                  <span className="font-medium text-slate-200">
                    {isUser ? 'You' : 'SmartFAQ'}
                  </span>
                  {!isUser && msg.category && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-300 font-medium">{msg.category}</span>
                    </>
                  )}
                  {!isUser && !msg.isError && scorePercent !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-slate-400">
                        {msg.matched ? `${scorePercent}% match` : `${scorePercent}% confidence`}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <time
                    dateTime={msg.timestamp}
                    className="font-mono-tabular text-slate-500"
                  >
                    {formatTimestamp(msg.timestamp)}
                  </time>
                </div>

                {/* Message bubble */}
                <div
                  className={`rounded-2xl px-4 py-3.5 text-sm sm:text-[15px] leading-relaxed ${
                    isUser
                      ? 'bg-gradient-to-br from-blue-600/90 via-indigo-600/90 to-violet-600/90 text-white shadow-lg shadow-blue-950/40 rounded-tr-sm'
                      : msg.isError
                        ? 'bg-rose-950/50 border border-rose-500/35 text-rose-100 rounded-tl-sm'
                        : 'glass-card text-slate-100 rounded-tl-sm'
                  }`}
                >
                  {!isUser && msg.matched && msg.matchedQuestion && (
                    <p className="text-xs text-blue-200/80 mb-2 pb-2 border-b border-slate-700/50">
                      Matched FAQ: <span className="text-slate-100 font-medium">{msg.matchedQuestion}</span>
                    </p>
                  )}

                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                  {/* Copy answer / Retry controls */}
                  {!isUser && (
                    <div className="mt-3 pt-2.5 border-t border-slate-700/45 flex items-center justify-between gap-3">
                      {msg.isError && msg.retryQuestion ? (
                        <button
                          type="button"
                          onClick={() => onRetryQuestion(msg.retryQuestion!)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Retry Question</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded px-1 py-0.5 cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-300">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy answer</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Clickable follow-up / related suggestions */}
                {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {msg.suggestions.map((sug) => (
                      <button
                        key={sug.id}
                        type="button"
                        onClick={() => onSelectSuggestion(sug.question)}
                        className="text-left text-xs text-slate-300 hover:text-white bg-slate-900/70 hover:bg-slate-800/90 border border-slate-700/70 hover:border-cyan-400/45 rounded-xl px-3 py-1.5 transition-colors cursor-pointer"
                      >
                        {sug.question}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing indicator while processing */}
        {isLoading && (
          <div className="message-enter flex items-start gap-3">
            <Avatar role="assistant" />
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2 mb-1.5 text-xs text-slate-400">
                <span className="font-medium text-slate-200">SmartFAQ</span>
                <span aria-hidden="true">·</span>
                <span>Analyzing query</span>
              </div>
              <div className="glass-card rounded-2xl rounded-tl-sm px-4 py-3.5 flex items-center gap-1.5">
                <span className="typing-dot w-2 h-2 rounded-full bg-cyan-300" />
                <span className="typing-dot w-2 h-2 rounded-full bg-blue-400" />
                <span className="typing-dot w-2 h-2 rounded-full bg-violet-400" />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
