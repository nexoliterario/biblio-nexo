import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function parseInlineImage(dataUrl: string) {
  const [header, base64Data] = dataUrl.split(",");
  const mimeMatch = header?.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : "image/webp";
  return { mime_type: mimeType, data: base64Data };
}

const GEMINI_MODELS = [
  "gemini-flash-latest",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
];

async function discoverAvailableFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const candidates = (json.models || [])
      .filter(
        (m) =>
          m.name &&
          /flash/i.test(m.name) &&
          !/image|audio|tts|live|embedding/i.test(m.name) &&
          (m.supportedGenerationMethods || []).includes("generateContent")
      )
      .map((m) => m.name!.replace(/^models\//, ""));
    return candidates[0] || null;
  } catch {
    return null;
  }
}

async function callGeminiWithFallback(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<{ ok: true; text: string } | { ok: false; status: number; detail: string }> {
  let lastStatus = 502;
  let lastDetail = "No se pudo conectar con Gemini.";
  const tried = new Set<string>();

  const tryModel = async (model: string) => {
    tried.add(model);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const json = await res.json();
      const rawText: string = json?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      return { ok: true as const, text: rawText };
    }

    lastStatus = res.status;
    lastDetail = (await res.text()).slice(0, 240);
    return { ok: false as const, status: res.status };
  };

  for (const model of GEMINI_MODELS) {
    const result = await tryModel(model);
    if (result.ok) return result;
    if (result.status !== 404 && result.status !== 429 && result.status !== 503) {
      return { ok: false, status: lastStatus, detail: lastDetail };
    }
  }

  // Auto-discover any active Flash model for this API key if all presets returned 404/429
  const discovered = await discoverAvailableFlashModel(apiKey);
  if (discovered && !tried.has(discovered)) {
    const result = await tryModel(discovered);
    if (result.ok) return result;
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

function safeParseJson(raw: string): Record<string, unknown> {
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as Record<string, unknown>;
      } catch {
        // fall through
      }
    }
    return { synopsis: cleaned };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: "GEMINI_API_KEY no está configurada en los Secrets de Supabase Edge Functions.",
        }),
        { status: 503, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { mode, textPhotoDataUrl, frontDataUrl, spineDataUrl, backDataUrl } = body as {
      mode?: string;
      textPhotoDataUrl?: string;
      frontDataUrl?: string;
      spineDataUrl?: string;
      backDataUrl?: string;
    };

    // Dedicated high-accuracy text-only synopsis transcription mode
    if (mode === "synopsis" && (textPhotoDataUrl || backDataUrl)) {
      const photo = textPhotoDataUrl || backDataUrl!;
      const synResult = await callGeminiWithFallback(apiKey, {
        contents: [
          {
            parts: [
              {
                text: `Transcribí con máxima fidelidad y buena puntuación en español el texto principal de la sinopsis de este libro (puede ser contratapa o solapa).
Ignorá códigos de barras, ISBN, precios, sellos, redes sociales, datos legales o biografías cortas salvo que sean parte del texto principal.
Devolvé ÚNICAMENTE un JSON válido: { "synopsis": "texto transcrito limpio" }`,
              },
              { inline_data: parseInlineImage(photo) },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      });

      if (!synResult.ok) {
        return new Response(
          JSON.stringify({ error: `Gemini error (${synResult.status}): ${synResult.detail}` }),
          { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      const parsedSyn = safeParseJson(synResult.text);
      return new Response(JSON.stringify(parsedSyn), {
        status: 200,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    if (!frontDataUrl && !spineDataUrl && !backDataUrl) {
      return new Response(
        JSON.stringify({ error: "Enviá al menos una imagen del libro." }),
        { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const parts: Array<Record<string, unknown>> = [
      {
        text: `Sos un asistente bibliográfico experto en libros físicos en español e internacionales.
Analizá cuidadosamente estas imágenes de un mismo libro (portada, lomo y/o contratapa) y devolvé ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "title": "Título exacto y completo del libro",
  "author": "Nombre y apellido del autor o autores",
  "publisher": "Editorial si aparece en tapa, lomo o contratapa, si no cadena vacía",
  "isbn": "ISBN de 10 o 13 dígitos solo números si aparece visible, si no cadena vacía",
  "synopsis": "Si se incluye la CONTRATAPA, transcribí con máxima fidelidad y buena puntuación el texto principal de la sinopsis (ignorando códigos de barras, precios, ISBN, redes sociales y legales). Si NO hay contratapa, escribí una sinopsis fiel en español de 2 a 4 oraciones si conocés la obra; si no estás seguro, dejá cadena vacía.",
  "pageCount": 260,
  "spineColor": "#hex color dominante sugerido para el lomo",
  "accentColor": "#hex color de acento armónico",
  "textColor": "#hex color de alto contraste para el texto del lomo"
}`,
      },
    ];

    if (frontDataUrl) {
      parts.push({ text: "Imagen — PORTADA:" });
      parts.push({ inline_data: parseInlineImage(frontDataUrl) });
    }
    if (spineDataUrl) {
      parts.push({ text: "Imagen — LOMO:" });
      parts.push({ inline_data: parseInlineImage(spineDataUrl) });
    }
    if (backDataUrl) {
      parts.push({ text: "Imagen — CONTRATAPA (transcribí limpiamente la sinopsis):" });
      parts.push({ inline_data: parseInlineImage(backDataUrl) });
    }

    const geminiResult = await callGeminiWithFallback(apiKey, {
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: "application/json",
      },
    });

    if (!geminiResult.ok) {
      return new Response(
        JSON.stringify({ error: `Gemini error (${geminiResult.status}): ${geminiResult.detail}` }),
        { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const parsed = safeParseJson(geminiResult.text);
    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Error interno al analizar libro" }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
