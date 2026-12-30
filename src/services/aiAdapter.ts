import type { Domain, QAItem } from '../types/models';

export interface ParseSyllabusInput {
  subject: string;
  moduleName: string;
  domain: Domain;
  rawText: string;
}

export interface AiAdapter {
  mode: 'mock' | 'gemini' | 'ollama';
  generateQAFromText(input: ParseSyllabusInput): Promise<QAItem[]>;
}

/**
 * Smart offline parser that converts raw syllabus text into structured Q&A cards
 * with difficulty tags, formulas, and multiple-choice options for instant quizzing.
 */
class MockAiAdapter implements AiAdapter {
  public readonly mode = 'mock' as const;

  public async generateQAFromText(input: ParseSyllabusInput): Promise<QAItem[]> {
    await new Promise((r) => setTimeout(r, 320));
    const sentences = input.rawText
      .split(/(?<=[.?!])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 22);

    const baseId = `qa_${Date.now()}`;
    const generated: QAItem[] = sentences.slice(0, 4).map((sentence, idx) => {
      const hasFormula = /=|sqrt|\||>|<|->|proportional|ratio|margin|frequency/i.test(sentence);
      const keywords = sentence
        .split(/\s+/)
        .filter((w) => w.length > 5 && !/^(occurs|should|before|rather|without|through|between)$/i.test(w))
        .slice(0, 3)
        .map((w) => w.replace(/[^a-zA-Z0-9/+()-]/g, ''));

      const focusTerm = keywords[0] || input.moduleName;
      const difficulties: Array<QAItem['difficulty']> = ['EASY', 'MEDIUM', 'HARD', 'MEDIUM'];

      return {
        id: `${baseId}_${idx}`,
        question: `In ${input.subject} (${input.moduleName}), explain the core principle behind ${focusTerm}.`,
        answer: sentence,
        difficulty: difficulties[idx % difficulties.length],
        keyFormula: hasFormula ? extractFormulaHint(sentence) : undefined,
        options: [
          sentence.length > 90 ? `${sentence.slice(0, 88)}...` : sentence,
          `${focusTerm} operates independently of system parameters and feedback loops.`,
          `It is only valid under zero-frequency DC steady-state with open-loop gain equal to 0.`,
          `Measured exclusively by static lookup tables without calibration.`,
        ],
        correctIndex: 0,
      };
    });

    if (generated.length === 0) {
      generated.push({
        id: `${baseId}_0`,
        question: `Summarize the primary takeaway from ${input.moduleName}.`,
        answer: input.rawText.trim() || `Core fundamentals of ${input.moduleName} in ${input.subject}.`,
        difficulty: 'MEDIUM',
        options: [
          `Core principle of ${input.moduleName} as captured in your syllabus notes.`,
          'Unrelated hardware timing spec.',
          'Deprecated legacy protocol.',
          'None of the above.',
        ],
        correctIndex: 0,
      });
    }

    return generated;
  }
}

function extractFormulaHint(sentence: string): string {
  const eqMatch = sentence.match(/[A-Za-z0-9_|()^+\-*/\s]+(=|~|proportional to|sqrt\([^)]+\))[A-Za-z0-9_|()^+\-*/\s.]+/);
  return eqMatch ? eqMatch[0].trim().slice(0, 64) : sentence.slice(0, 56);
}

class GeminiAiAdapter implements AiAdapter {
  public readonly mode = 'gemini' as const;
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  public async generateQAFromText(input: ParseSyllabusInput): Promise<QAItem[]> {
    try {
      const prompt = `Generate 3 concise engineering Q&A flashcards as JSON array [{question,answer,difficulty,keyFormula}] for Subject: ${input.subject}, Module: ${input.moduleName}. Source:\n${input.rawText}`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(this.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) return new MockAiAdapter().generateQAFromText(input);
      const parsed = JSON.parse(match[0]) as Array<{
        question: string;
        answer: string;
        difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
        keyFormula?: string;
      }>;
      return parsed.map((item, i) => ({
        id: `gem_${Date.now()}_${i}`,
        question: item.question,
        answer: item.answer,
        difficulty: item.difficulty || 'MEDIUM',
        keyFormula: item.keyFormula,
      }));
    } catch {
      return new MockAiAdapter().generateQAFromText(input);
    }
  }
}

class OllamaAiAdapter implements AiAdapter {
  public readonly mode = 'ollama' as const;
  private readonly url: string;
  private readonly model: string;

  constructor(url: string, model: string) {
    this.url = url;
    this.model = model;
  }

  public async generateQAFromText(input: ParseSyllabusInput): Promise<QAItem[]> {
    try {
      const res = await fetch(`${this.url}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          stream: false,
          prompt: `Output ONLY a JSON array of 3 flashcards [{question,answer,difficulty,keyFormula}] from:\n${input.rawText}`,
        }),
      });
      if (!res.ok) throw new Error('Ollama error');
      const data = (await res.json()) as { response?: string };
      const match = (data.response || '').match(/\[[\s\S]*\]/);
      if (!match) return new MockAiAdapter().generateQAFromText(input);
      const parsed = JSON.parse(match[0]) as Array<{
        question: string;
        answer: string;
        difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
        keyFormula?: string;
      }>;
      return parsed.map((item, i) => ({
        id: `oll_${Date.now()}_${i}`,
        question: item.question,
        answer: item.answer,
        difficulty: item.difficulty || 'MEDIUM',
        keyFormula: item.keyFormula,
      }));
    } catch {
      return new MockAiAdapter().generateQAFromText(input);
    }
  }
}

export function createAiAdapter(): AiAdapter {
  const mode = import.meta.env.VITE_AI_MODE;
  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
  const ollamaUrl = import.meta.env.VITE_OLLAMA_URL || 'http://localhost:11434';
  const ollamaModel = import.meta.env.VITE_OLLAMA_MODEL || 'llama3.2';

  if (mode === 'gemini' && geminiKey) {
    return new GeminiAiAdapter(geminiKey);
  }
  if (mode === 'ollama') {
    return new OllamaAiAdapter(ollamaUrl, ollamaModel);
  }
  return new MockAiAdapter();
}

export const aiAdapter = createAiAdapter();
