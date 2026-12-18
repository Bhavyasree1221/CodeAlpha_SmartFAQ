import { MessageSquarePlus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FaqEntry } from '../types/chat';

interface FaqBrowserProps {
  faqs: FaqEntry[];
  categories: string[];
  selectedCategory: string;
  isLoading: boolean;
  error: string | null;
  onSelectCategory: (category: string) => void;
  onAskInChat: (question: string) => void;
  onRetryLoad: () => void;
}

export function FaqBrowser({
  faqs,
  categories,
  selectedCategory,
  isLoading,
  error,
  onSelectCategory,
  onAskInChat,
  onRetryLoad,
}: FaqBrowserProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return faqs.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [faqs, selectedCategory, searchTerm]);

  const allTabs = ['All', ...categories];

  return (
    <div className="flex-1 overflow-y-auto smartfaq-scroll px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              College FAQ Directory
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Browse sample college policies by category or click any question to test live NLP matching.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="faq-directory-search" className="sr-only">
              Search FAQs
            </label>
            <input
              id="faq-directory-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter questions or keywords..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-slate-900/75 border border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        {/* Interactive category filter tabs */}
        <div
          role="tablist"
          aria-label="Filter FAQs by category"
          className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-900/70 border border-slate-800/80"
        >
          {allTabs.map((tab) => {
            const active = selectedCategory === tab;
            return (
              <button
                key={tab}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onSelectCategory(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="glass-card rounded-xl p-5 border-rose-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-rose-200">{error}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 border border-rose-400/40 transition-colors cursor-pointer whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="glass-card rounded-2xl p-5 h-36 animate-pulse bg-slate-800/40"
              />
            ))}
          </div>
        ) : filteredFaqs.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center space-y-2">
            <p className="text-base font-medium text-slate-200">No matching FAQs found</p>
            <p className="text-sm text-slate-400">
              Try clearing your search filter or switching to the All category tab.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFaqs.map((faq) => (
              <article
                key={faq.id}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-medium text-cyan-300">{faq.category}</span>
                    <span className="font-mono-tabular text-slate-500">{faq.id}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-white leading-snug">
                    {faq.question}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">{faq.answer}</p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 truncate">
                    {faq.keywords.slice(0, 3).join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAskInChat(faq.question)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-200 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/25 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Ask in Chat</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
