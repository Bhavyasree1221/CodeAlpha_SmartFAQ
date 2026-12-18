import assert from 'node:assert/strict';
import http from 'node:http';
import test, { describe } from 'node:test';
import { createApiApp, loadFaqDataset } from '../src/app.ts';
import { preprocessText } from '../src/nlp/preprocessor.ts';
import { TfidfFaqMatcher } from '../src/nlp/tfidfMatcher.ts';

const faqs = loadFaqDataset();
const matcher = new TfidfFaqMatcher(faqs, { similarityThreshold: 0.33 });

describe('SmartFAQ Expanded Dataset & NLP Preprocessing', () => {
  test('FAQ dataset contains at least 200 entries across all 16 required categories', () => {
    assert.ok(faqs.length >= 200, `Expected >= 200 FAQs, got ${faqs.length}`);
    const requiredCategories = [
      'Admissions',
      'Courses and Departments',
      'Eligibility',
      'Fee Structure',
      'Examinations',
      'Attendance',
      'Scholarships',
      'Placements and Internships',
      'Hostel Facilities',
      'Library',
      'College Timings',
      'Faculty and Staff',
      'Transportation',
      'Laboratories',
      'Events and Activities',
      'Student Support',
    ];
    const present = new Set(faqs.map((f) => f.category));
    for (const cat of requiredCategories) {
      assert.ok(present.has(cat), `Missing required category: ${cat}`);
    }

    const ids = new Set(faqs.map((f) => f.id));
    assert.equal(ids.size, faqs.length, 'Every FAQ must have a unique ID');
    for (const faq of faqs) {
      assert.ok(faq.question.trim().length > 0);
      assert.ok(faq.answer.trim().length > 0);
      assert.ok(Array.isArray(faq.keywords) && faq.keywords.length > 0, `Missing keywords on ${faq.id}`);
      assert.ok(
        Array.isArray(faq.variations) && faq.variations.length > 0,
        `Missing alternative phrasings on ${faq.id}`,
      );
    }
  });

  test('Preprocessing lowercases, removes stopwords, and Porter-stems tokens', () => {
    const tokens = preprocessText('  How do I APPLY for College Admissions?!  ');
    assert.ok(tokens.includes('appli'));
    assert.ok(tokens.includes('admiss'));
    assert.ok(!tokens.includes('how'));
    assert.ok(!tokens.includes('for'));
  });
});

