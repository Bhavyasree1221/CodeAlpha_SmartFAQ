export interface FaqEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface SuggestionItem {
  id: string;
  category: string;
  question: string;
}

export interface ChatApiResponse {
  matched: boolean;
  answer: string;
  matchedQuestion: string | null;
  category: string | null;
  faqId: string | null;
  similarityScore: number;
  threshold: number;
  suggestions: SuggestionItem[];
  timestamp: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  faqCount: number;
  categoriesCount: number;
  similarityThreshold: number;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  matched?: boolean;
  matchedQuestion?: string | null;
  category?: string | null;
  similarityScore?: number;
  suggestions?: SuggestionItem[];
  isError?: boolean;
  retryQuestion?: string;
}

export interface ConversationSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ActiveView = 'chat' | 'faqs' | 'about';
