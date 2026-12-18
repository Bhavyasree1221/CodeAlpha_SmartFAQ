import { BookOpen, Menu, MessageSquare } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutPanel } from './components/AboutPanel';
import { ChatInput } from './components/ChatInput';
import { ChatThread } from './components/ChatThread';
import { FaqBrowser } from './components/FaqBrowser';
import { Sidebar } from './components/Sidebar';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  fetchFaqs,
  fetchHealth,
  fetchSuggestions,
  sendChatQuestion,
} from './services/api';
import type {
  ActiveView,
  ChatMessage,
  ConversationSession,
  FaqEntry,
  HealthStatus,
  SuggestionItem,
} from './types/chat';

const SESSION_STORAGE_KEY = 'smartfaq_session_conversations_v1';

function createEmptyConversation(): ConversationSession {
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Conversation',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

function loadSessionConversations(): ConversationSession[] {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ConversationSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Knowledge base state
  const [faqs, setFaqs] = useState<FaqEntry[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [faqsLoading, setFaqsLoading] = useState(true);
  const [faqsError, setFaqsError] = useState<string | null>(null);

  // Welcome suggestions state
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [categorySuggestions, setCategorySuggestions] = useState<Record<string, SuggestionItem[]>>(
    {},
  );
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);

  // Backend health state
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  // Session-based chat history state
  const [conversations, setConversations] = useState<ConversationSession[]>(() =>
    loadSessionConversations(),
  );
  const [activeConversation, setActiveConversation] = useState<ConversationSession>(() => {
    const existing = loadSessionConversations();
    return existing[0] ?? createEmptyConversation();
  });

  const [isSending, setIsSending] = useState(false);

  // Sync non-empty conversations to sessionStorage
  useEffect(() => {
    try {
      const nonEmpty = conversations.filter((c) => c.messages.length > 0);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nonEmpty));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  const loadInitialData = useCallback(async () => {
    setFaqsLoading(true);
    setSuggestionsLoading(true);
    setFaqsError(null);
    setHealthError(null);

    const [faqsRes, sugRes, healthRes] = await Promise.allSettled([
      fetchFaqs(),
      fetchSuggestions(6),
      fetchHealth(),
    ]);

    if (faqsRes.status === 'fulfilled') {
      setFaqs(faqsRes.value.faqs);
      setCategories(faqsRes.value.categories);
    } else {
      setFaqsError(
        faqsRes.reason instanceof Error
          ? faqsRes.reason.message
          : 'Unable to load FAQ data from the server.',
      );
    }
    setFaqsLoading(false);

    if (sugRes.status === 'fulfilled') {
      setSuggestions(sugRes.value.suggestions);
      setCategorySuggestions(sugRes.value.byCategory ?? {});
    }
    setSuggestionsLoading(false);

    if (healthRes.status === 'fulfilled') {
      setHealth(healthRes.value);
    } else {
      setHealthError(
        healthRes.reason instanceof Error
          ? healthRes.reason.message
          : 'Unable to reach SmartFAQ API.',
      );
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const refreshHealthOnly = useCallback(async () => {
    setHealthError(null);
    try {
      const res = await fetchHealth();
      setHealth(res);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : 'Unable to reach SmartFAQ API.');
    }
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of faqs) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [faqs]);

  function upsertConversation(updated: ConversationSession) {
    setActiveConversation(updated);
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== updated.id);
      if (updated.messages.length === 0) {
        return filtered;
      }
      return [updated, ...filtered];
    });
  }

  function handleNewChat() {
    const fresh = createEmptyConversation();
    setActiveConversation(fresh);
    setActiveView('chat');
  }

  function handleClearChat() {
    const cleared: ConversationSession = {
      ...activeConversation,
      title: 'New Conversation',
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    upsertConversation(cleared);
    setActiveView('chat');
  }

  function handleSelectConversation(id: string) {
    const found = conversations.find((c) => c.id === id);
    if (found) {
      setActiveConversation(found);
      setActiveView('chat');
    }
  }

  function handleDeleteConversation(id: string) {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversation.id === id) {
      setActiveConversation(createEmptyConversation());
    }
  }

  async function handleSendQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isSending) return;

    setActiveView('chat');

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextTitle =
      activeConversation.messages.length === 0
        ? trimmed.length > 42
          ? `${trimmed.slice(0, 42)}...`
          : trimmed
        : activeConversation.title;

    const withUser: ConversationSession = {
      ...activeConversation,
      title: nextTitle,
      updatedAt: new Date().toISOString(),
      messages: [...activeConversation.messages, userMessage],
    };

    upsertConversation(withUser);
    setIsSending(true);

    try {
      const response = await sendChatQuestion(trimmed);
      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: response.answer,
        timestamp: response.timestamp || new Date().toISOString(),
        matched: response.matched,
        matchedQuestion: response.matchedQuestion,
        category: response.category,
        similarityScore: response.similarityScore,
        suggestions: response.suggestions,
      };

      upsertConversation({
        ...withUser,
        updatedAt: new Date().toISOString(),
        messages: [...withUser.messages, aiMessage],
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Unable to reach the SmartFAQ backend server. Please verify the server is running and try again.';

      const errorReply: ChatMessage = {
        id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: `Connection issue: ${errorMessage}`,
        timestamp: new Date().toISOString(),
        isError: true,
        retryQuestion: trimmed,
      };

      upsertConversation({
        ...withUser,
        updatedAt: new Date().toISOString(),
        messages: [...withUser.messages, errorReply],
      });
    } finally {
      setIsSending(false);
    }
  }

  const headerTitle =
    activeView === 'chat'
      ? activeConversation.messages.length > 0
        ? activeConversation.title
        : 'AI College FAQ Assistant'
      : activeView === 'faqs'
        ? selectedCategory === 'All'
          ? 'College FAQ Directory'
          : `FAQ Directory · ${selectedCategory}`
        : 'About SmartFAQ';

  return (
    <div className="smartfaq-canvas h-screen w-screen overflow-hidden flex text-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeView={activeView}
        selectedCategory={selectedCategory}
        categories={categories}
        categoryCounts={categoryCounts}
        conversations={conversations}
        activeConversationId={activeConversation.id}
        hasActiveMessages={activeConversation.messages.length > 0}
        onNewChat={handleNewChat}
        onClearChat={handleClearChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onSelectCategory={(category) => {
          setSelectedCategory(category);
          setActiveView('faqs');
        }}
        onOpenAbout={() => setActiveView('about')}
        onOpenChat={() => setActiveView('chat')}
      />

      {/* Main workspace column */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Clean single-row top bar */}
        <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-slate-800/70 glass-surface flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-sm font-medium text-slate-200 truncate">
              {headerTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeView === 'chat' ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setActiveView('faqs');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-800/75 hover:bg-slate-800 border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                <span>Browse FAQs</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('chat')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white gradient-action cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Back to Chat</span>
              </button>
            )}
          </div>
        </header>

        {/* Active viewport */}
        <main className="flex-1 min-h-0 flex flex-col">
          {activeView === 'chat' && (
            <>
              {activeConversation.messages.length === 0 ? (
                <WelcomeScreen
                  suggestions={suggestions}
                  categorySuggestions={categorySuggestions}
                  categories={categories}
                  faqCount={faqs.length}
                  isLoadingSuggestions={suggestionsLoading}
                  onSelectQuestion={(q) => void handleSendQuestion(q)}
                  onBrowseFaqs={() => {
                    setSelectedCategory('All');
                    setActiveView('faqs');
                  }}
                />
              ) : (
                <ChatThread
                  messages={activeConversation.messages}
                  isLoading={isSending}
                  onSelectSuggestion={(q) => void handleSendQuestion(q)}
                  onRetryQuestion={(q) => void handleSendQuestion(q)}
                />
              )}

              <ChatInput
                isLoading={isSending}
                onSend={(q) => void handleSendQuestion(q)}
              />
            </>
          )}

          {activeView === 'faqs' && (
            <FaqBrowser
              faqs={faqs}
              categories={categories}
              selectedCategory={selectedCategory}
              isLoading={faqsLoading}
              error={faqsError}
              onSelectCategory={setSelectedCategory}
              onAskInChat={(q) => void handleSendQuestion(q)}
              onRetryLoad={() => void loadInitialData()}
            />
          )}

          {activeView === 'about' && (
            <AboutPanel
              health={health}
              healthError={healthError}
              onRefreshHealth={() => void refreshHealthOnly()}
              onBackToChat={() => setActiveView('chat')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
