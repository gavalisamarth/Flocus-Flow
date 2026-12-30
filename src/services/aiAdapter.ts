import type { QAItem } from '../types/models';
import { makeId } from '../lib/dateUtils';

export interface QAInput {
  subject: string;
  moduleName: string;
  rawText: string;
}

export interface AiAdapter {
  mode: 'mock' | 'gemini' | 'ollama';
  generateQA(input: QAInput): Promise<QAItem[]>;
}

class MockAiAdapter implements AiAdapter {
  public readonly mode = 'mock' as const;

  public async generateQA(input: QAInput): Promise<QAItem[]> {
    await new Promise((r) => setTimeout(r, 250));
    const sentences = input.rawText
      .split(/(?<=[.?!])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 18);

    const difficulties: Array<QAItem['difficulty']> = ['easy', 'medium', 'hard'];
    const items: QAItem[] = sentences.slice(0, 5).map((s, idx) => {
      const keyword =
        s
          .split(/\s+/)
          .find((w) => w.length > 5)
          ?.replace(/[^a-zA-Z0-9-]/g, '') || input.moduleName;
      return {
        id: makeId('qa'),
        question: `In ${input.moduleName}, what is the key idea behind "${keyword}"?`,
        answer: s,
        difficulty: difficulties[idx % difficulties.length],
        options: [
          s.length > 96 ? `${s.slice(0, 94)}…` : s,
          `Unrelated baseline property outside ${input.subject}.`,
          'Only applies when all system inputs are zero.',
          'Deprecated approach replaced by static lookup.',
        ],
        correctIndex: 0,
      };
    });

    if (items.length === 0) {
      items.push({
        id: makeId('qa'),
        question: `Summarize the core concept in ${input.moduleName}.`,
        answer: input.rawText.trim() || `Review key definitions from ${input.moduleName}.`,
        difficulty: 'medium',
      });
    }
    return items;
  }
}

class GeminiAiAdapter implements AiAdapter {
  public readonly mode = 'gemini' as const;
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  public async generateQA(input: QAInput): Promise<QAItem[]> {
    try {
      const prompt = `Return a JSON array of 3-4 concise study flashcards [{question,answer,difficulty}] (difficulty: "easy"|"medium"|"hard") for ${input.subject} - ${input.moduleName}:\n${input.rawText}`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(this.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) return new MockAiAdapter().generateQA(input);
      const list = JSON.parse(match[0]) as Array<{
        question: string;
        answer: string;
        difficulty?: QAItem['difficulty'];
      }>;
      return list.map((item) => ({
        id: makeId('qa'),
        question: String(item.question || ''),
        answer: String(item.answer || ''),
        difficulty: item.difficulty || 'medium',
      }));
    } catch {
      return new MockAiAdapter().generateQA(input);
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

  public async generateQA(input: QAInput): Promise<QAItem[]> {
    try {
      const res = await fetch(`${this.url}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          stream: false,
          prompt: `Output ONLY a JSON array of 3 flashcards [{question,answer,difficulty}] from:\n${input.rawText}`,
        }),
      });
      if (!res.ok) throw new Error('Ollama error');
      const data = (await res.json()) as { response?: string };
      const match = (data.response || '').match(/\[[\s\S]*\]/);
      if (!match) return new MockAiAdapter().generateQA(input);
      const list = JSON.parse(match[0]) as Array<{
        question: string;
        answer: string;
        difficulty?: QAItem['difficulty'];
      }>;
      return list.map((item) => ({
        id: makeId('qa'),
        question: String(item.question || ''),
        answer: String(item.answer || ''),
        difficulty: item.difficulty || 'medium',
      }));
    } catch {
      return new MockAiAdapter().generateQA(input);
    }
  }
}

export function createAiAdapter(): AiAdapter {
  const mode = import.meta.env.VITE_AI_MODE;
  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
  if (mode === 'gemini' && geminiKey) return new GeminiAiAdapter(geminiKey);
  if (mode === 'ollama') {
    return new OllamaAiAdapter(
      import.meta.env.VITE_OLLAMA_URL || 'http://localhost:11434',
      import.meta.env.VITE_OLLAMA_MODEL || 'llama3.2'
    );
  }
  return new MockAiAdapter();
}

export const aiAdapter = createAiAdapter();
