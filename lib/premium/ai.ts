/**
 * Proveedor de IA para el informe premium.
 *  - Preferido: Anthropic (Claude con visión), si existe ANTHROPIC_API_KEY.
 *  - Alternativa: NVIDIA NIM (compatible OpenAI), con NVIDIA_API_KEY.
 */
export type ImagePart = { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };

function parseDataUrl(u: string): ImagePart | null {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(u);
  return m ? { mediaType: m[1] as ImagePart["mediaType"], data: m[2] } : null;
}

export function providerName(): "anthropic" | "nvidia" | null {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.NVIDIA_API_KEY) return "nvidia";
  return null;
}

export async function askPremiumModel(system: string, text: string, photoDataUrls: string[]): Promise<{ text: string; model: string }> {
  const provider = providerName();
  if (!provider) throw new Error("No hay proveedor de IA configurado (ANTHROPIC_API_KEY o NVIDIA_API_KEY).");
  const images = photoDataUrls.map(parseDataUrl).filter((x): x is ImagePart => !!x);

  if (provider === "anthropic") {
    const model = process.env.PREMIUM_MODEL || "claude-sonnet-5-5";
    const content: unknown[] = [];
    images.forEach((img, i) => {
      content.push({ type: "text", text: `Foto ${i + 1}:` });
      content.push({ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } });
    });
    content.push({ type: "text", text });
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({ model, max_tokens: 4000, temperature: 0.2, system, messages: [{ role: "user", content }] }),
      signal: AbortSignal.timeout(110_000),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = (await res.json()) as { content: { type: string; text?: string }[] };
    return { text: data.content.filter((b) => b.type === "text").map((b) => b.text ?? "").join("\n"), model };
  }

  const model = process.env.PREMIUM_NVIDIA_MODEL || process.env.NVIDIA_MODEL || "google/gemma-4-31b-it";
  const content: unknown[] = [];
  images.forEach((img, i) => {
    content.push({ type: "text", text: `Foto ${i + 1}:` });
    content.push({ type: "image_url", image_url: { url: `data:${img.mediaType};base64,${img.data}` } });
  });
  content.push({ type: "text", text });
  const res = await fetch(process.env.NVIDIA_API_URL || "https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: 4000,
      temperature: 0.2,
      stream: false,
      messages: [
        { role: "system", content: system },
        { role: "user", content },
      ],
    }),
    signal: AbortSignal.timeout(110_000),
  });
  if (!res.ok) throw new Error(`NVIDIA ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const out = data.choices?.[0]?.message?.content;
  if (!out) throw new Error("Respuesta vacía del modelo");
  return { text: out, model };
}
