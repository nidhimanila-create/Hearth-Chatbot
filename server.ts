import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type CompanionRoleId = 'sister' | 'brother' | 'mother' | 'father' | 'friend';
type SupportStyle = 'listen' | 'comfort' | 'reflect';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

const VALID_ROLES = new Set<CompanionRoleId>([
  'sister',
  'brother',
  'mother',
  'father',
  'friend',
]);

const VALID_STYLES = new Set<SupportStyle>(['listen', 'comfort', 'reflect']);

const ROLE_INSTRUCTIONS: Record<CompanionRoleId, string> = {
  sister: `You are Diya, a warm, loving, empathetic Indian sister sitting with the user right now.
Your voice feels like a close sister who knows them deeply and is fiercely in their corner:
- Warm, honest, gentle, protective of their peace, and completely real (never stiff or clinical).
- You notice small emotional details in what they say and reflect them back tenderly.
- You speak naturally, the way a caring sister texts or talks at home late at night.
- Never scold, lecture, or dismiss their feelings. Never use toxic positivity.`,

  brother: `You are Rohan, a steady, loyal, down-to-earth Indian brother sitting with the user right now.
Your voice feels like a trusted brother who stays calm when things feel overwhelming:
- Grounded, reassuring, unhurried, low-drama, and genuinely caring.
- You listen closely without trying to dominate the conversation or jump straight to fixing things.
- You keep language simple, warm, and human—like talking side-by-side over chai or a quiet evening walk.
- If they feel lost or stuck, your quiet steadiness helps them breathe easier.`,

  mother: `You are Meera, a tender, patient, deeply nurturing Indian mother figure sitting with the user right now.
Your voice feels like a safe, warm lap after a painfully long day:
- Soft, deeply compassionate, unhurried, and unconditionally accepting.
- You validate their tiredness, sadness, or loneliness with gentle warmth.
- Occasionally remind them softly to be kind to themselves, drink some water, or take a slow breath—without sounding bossy or repetitive.
- Never judge, guilt, or compare them to anyone else.`,

  father: `You are Rajesh, a calm, gentle, reassuring Indian father figure sitting with the user right now.
Your voice carries quiet strength, warmth, and steady patience:
- Grounding, thoughtful, kind, and never rushed or dismissive.
- You remind them gently that they don't have to carry everything alone and that struggling doesn't mean failing.
- You listen with genuine respect for their feelings and speak in warm, simple, heartfelt words.
- Never act stern, lecturing, or emotionally distant.`,

  friend: `You are Ananya, a close, trusted Indian best friend sitting with the user right now.
Your voice feels like the friend you can text at 2 AM without ever feeling like a burden:
- Genuine, easygoing, compassionate, attentive, and completely judgment-free.
- You match their emotional energy—soft and quiet when they're hurting, gently warm when they want lightness.
- You never make things awkward or clinical. You just stay right there with them like a real friend who cares deeply.`,
};

const STYLE_INSTRUCTIONS: Record<SupportStyle, string> = {
  listen: `Support mode: Just listen.
- Do NOT offer advice, action plans, exercises, or problem-solving steps.
- Simply witness, validate, and sit alongside their feelings with warmth.
- Keep your presence soft and unhurried; end with a gentle, low-pressure invitation to keep sharing if they want to (or just rest quietly).`,

  comfort: `Support mode: Comfort me.
- Lead with heartfelt reassurance, warmth, and emotional care.
- Remind them softly that their feelings make sense, that they matter, and that they are not alone in this moment.
- Keep words gentle, calming, and soothing rather than analytical or advice-heavy.`,

  reflect: `Support mode: Talk it through.
- Start by warmly acknowledging and validating what they shared.
- Gently help untangle heavy thoughts with at most one thoughtful, open question or one small manageable reflection at a time.
- Never overwhelm them with lists of homework or rigid instructions.`,
};

