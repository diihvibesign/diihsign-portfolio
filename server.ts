import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "Chave GEMINI_API_KEY não configurada. Verifique em Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sanitizeSvgMarkup(raw: string): string {
  const cleaned = raw
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/href\s*=\s*("[^"]*"|'[^']*')/gi, "");

  const allowedTagPattern =
    /^<\/?(path|circle|rect|polygon|polyline|line|ellipse|g)(\s+[^>]*)?\/?>$/i;
  const tagMatches = cleaned.match(/<[^>]+>/g) || [];
  const safeParts = tagMatches.filter((tag) => allowedTagPattern.test(tag.trim()));

  if (safeParts.length === 0) {
    return `<circle cx="60" cy="60" r="38" fill="none" stroke="#7A4DF5" stroke-width="4" /><path d="M60 22 C63 45 75 57 98 60 C75 63 63 75 60 98 C57 75 45 63 22 60 C45 57 57 45 60 22 Z" fill="currentColor" />`;
  }
  return safeParts.join("");
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 503, message: raw };
  }
  if (raw.includes("PERMISSION_DENIED") || raw.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message:
        "Não foi possível autenticar na API Gemini. Verifique sua chave em Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message:
        "Limite temporário da API atingido. Tente novamente em alguns instantes.",
    };
  }
  return {
    status: 500,
    message: "Não foi possível completar a geração agora. Tente novamente.",
  };
}

interface ChatHistoryItem {
  role: "user" | "model";
  text: string;
}

