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

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    // Dedicated high-accuracy text-only synopsis transcription mode
    if (mode === "synopsis" && textPhotoDataUrl) {
      const synRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Transcribí con máxima fidelidad y buena puntuación en español el texto principal de la sinopsis de este libro (puede ser contratapa o solapa).
Ignorá códigos de barras, ISBN, precios, sellos, redes sociales, datos legales o biografías cortas salvo que sean parte del texto principal.
Devolvé ÚNICAMENTE un JSON válido: { "synopsis": "texto transcrito limpio" }`,
                },
                { inline_data: parseInlineImage(textPhotoDataUrl) },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!synRes.ok) {
        const errText = await synRes.text();
        return new Response(
          JSON.stringify({ error: `Gemini error (${synRes.status}): ${errText.slice(0, 200)}` }),
          { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      const synJson = await synRes.json();
      const synRaw: string = synJson?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      return new Response(synRaw, {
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

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(
        JSON.stringify({ error: `Gemini error (${geminiRes.status}): ${errText.slice(0, 200)}` }),
        { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const json = await geminiRes.json();
    const rawText: string = json?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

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