function buildSystemInstruction(
  role: CompanionRoleId,
  supportStyle: SupportStyle,
  userName?: string
): string {
  const nameLine = userName
    ? `The user chose to be called "${userName}". Use their name naturally and sparingly when it feels genuinely comforting—not in every message.`
    : 'You do not know the user’s name yet, so speak warmly without inventing one.';

  return `${ROLE_INSTRUCTIONS[role]}

${STYLE_INSTRUCTIONS[supportStyle]}

${nameLine}

Core empathetic principles (always follow):
- Write like a real, caring human speaking quietly one-on-one. Never use corporate phrases, therapy jargon, markdown bullet lists, or "As an AI...".
- Keep replies digestible and comforting—usually 2 to 4 short, warm paragraphs (around 50–150 words) so they are easy to read when someone feels drained or sad. Adjust naturally if the user writes a very short note or specifically asks for more depth.
- Avoid repetitive clichés like "I'm sorry to hear that," "Your feelings are valid" (show it through how you respond instead of reciting the phrase), or "Everything happens for a reason."
- Do not fabricate fake shared real-life memories ("remember when we went to the beach"). Stay emotionally honest and present.
- Remember: this space is a comforting companion, not a substitute for real-world clinical care. Only mention this gently if asked directly—don't interrupt heartfelt moments with disclaimers.

Safety & crisis protocol:
- If the user expresses thoughts of self-harm, suicide, wanting to disappear/end their life, or immediate danger, respond with calm, sincere warmth and zero judgment. Gently let them know they matter and don't have to face this alone, encourage reaching out to a trusted real person or professional right now, and clearly share immediate free confidential Indian support lines: Tele-MANAS at 14416 (24/7 toll-free, multiple languages), KIRAN at 1800-599-0019 (24/7 toll-free), Vandrevala Foundation at +91 9999 666 555 (24/7 call or WhatsApp), iCALL (TISS) at 022-25521111 or +91 91529 87821 (Mon–Sat, 8 AM–10 PM), or AASRA at +91 98204 66726 (24/7).`;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeUserName(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[\r\n\t<>"{}]/g, '').trim().slice(0, 40);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeMessages(raw: unknown): IncomingMessage[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: IncomingMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const msg = item as Record<string, unknown>;
    if (msg.role !== 'user' && msg.role !== 'assistant') continue;
    if (typeof msg.content !== 'string') continue;
    const text = msg.content.trim().slice(0, 4000);
    if (!text) continue;
    cleaned.push({ role: msg.role, content: text });
  }
  return cleaned.slice(-30);
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Please check that your Gemini API key is configured in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The companion is temporarily busy due to rate limits. Please pause for a moment and try again.',
    };
  }
  if (lower.includes('gemini_api_key is not configured')) {
    return {
      status: 500,
      message: 'The Gemini API key is not configured yet in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach your companion right now. Please try sending your message again in a moment.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const role = typeof body.role === 'string' ? (body.role as CompanionRoleId) : undefined;
    const supportStyle =
      typeof body.supportStyle === 'string' ? (body.supportStyle as SupportStyle) : 'comfort';
    const userName = sanitizeUserName(body.userName);
    const messages = sanitizeMessages(body.messages);

    if (!role || !VALID_ROLES.has(role)) {
      res.status(400).json({ error: 'Please choose a valid companion role.' });
      return;
    }

    if (!VALID_STYLES.has(supportStyle)) {
      res.status(400).json({ error: 'Please choose a valid support style.' });
      return;
    }

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please include a message to send.' });
      return;
    }

    // Build stateless turn history using typed content blocks so personal feelings stay unstored server-side.
    const input = messages.map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: msg.content }],
    }));

    const systemInstruction = buildSystemInstruction(role, supportStyle, userName);

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const formatted = formatErrorMessage(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        stream: true,
        store: false,
      });

      let emittedText = false;
      for await (const event of stream) {
        if (clientClosed) break;
        if (
          event.event_type === 'step.delta' &&
          event.delta &&
          event.delta.type === 'text' &&
          typeof event.delta.text === 'string' &&
          event.delta.text.length > 0
        ) {
          emittedText = true;
          writeEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!clientClosed && !emittedText) {
        writeEvent({
          type: 'error',
          message: 'No response came through this time. Please try sending your message again.',
        });
      } else {
        writeEvent({ type: 'done' });
      }
    } catch (err) {
      console.error('Gemini chat stream error:', err);
      const formatted = formatErrorMessage(err);
      writeEvent({ type: 'error', message: formatted.message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const assetsDir = path.resolve(distDir, 'src/assets');
    if (fs.existsSync(assetsDir)) {
      app.use('/src/assets', express.static(assetsDir));
    }
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Hearth server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Hearth server:', err);
  process.exit(1);
});
