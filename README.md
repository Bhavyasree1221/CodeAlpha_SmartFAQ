# SmartFAQ – AI-Powered College FAQ Chatbot

SmartFAQ is a full-stack, NLP-powered college inquiry chatbot built for the **CodeAlpha Artificial Intelligence Internship**. It combines a responsive React + TypeScript dashboard with an Express.js backend and a genuine **TF-IDF + Cosine Similarity** matching engine powered by the `natural` NLP library—working completely offline without requiring any external LLM API key.

---

## Features

- **Genuine NLP Question Matching**: Uses tokenization, stopword removal, abbreviation normalization, typo tolerance (Levenshtein & Jaro-Winkler distance), Porter stemming, TF-IDF vectorization, and cosine similarity.
- **Confidence Threshold & Safe Fallback**: Returns a matched FAQ answer only when cosine similarity meets the configurable threshold (`0.33` default); unrelated queries receive a clear fallback prompt with related suggestions.
- **210-Question College Knowledge Base**: Covers 16 categories (`Admissions`, `Courses and Departments`, `Eligibility`, `Fee Structure`, `Examinations`, `Attendance`, `Scholarships`, `Placements and Internships`, `Hostel Facilities`, `Library`, `College Timings`, `Faculty and Staff`, `Transportation`, `Laboratories`, `Events and Activities`, `Student Support`) stored in `server/src/data/faqs.json`.
- **Interactive SaaS Dashboard**:
  - Welcome screen with hero illustration and clickable starter questions
  - Real-time chat thread with user/AI avatars, timestamps, similarity confidence, and copy-answer button
  - Typing indicator, auto-scroll, `Enter` to send, `Shift + Enter` for newline, and empty-input validation
  - Session-based chat history with New Chat, switch/delete conversation, and Clear Conversation controls
  - Searchable Category FAQ Browser with one-click `"Ask in Chat"`
  - About & NLP Engine Diagnostics panel connected to `/api/health`
  - Responsive sidebar drawer for desktop, tablet, and mobile viewports

---

## Technologies Used

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express.js
- **NLP Engine**: `natural` (`WordTokenizer`, `stopwords`, `PorterStemmer`, `TfIdf`, `LevenshteinDistance`, `JaroWinklerDistance`)
- **Testing**: Node.js built-in test runner (`tsx --test`)

---

## Project Architecture

```text
├── server.ts                       # Unified Express + Vite full-stack entry point (port 3000)
├── index.html                      # HTML entry & typography setup
├── package.json                    # Dependencies and scripts
├── server/
│   ├── src/
│   │   ├── app.ts                  # Express app & REST API routes
│   │   ├── index.ts                # Standalone Express backend entry (optional port 5000)
│   │   ├── data/
│   │   │   └── faqs.json           # 208 sample college FAQs across 16 categories
│   │   └── nlp/
│   │       ├── preprocessor.ts     # Normalization, tokenization, stopwords, spell correction, stemming
│   │       └── tfidfMatcher.ts     # TF-IDF vectorization & cosine similarity matcher
│   └── test/
│       └── nlp.test.ts             # Automated NLP, edge-case, and API endpoint tests
└── client/
    └── src/
        ├── App.tsx                 # Main application layout & session state
        ├── assets/                 # SVG logo emblem
        ├── components/             # Sidebar, WelcomeScreen, ChatThread, ChatInput, FaqBrowser, AboutPanel
        ├── services/api.ts         # Typed API client with error handling
        ├── styles/theme.css        # Deep navy, electric blue, violet & glassmorphism styles
        └── types/chat.ts           # TypeScript interfaces
```

---

## Installation Instructions (Local / VS Code)

1. **Open the project folder** in Visual Studio Code.
2. **Install dependencies** in the VS Code terminal:
   ```bash
   npm install
   ```
3. *(Optional)* Copy `.env.example` to `.env` if you want to customize `PORT` or `SIMILARITY_THRESHOLD`:
   ```bash
   cp .env.example .env
   ```

---

## How to Run Frontend and Backend

### Option 1: Single Command Full-Stack Development (Recommended)
Runs the Express API and Vite frontend together on `http://localhost:3000`:
```bash
npm run dev
```

### Option 2: Production Build & Start
```bash
npm run build
NODE_ENV=production npm start
```

### Option 3: Standalone Backend API Only
Runs only the Express REST API on `http://localhost:5000`:
```bash
npm run dev:api
```

---

## How NLP Matching Works

1. **Preprocessing (`server/src/nlp/preprocessor.ts`)**:
   - Lowercases input and strips punctuation while preserving academic abbreviations (`B.Tech`, `M.Tech`, `CGPA`, `UG`, `PG`).
   - Tokenizes text via `natural.WordTokenizer`.
   - Removes English stopwords and conversational filler terms.
   - Applies lightweight typo correction against the FAQ vocabulary using `natural.LevenshteinDistance` and `natural.JaroWinklerDistance`.
   - Stems remaining tokens with `natural.PorterStemmer`.
2. **Vectorization & Cosine Similarity (`server/src/nlp/tfidfMatcher.ts`)**:
   - Indexes each FAQ (weighted primary question + variations + keywords + category) in `natural.TfIdf`.
   - Computes L2-normalized TF-IDF document vectors and a matching query TF-IDF vector (including out-of-vocabulary IDF penalties so unrelated queries cannot score high on stray verbs).
   - Calculates exact cosine similarity in $[0, 1]$ across both combined FAQ vectors and individual question/alternative phrasings, using primary-question token overlap to break close ties.
   - Returns the answer only when similarity $\ge$ `SIMILARITY_THRESHOLD` (`0.28`), otherwise returning a helpful fallback message with related questions.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health check, FAQ count, category count, and threshold |
| `GET` | `/api/faqs` | Returns all FAQs (supports `?category=...` and `?q=...` filters) |
| `GET` | `/api/suggestions` | Returns representative starter questions across categories |
| `POST` | `/api/chat` | Accepts `{ "question": "..." }` and returns matched answer, category, matched question, and cosine similarity score |

---

## Testing Instructions

Run the automated NLP and Express API test suite:
```bash
npm test
```

The test suite verifies:
- Exact FAQ questions
- Paraphrased wording
- Uppercase / lowercase normalization
- Extra whitespace handling
- Minor spelling mistakes (`scholrship`, `attendence`, `libary`, `hostle`)
- Unrelated off-topic queries returning fallback responses
- Empty / whitespace input handling (`400 Bad Request` on API, safe fallback in matcher)
- Multi-turn consecutive queries across all 10 categories
- HTTP integration checks across `/api/health`, `/api/faqs`, `/api/suggestions`, and `/api/chat`

---

## Screenshots

- **Welcome Dashboard**: Deep navy glassmorphic workspace with the SmartFAQ hero illustration and clickable category suggestions.
- **Live Chat Thread**: Student and AI avatars, confidence score readout, matched FAQ reference, copy button, and typing indicator.
- **Category FAQ Directory**: Searchable 50-question directory across all 10 college categories.

---

## Future Improvements

- Admin dashboard to add, edit, or export FAQs directly from the UI
- Multi-language student query support with localized stemming
- Optional hybrid semantic embedding / LLM reranking fallback when confidence falls in a borderline range