describe('SmartFAQ TF-IDF & Cosine Similarity Matching (208 FAQs)', () => {
  test('All required benchmark questions match their intended categories and FAQs', () => {
    const cases = [
      { q: 'What courses are available?', category: 'Courses and Departments', faqId: 'crs-01' },
      { q: 'Which branches are offered?', category: 'Courses and Departments', faqId: 'crs-01' },
      { q: 'How can I apply for admission?', category: 'Admissions', faqId: 'adm-01' },
      { q: 'What is the fee structure?', category: 'Fee Structure', faqId: 'fee-01' },
      { q: 'Is hostel available?', category: 'Hostel Facilities', faqId: 'hst-01' },
      { q: 'Does your college have a hostel?', category: 'Hostel Facilities', faqId: 'hst-01' },
      { q: 'Are hostel facilities provided?', category: 'Hostel Facilities', faqId: 'hst-01' },
      { q: 'Can students stay in the college hostel?', category: 'Hostel Facilities', faqId: 'hst-01' },
      { q: 'What are the hostel timings?', category: 'Hostel Facilities', faqId: 'hst-04' },
      { q: 'What is the attendance requirement?', category: 'Attendance', faqId: 'att-01' },
      { q: 'Are scholarships available?', category: 'Scholarships', faqId: 'sch-01' },
      { q: 'How are placements conducted?', category: 'Placements and Internships', faqId: 'plc-01' },
      { q: 'Does the college provide internships?', category: 'Placements and Internships', faqId: 'plc-04' },
      { q: 'What are the library timings?', category: 'Library', faqId: 'lib-01' },
      { q: 'Are transportation facilities available?', category: 'Transportation', faqId: 'trn-01' },
    ];

    for (const tc of cases) {
      const result = matcher.match(tc.q);
      assert.equal(
        result.matched,
        true,
        `Expected "${tc.q}" to match, got fallback (score=${result.similarityScore})`,
      );
      assert.equal(
        result.category,
        tc.category,
        `For "${tc.q}", expected category "${tc.category}", got "${result.category}" (matched: "${result.matchedQuestion}")`,
      );
      assert.equal(
        result.faqId,
        tc.faqId,
        `For "${tc.q}", expected faqId "${tc.faqId}", got "${result.faqId}" ("${result.matchedQuestion}")`,
      );
    }
  });

  test('New categories (Timings, Faculty, Labs, Events, Support) match accurately', () => {
    const newCategoryQueries = [
      { q: 'What time do regular college classes start and end?', category: 'College Timings' },
      { q: 'How can students meet professors outside class for doubts?', category: 'Faculty and Staff' },
      { q: 'Is there an IoT or 3D printing Maker Space lab?', category: 'Laboratories' },
      { q: 'What annual cultural and technical fests are organized?', category: 'Events and Activities' },
      { q: 'Does the college have a mental health counselor?', category: 'Student Support' },
    ];

    for (const tc of newCategoryQueries) {
      const res = matcher.match(tc.q);
      assert.equal(res.matched, true, `Failed to match "${tc.q}" (score=${res.similarityScore})`);
      assert.equal(res.category, tc.category);
    }
  });

  test('Uppercase and lowercase questions produce identical matches', () => {
    const upper = matcher.match('WHAT ARE THE HOSTEL FEES AND MESS CHARGES?');
    const lower = matcher.match('what are the hostel fees and mess charges?');
    assert.equal(upper.matched, true);
    assert.equal(lower.matched, true);
    assert.equal(upper.faqId, lower.faqId);
    assert.equal(upper.similarityScore, lower.similarityScore);
  });

  test('Questions containing extra spaces are normalized properly', () => {
    const result = matcher.match('   when    do    campus   placement   drives   begin   ?   ');
    assert.equal(result.matched, true);
    assert.equal(result.category, 'Placements and Internships');
    assert.equal(result.faqId, 'plc-02');
  });

  test('Questions with minor spelling mistakes still match accurately', () => {
    const typoCases = [
      { query: 'How do I aply for scholrship?', expectedCategory: 'Scholarships' },
      { query: 'What is the minimun attendence for exams?', expectedCategory: 'Attendance' },
      { query: 'What are the centrall libary timmings?', expectedCategory: 'Library' },
      { query: 'Is hostle accomodation availble?', expectedCategory: 'Hostel Facilities' },
      { query: 'Are transporation buses availble?', expectedCategory: 'Transportation' },
    ];

    for (const tc of typoCases) {
      const result = matcher.match(tc.query);
      assert.equal(
        result.matched,
        true,
        `Expected typo query "${tc.query}" to match, got score ${result.similarityScore}`,
      );
      assert.equal(
        result.category,
        tc.expectedCategory,
        `Expected category ${tc.expectedCategory} for "${tc.query}", got ${result.category}`,
      );
    }
  });

  test('Free-form user-typed questions outside suggested list match accurate FAQs', () => {
    const typedCases = [
      { q: 'How can I apply for admission?', faqId: 'adm-01' },
      { q: 'What courses does the college offer?', faqId: 'crs-01' },
      { q: 'Can I stay in the hostel?', faqId: 'hst-01' },
      { q: 'How do I prepare for placements?', faqId: 'plc-01' },
      { q: 'What scholarships can students get?', faqId: 'sch-01' },
      { q: 'Where do I park my bike?', faqId: 'trn-07' },
      { q: 'Is wifi free in hostel?', faqId: 'hst-09' },
      { q: 'Is WiFi available on campus?', faqId: 'sup-10' },
      { q: 'What is the eligibility for BTech CSE?', faqId: 'elg-05' },
      { q: 'Do you offer MCA or MBA?', faqId: 'crs-01' },
      { q: 'Are there any sports facilities?', faqId: 'evt-04' },
    ];

    for (const tc of typedCases) {
      const res = matcher.match(tc.q);
      assert.equal(res.matched, true, `Expected "${tc.q}" to match, got fallback (${res.similarityScore})`);
      assert.equal(
        res.faqId,
        tc.faqId,
        `For "${tc.q}", expected ${tc.faqId}, got ${res.faqId} ("${res.matchedQuestion}")`,
      );
    }
  });

  test('Unrelated questions fall below threshold and return exact fallback response', () => {
    const unrelated = [
      'What is the best recipe for chocolate fudge cake?',
      'Who won the football world cup in 2022?',
      'How far is Mars from Jupiter in kilometers?',
      'Can you write a poem about purple dragons?',
      'How to change a car tire in the rain?',
      'who is the president of usa',
    ];

    const expectedFallback =
      "Sorry, I couldn't find an accurate answer to your question. Please try asking about admissions, courses, fees, examinations, hostel, placements, or other college facilities.";

    for (const query of unrelated) {
      const result = matcher.match(query);
      assert.equal(
        result.matched,
        false,
        `Unrelated query "${query}" unexpectedly matched "${result.matchedQuestion}" (${result.similarityScore})`,
      );
      assert.equal(result.answer, expectedFallback);
      assert.equal(result.matchedQuestion, null);
      assert.ok(result.similarityScore < result.threshold);
    }
  });

  test('Empty or stopword-only input returns fallback without crashing', () => {
    for (const empty of ['', '   ', 'the and is of']) {
      const result = matcher.match(empty);
      assert.equal(result.matched, false);
      assert.equal(result.similarityScore, 0);
      assert.ok(result.suggestions.length > 0);
    }
  });
});

