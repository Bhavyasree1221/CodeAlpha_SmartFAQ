import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  CalendarCheck,
  Clock,
  CreditCard,
  Eraser,
  FileText,
  FlaskConical,
  GraduationCap,
  Info,
  Library,
  LifeBuoy,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { SmartFaqLogo } from '../assets/SmartFaqLogo';
import type { ActiveView, ConversationSession } from '../types/chat';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: ActiveView;
  selectedCategory: string;
  categories: string[];
  categoryCounts: Record<string, number>;
  conversations: ConversationSession[];
  activeConversationId: string;
  hasActiveMessages: boolean;
  onNewChat: () => void;
  onClearChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onSelectCategory: (category: string) => void;
  onOpenAbout: () => void;
  onOpenChat: () => void;
}

const CATEGORY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Admissions: GraduationCap,
  'Courses and Departments': BookOpen,
  Eligibility: FileText,
  'Fee Structure': CreditCard,
  Examinations: CalendarCheck,
  Attendance: CalendarCheck,
  Scholarships: Award,
  'Placements and Internships': Briefcase,
  'Hostel Facilities': Building2,
  Library: Library,
  'College Timings': Clock,
  'Faculty and Staff': Users,
  Transportation: Bus,
  Laboratories: FlaskConical,
  'Events and Activities': Sparkles,
  'Student Support': LifeBuoy,
};

export function Sidebar({
  isOpen,
  onClose,
  activeView,
  selectedCategory,
  categories,
  categoryCounts,
  conversations,
  activeConversationId,
  hasActiveMessages,
  onNewChat,
  onClearChat,
  onSelectConversation,
  onDeleteConversation,
  onSelectCategory,
  onOpenAbout,
  onOpenChat,
}: SidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col glass-surface border-r border-slate-800/70 w-[280px]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/70">
        <button
          type="button"
          onClick={() => {
            onOpenChat();
            onClose();
          }}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg p-1 -ml-1"
        >
          <SmartFaqLogo className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <span className="block font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              SmartFAQ
            </span>
            <span className="block text-xs text-slate-400 whitespace-nowrap">
              College AI Assistant
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation sidebar"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary chat actions */}
      <div className="p-4 space-y-2 border-b border-slate-800/70">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white gradient-action shadow-lg shadow-blue-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Chat</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClearChat();
            onClose();
          }}
          disabled={!hasActiveMessages}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-900/60 border border-slate-800 hover:border-slate-700 hover:text-white hover:bg-slate-800/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer whitespace-nowrap"
        >
          <Eraser className="w-3.5 h-3.5 shrink-0" />
          <span>Clear Conversation</span>
        </button>
      </div>

      {/* Scrollable middle sections: Chat History & FAQ Categories */}
      <div className="flex-1 overflow-y-auto smartfaq-scroll px-3 py-4 space-y-6">
        {/* Session Chat History */}
        <section aria-label="Chat history">
          <div className="flex items-center justify-between px-2 mb-2">
            <h2 className="text-xs font-semibold text-slate-400 tracking-wide">
              Chat History
            </h2>
            <span className="font-mono-tabular text-xs text-slate-500">
              {conversations.length}
            </span>
          </div>

          {conversations.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-500 leading-relaxed">
              Your session conversations will appear here as you ask questions.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => {
                const isActive = activeView === 'chat' && conv.id === activeConversationId;
                return (
                  <li key={conv.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onClose();
                      }}
                      className={`flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer ${
                        isActive
                          ? 'bg-blue-600/20 text-blue-100 border border-blue-500/30'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 text-blue-400/80" />
                      <span className="truncate flex-1">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(conv.id)}
                      aria-label={`Delete conversation ${conv.title}`}
                      className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* FAQ Categories */}
        <section aria-label="FAQ categories">
          <div className="flex items-center justify-between px-2 mb-2">
            <h2 className="text-xs font-semibold text-slate-400 tracking-wide">
              FAQ Categories
            </h2>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                onClose();
              }}
              className="text-xs text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
            >
              View All
            </button>
          </div>

          <ul className="space-y-0.5">
            {categories.map((category) => {
              const Icon = CATEGORY_ICONS[category] ?? BookOpen;
              const isSelected = activeView === 'faqs' && selectedCategory === category;
              const count = categoryCounts[category] ?? 0;

              return (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(category);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer ${
                      isSelected
                        ? 'bg-violet-600/25 text-white border border-violet-400/35'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0 text-cyan-300/80" />
                      <span className="truncate">{category}</span>
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-500 shrink-0 ml-2">
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Bottom About section link */}
      <div className="p-3 border-t border-slate-800/70">
        <button
          type="button"
          onClick={() => {
            onOpenAbout();
            onClose();
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer ${
            activeView === 'about'
              ? 'bg-blue-600/20 text-white border border-blue-500/35'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
          }`}
        >
          <Info className="w-4 h-4 shrink-0 text-violet-300" />
          <span>About SmartFAQ</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block h-full shrink-0">{sidebarContent}</aside>

      {/* Mobile & Tablet drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
