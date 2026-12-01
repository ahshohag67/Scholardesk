import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const ALLOWED_LANGUAGES = new Set(['english', 'bengali', 'bilingual']);
const ALLOWED_DEPTHS = new Set(['beginner', 'intermediate', 'exam']);
const ALLOWED_FORMATS = new Set(['bullets', 'cornell', 'flashcards']);
const ALLOWED_LENGTHS = new Set(['concise', 'detailed']);
const ALLOWED_DIFFICULTIES = new Set(['foundational', 'standard', 'challenging']);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLanguageInstruction(language: string): string {
  if (language === 'bengali') {
    return 'Write all explanations, headings, takeaways, flashcards, and quiz questions in clear, natural Bengali (বাংলা script), keeping technical terms in English inside parentheses where helpful.';
  }
  if (language === 'bilingual') {
    return 'Write cleanly in bilingual English + Bengali (বাংলা): lead each main point or explanation in clear English followed by a concise Bengali (বাংলা) translation or clarification.';
  }
  return 'Write all content in crisp, accessible academic English.';
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('400')) {
    return {
      status: 400,
      message: 'API key validation failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Unable to generate study content right now. Please try again.',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/tutor/explain', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const depth = typeof req.body?.depth === 'string' && ALLOWED_DEPTHS.has(req.body.depth)
      ? req.body.depth
      : 'intermediate';
    const language = typeof req.body?.language === 'string' && ALLOWED_LANGUAGES.has(req.body.language)
      ? req.body.language
      : 'english';

    if (topic.length < 2 || topic.length > 400) {
      res.status(400).json({ error: 'Please enter a topic between 2 and 400 characters.' });
      return;
    }

    const depthGuide =
      depth === 'beginner'
        ? 'Explain from first principles with everyday intuition, avoiding dense jargon.'
        : depth === 'exam'
          ? 'Focus on high-yield exam concepts, precise mechanisms, edge cases, and formulas.'
          : 'Balance clear intuition with structured conceptual depth and concrete examples.';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Explain the study topic: "${topic}".\nDepth level: ${depth} (${depthGuide})`,
        config: {
          systemInstruction: `You are an exceptional academic tutor. Break complex concepts into bite-sized, logical stages rather than walls of text. ${getLanguageInstruction(language)} Keep each stage crisp (2-4 sentences) and include concrete analogies and key terms.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subjectTag: { type: Type.STRING, description: 'Concise subject and subtopic label separated by a middle dot, e.g. Physics · Mechanics' },
              overview: { type: Type.STRING, description: '2-3 sentence core intuition overview' },
              analogy: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['title', 'explanation'],
              },
              stages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.STRING, description: 'Two-digit label like 01, 02, 03' },
                    heading: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    keyTakeaway: { type: Type.STRING },
                    formulaOrExample: { type: Type.STRING },
                  },
                  required: ['stepNumber', 'heading', 'summary', 'keyTakeaway'],
                },
              },
              keyTerms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING },
                  },
                  required: ['term', 'definition'],
                },
              },
              commonMistake: { type: Type.STRING },
              suggestedQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['title', 'subjectTag', 'overview', 'analogy', 'stages', 'keyTerms', 'commonMistake', 'suggestedQuestions'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      console.error('Tutor explain error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/tutor/chat', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const contextSummary = typeof req.body?.contextSummary === 'string' ? req.body.contextSummary.slice(0, 3000) : '';
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const language = typeof req.body?.language === 'string' && ALLOWED_LANGUAGES.has(req.body.language)
      ? req.body.language
      : 'english';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

    if (!topic || question.length < 2 || question.length > 1200) {
      res.status(400).json({ error: 'Please provide a valid follow-up question.' });
      return;
    }

    const conversationLines = (rawHistory as unknown[])
      .filter((m): m is { role: string; content: string } => {
        return typeof m === 'object' && m !== null && 'role' in m && 'content' in m;
      })
      .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${String(m.content).slice(0, 800)}`)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Active study topic: ${topic}\nContext summary: ${contextSummary}\n\nRecent Q&A:\n${conversationLines}\n\nStudent's new question: ${question}`,
        config: {
          systemInstruction: `You are a patient, crystal-clear academic tutor answering a student's follow-up question. ${getLanguageInstruction(language)} Keep answers focused (under 180 words unless steps are needed), use short paragraphs or clean bullet points starting with "- ", and reinforce understanding with a concrete mini-example.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = (response.text ?? '').trim();
      if (!answer) {
        res.status(502).json({ error: 'Empty response received from tutor. Please try again.' });
        return;
      }
      res.json({ answer });
    } catch (err) {
      console.error('Tutor chat error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/notes/summarize', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    const titleHint = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const format = typeof req.body?.format === 'string' && ALLOWED_FORMATS.has(req.body.format)
      ? req.body.format
      : 'bullets';
    const length = typeof req.body?.length === 'string' && ALLOWED_LENGTHS.has(req.body.length)
      ? req.body.length
      : 'concise';
    const language = typeof req.body?.language === 'string' && ALLOWED_LANGUAGES.has(req.body.language)
      ? req.body.language
      : 'english';

    if (notes.length < 30 || notes.length > 25000) {
      res.status(400).json({ error: 'Please paste between 30 and 25,000 characters of study notes.' });
      return;
    }

    const takeawayCount = length === 'detailed' ? '6 to 9' : '4 to 6';
    const flashcardCount = format === 'flashcards' ? '6 to 8' : '4 to 6';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `${titleHint ? `Optional title: ${titleHint}\n` : ''}Summarize and structure these study notes:\n\n${notes}`,
        config: {
          systemInstruction: `You are an expert academic study synthesizer. Distill raw notes into high-signal structured takeaways, Cornell-style cues, key definitions, and active-recall flashcards. ${getLanguageInstruction(language)} Produce ${takeawayCount} structured takeaways and ${flashcardCount} flashcards. Each cue should be a short recall question or keyword (3-7 words) suitable for a Cornell left column.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subjectTag: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              takeaways: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: { type: Type.STRING },
                    cue: { type: Type.STRING, description: 'Short Cornell recall question or keyword cue' },
                    detail: { type: Type.STRING },
                  },
                  required: ['heading', 'cue', 'detail'],
                },
              },
              definitions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING },
                  },
                  required: ['term', 'definition'],
                },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    hint: { type: Type.STRING },
                  },
                  required: ['id', 'front', 'back', 'hint'],
                },
              },
            },
            required: ['title', 'subjectTag', 'executiveSummary', 'takeaways', 'definitions', 'flashcards'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      console.error('Notes summarize error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/quiz/generate', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const sourceText = typeof req.body?.sourceText === 'string' ? req.body.sourceText.trim() : '';
    const sourceType = req.body?.sourceType === 'notes' ? 'notes' : 'topic';
    const rawCount = Number(req.body?.count);
    const count = [5, 8, 10].includes(rawCount) ? rawCount : 5;
    const difficulty = typeof req.body?.difficulty === 'string' && ALLOWED_DIFFICULTIES.has(req.body.difficulty)
      ? req.body.difficulty
      : 'standard';
    const language = typeof req.body?.language === 'string' && ALLOWED_LANGUAGES.has(req.body.language)
      ? req.body.language
      : 'english';

    if (sourceText.length < 2 || sourceText.length > 25000) {
      res.status(400).json({ error: 'Please provide a valid topic or study notes to generate a quiz.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Create a ${count}-question multiple-choice quiz (${difficulty} difficulty) based on this ${sourceType}:\n\n${sourceText}`,
        config: {
          systemInstruction: `You are an educational assessment designer. Create exactly ${count} multiple-choice questions with 4 distinct, plausible options each (no "All of the above" crutches). ${getLanguageInstruction(language)} Ensure correctIndex is an integer from 0 to 3 matching the exact correct option in the options array, and provide a clear, instructive explanation for why the correct answer holds.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              quizTitle: { type: Type.STRING },
              topicTag: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    conceptTag: { type: Type.STRING },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'conceptTag'],
                },
              },
            },
            required: ['quizTitle', 'topicTag', 'questions'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      console.error('Quiz generate error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScholarDesk server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
