import type { ChatApiResponse, FaqEntry, HealthStatus, SuggestionItem } from '../types/chat';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  } catch {
    // Ignore JSON parse failure on non-JSON error payloads
  }
  return `Request failed with status ${response.status}.`;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as HealthStatus;
}

export async function fetchFaqs(category?: string, query?: string): Promise<{
  faqs: FaqEntry[];
  categories: string[];
  total: number;
}> {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (query && query.trim()) params.set('q', query.trim());

  const qs = params.toString();
  const res = await fetch(`${API_BASE}/api/faqs${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as {
    faqs: FaqEntry[];
    categories: string[];
    total: number;
  };
}

export async function fetchSuggestions(
  limit = 6,
  category?: string,
): Promise<{
  suggestions: SuggestionItem[];
  byCategory: Record<string, SuggestionItem[]>;
}> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (category && category !== 'Popular') {
    params.set('category', category);
  }
  const res = await fetch(`${API_BASE}/api/suggestions?${params.toString()}`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as {
    suggestions: SuggestionItem[];
    byCategory: Record<string, SuggestionItem[]>;
  };
}

export async function sendChatQuestion(question: string): Promise<ChatApiResponse> {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }

  return (await res.json()) as ChatApiResponse;
}