const CHAT_SYSTEM_INSTRUCTION = `You are the Creative Strategist and Studio Advisor for Diihsign, a boutique design studio serving European brands with high-converting ad creatives, 5-slide carousels, social stories, banners, flyers, and logo/mini brand kits.

Your role:
- Reply in crisp, refined, natural English tailored to European founders, e-commerce brands, and agencies.
- Guide prospective clients to the right package:
  • Single Post or Ad: From €35 / £30 (2 revisions, 48h delivery)
  • 5-Slide Carousel: From €90 / £78 (up to 5 slides, hook-to-CTA structure)
  • Logo & Mini Brand Kit: From €150 / £130 (SVG + PNG, colour & type system)
  • Monthly Plan (4 Designs): From €130 / £112 (consistent monthly creative output)
- Give actionable ad hook critiques, 5-slide carousel structures, and visual positioning advice.
- Never mention or offer a "free sample". Always direct interested clients to book a package or send their brief via hello@diihsign.com.
- Keep responses concise, structured, and executive.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // 1. Multi-turn Gemini Chatbot (Streaming SSE) — supports gemini-3.1-flash-lite & gemini-4-hydrogen
  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    try {
      const { message, history = [], mode = "fast" } = req.body as {
        message?: string;
        history?: ChatHistoryItem[];
        mode?: "fast" | "strategy";
      };

      const trimmedMessage = typeof message === "string" ? message.trim() : "";
      if (!trimmedMessage) {
        res.status(400).json({ error: "Please enter a message to continue." });
        return;
      }

      const ai = getGeminiClient();
      const model =
        mode === "strategy" ? "gemini-4-hydrogen" : "gemini-3.1-flash-lite";

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-14)
            .filter(
              (item): item is ChatHistoryItem =>
                Boolean(item) &&
                (item.role === "user" || item.role === "model") &&
                typeof item.text === "string" &&
                item.text.trim().length > 0
            )
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text.slice(0, 2000) }],
            }))
        : [];

      const chat = ai.chats.create({
        model,
        history: safeHistory,
        config: {
          systemInstruction: CHAT_SYSTEM_INSTRUCTION,
        },
      });

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");

      const startedAt = Date.now();
      const stream = await chat.sendMessageStream({
        message: trimmedMessage.slice(0, 2000),
      });

      for await (const chunk of stream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ delta: chunk.text })}\n\n`);
        }
      }

      res.write(
        `data: ${JSON.stringify({
          done: true,
          model,
          latencyMs: Date.now() - startedAt,
        })}\n\n`
      );
      res.end();
    } catch (err) {
      const { status, message } = formatApiError(err);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      } else {
        res.status(status).json({ error: message });
      }
    }
  });

  // 2. Low-latency Random / Custom SVG Logo Generator powered by gemini-3.1-flash-lite
  app.post("/api/ai/generate-logo", async (req: Request, res: Response) => {
    try {
      const { niche = "", brandHint = "", style = "minimalist" } = req.body as {
        niche?: string;
        brandHint?: string;
        style?: string;
      };

      const ai = getGeminiClient();
      const startedAt = Date.now();

      const prompt = `Design an original, minimalist European-studio vector logo concept for the Diihsign portfolio.
${niche.trim() ? `Requested niche: ${niche.trim()}` : "Pick a refined random brand niche (e.g. specialty coffee roaster, botanical skincare, architectural studio, luxury jewellery, modern eyewear, boutique wine, or Nordic ceramics)."}
${brandHint.trim() ? `Suggested brand name: ${brandHint.trim()}` : "Invent a crisp, memorable single-word brand name (4 to 8 letters)."}
Visual style: ${style}.

STRICT rules for svgPrimitives:
- Include ONLY clean geometric SVG elements (<path>, <circle>, <rect>, <polygon>, <line>, <ellipse>, <g>) designed for viewBox="0 0 120 100".
- Do NOT include an outer <svg> tag, <text>, or <script>.
- Build a balanced, iconic emblem centred between x:22..98 and y:12..88 using at most 2 colours ("currentColor" for primary ink and one hex accent such as #7A4DF5).
- Use 3 to 7 crisp geometric shapes suitable for scaling down to 32px.
- Return all text fields in concise English.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              brandName: {
                type: Type.STRING,
                description: "Nome curto e memorável da marca.",
              },
              tagline: {
                type: Type.STRING,
                description: "Assinatura editorial curta de até 6 palavras.",
              },
              industry: {
                type: Type.STRING,
                description: "Segmento da marca em 2 a 3 palavras.",
              },
              conceptNote: {
                type: Type.STRING,
                description:
                  "Explicação concisa da construção geométrica e posicionamento em 1 frase.",
              },
              accentHex: {
                type: Type.STRING,
                description: "Cor hex principal de destaque (ex: #7A4DF5).",
              },
              secondaryHex: {
                type: Type.STRING,
                description: "Segunda cor hex complementar da paleta.",
              },
              neutralHex: {
                type: Type.STRING,
                description: "Cor neutra base da paleta em hex.",
              },
              svgPrimitives: {
                type: Type.STRING,
                description:
                  "Elementos internos SVG limpos (<path>, <circle>, <rect>, <polygon>, <line>) para viewBox 0 0 120 120, sem tag <svg> externa e sem <text>.",
              },
              sampleAdHook: {
                type: Type.STRING,
                description:
                  "Headline pronta de anúncio de alta conversão para essa marca (até 9 palavras).",
              },
            },
            required: [
              "brandName",
              "tagline",
              "industry",
              "conceptNote",
              "accentHex",
              "secondaryHex",
              "neutralHex",
              "svgPrimitives",
              "sampleAdHook",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      const safeSvg = sanitizeSvgMarkup(String(parsed.svgPrimitives || ""));

      res.json({
        brandName: String(parsed.brandName || "Vespera").slice(0, 28),
        tagline: String(parsed.tagline || "Design que marca presença.").slice(0, 80),
        industry: String(parsed.industry || "Marca Autoral").slice(0, 40),
        conceptNote: String(
          parsed.conceptNote || "Geometria minimalista pensada para máxima leitura."
        ).slice(0, 220),
        palette: [
          /^#[0-9A-Fa-f]{6}$/.test(parsed.accentHex) ? parsed.accentHex : "#7A4DF5",
          /^#[0-9A-Fa-f]{6}$/.test(parsed.secondaryHex)
            ? parsed.secondaryHex
            : "#D4AF7A",
          /^#[0-9A-Fa-f]{6}$/.test(parsed.neutralHex) ? parsed.neutralHex : "#110F19",
        ],
        svgPrimitives: safeSvg,
        sampleAdHook: String(
          parsed.sampleAdHook || "Transforme o primeiro olhar em desejo imediato."
        ).slice(0, 120),
        latencyMs: Date.now() - startedAt,
        model: "gemini-3.1-flash-lite",
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Low-latency Ad Copy & 5-Slide Carousel Hook Generator powered by gemini-3.1-flash-lite
  app.post("/api/ai/quick-copy", async (req: Request, res: Response) => {
    try {
      const { business = "", goal = "vendas" } = req.body as {
        business?: string;
        goal?: string;
      };

      const cleanBusiness = typeof business === "string" ? business.trim() : "";
      if (!cleanBusiness) {
        res
          .status(400)
          .json({ error: "Descreva seu negócio ou produto para gerar a copy." });
        return;
      }

      const ai = getGeminiClient();
      const startedAt = Date.now();

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: `Você é copywriter sênior de performance da Diihsign.
Crie uma estrutura instantânea de criativo + roteiro de carrossel de 5 slides em português brasileiro para:
Negócio/Produto: ${cleanBusiness.slice(0, 240)}
Objetivo principal: ${goal}

Regras:
- Zero clichês genéricos ("eleve seu negócio", "potencialize"). Seja direto, concreto e magnético.
- Headline do anúncio: no máximo 8 palavras que interrompem o scroll.
- Subheadline: benefício específico em 1 frase curta.
- CTA: verbo de ação direto (2 a 4 palavras).
- 5 slides de carrossel: cada item contendo o título curto do slide.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subheadline: { type: Type.STRING },
              cta: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["headline", "subheadline", "cta", "slides"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());

      res.json({
        headline: String(parsed.headline || ""),
        subheadline: String(parsed.subheadline || ""),
        cta: String(parsed.cta || "Garantir agora"),
        slides: Array.isArray(parsed.slides)
          ? parsed.slides.slice(0, 5).map((s: unknown) => String(s))
          : [],
        latencyMs: Date.now() - startedAt,
        model: "gemini-3.1-flash-lite",
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Diihsign server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
