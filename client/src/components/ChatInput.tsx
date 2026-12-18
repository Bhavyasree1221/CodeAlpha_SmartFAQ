import { Loader2, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

interface ChatInputProps {
  isLoading: boolean;
  onSend: (question: string) => void;
}

const MAX_LENGTH = 500;

export function ChatInput({ isLoading, onSend }: ChatInputProps) {
  const [value, setValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const wasLoadingRef = useRef(false);

  const trimmed = value.trim();
  const canSend = trimmed.length > 0 && !isLoading && value.length <= MAX_LENGTH;

  // Keep the input ready for consecutive typed questions after each response finishes
  useEffect(() => {
    if (wasLoadingRef.current && !isLoading) {
      textareaRef.current?.focus();
    }
    wasLoadingRef.current = isLoading;
  }, [isLoading]);

  function resetTextareaHeight() {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }

  function submitQuestion() {
    if (isLoading) return;
    if (!trimmed) {
      setValidationError('Please type a college question before sending.');
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setValidationError(`Please keep your question under ${MAX_LENGTH} characters.`);
      return;
    }

    setValidationError(null);
    onSend(trimmed);
    setValue('');
    resetTextareaHeight();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitQuestion();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submitQuestion();
    }
  }

  function handleChange(next: string) {
    setValue(next);
    if (validationError && next.trim().length > 0) {
      setValidationError(null);
    }
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 132)}px`;
    }
  }

  return (
    <div className="px-4 sm:px-8 pb-4 pt-2">
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
        <div className="glass-surface rounded-2xl p-2 sm:p-2.5 flex items-end gap-2 shadow-xl shadow-blue-950/30 focus-within:border-blue-400/50 transition-colors">
          <label htmlFor="smartfaq-chat-input" className="sr-only">
            Ask a college question
          </label>
          <textarea
            id="smartfaq-chat-input"
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            readOnly={isLoading}
            maxLength={MAX_LENGTH + 50}
            placeholder="Ask about admissions, fees, scholarships, attendance, placements, hostel..."
            className="flex-1 bg-transparent resize-none px-3 py-2 text-sm sm:text-[15px] text-slate-100 placeholder:text-slate-400 focus:outline-none read-only:opacity-60 max-h-32 leading-relaxed"
          />

          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send question"
            className="h-10 px-4 rounded-xl text-sm font-semibold text-white gradient-action disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        <div className="mt-1.5 px-2 flex items-center justify-between text-xs text-slate-500">
          <span>
            {validationError ? (
              <span className="text-rose-300">{validationError}</span>
            ) : (
              'Press Enter to send · Shift + Enter for new line'
            )}
          </span>
          {value.length > 350 && (
            <span
              className={`font-mono-tabular ${
                value.length > MAX_LENGTH ? 'text-rose-300' : 'text-slate-400'
              }`}
            >
              {value.length}/{MAX_LENGTH}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