describe('SmartFAQ Express API Endpoints', () => {
  test('Health, FAQs, Suggestions (including byCategory), and Chat endpoints work end-to-end', async () => {
    const { app } = createApiApp();
    const server = http.createServer(app);

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthBody = (await healthRes.json()) as {
        status: string;
        faqCount: number;
        categoriesCount: number;
      };
      assert.equal(healthBody.status, 'ok');
      assert.ok(healthBody.faqCount >= 200);
      assert.equal(healthBody.categoriesCount, 16);

      const faqsRes = await fetch(`${baseUrl}/api/faqs?category=Transportation`);
      assert.equal(faqsRes.status, 200);
      const faqsBody = (await faqsRes.json()) as { faqs: Array<{ category: string }> };
      assert.ok(faqsBody.faqs.length >= 10);
      assert.ok(faqsBody.faqs.every((f) => f.category === 'Transportation'));

      const sugRes = await fetch(`${baseUrl}/api/suggestions`);
      assert.equal(sugRes.status, 200);
      const sugBody = (await sugRes.json()) as {
        suggestions: unknown[];
        byCategory: Record<string, unknown[]>;
      };
      assert.equal(sugBody.suggestions.length, 6);
      assert.equal(Object.keys(sugBody.byCategory).length, 16);

      const chatRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Is hostel available?' }),
      });
      assert.equal(chatRes.status, 200);
      const chatBody = (await chatRes.json()) as {
        matched: boolean;
        category: string;
        similarityScore: number;
        suggestions: unknown[];
      };
      assert.equal(chatBody.matched, true);
      assert.equal(chatBody.category, 'Hostel Facilities');
      assert.ok(chatBody.similarityScore >= 0.33);
      assert.equal(chatBody.suggestions.length, 3);

      const emptyRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: '   ' }),
      });
      assert.equal(emptyRes.status, 400);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
    }
  });
});
