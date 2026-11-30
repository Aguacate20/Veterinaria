/**
 * Cliente mínimo para NVIDIA NIM (API compatible con OpenAI).
 * Modelos elegidos tras comparar con casos reales (nov 2026):
 *  - principal: nvidia/nemotron-3.5-super-vl-120b-a12b, con razonamiento desactivado
 *    (mejor lectura de fotos y razonamiento clínico; ~15 s por informe)
 *  - respaldo: nvidia/nemotron-3-nano-omni-30b-a3b-reasoning (más rápido, menos fiable con fotos)
 */
export const NVIDIA_URL = process.env.NVIDIA_API_URL || "https://integrate.api.nvidia.com/v1/chat/completions";
export const NVIDIA_MODEL = process.env.NVIDIA_MODEL || "nvidia/nemotron-3.5-super-vl-120b-a12b";
export const NVIDIA_FALLBACK_MODEL = process.env.NVIDIA_FALLBACK_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";

export type ChatContent = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export async function nvidiaChat(opts: {
  model: string;
  system: string;
  content: ChatContent[];
  maxTokens: number;
  timeoutMs: number;
}): Promise<string> {
  const res = await fetch(NVIDIA_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: opts.model,
      max_tokens: opts.maxTokens,
      temperature: 0.2,
      stream: false,
      // Desactiva el modo "pensar" de los modelos Nemotron: sin esto gastan el
      // presupuesto de tokens razonando y el JSON llega vacío o cortado.
      chat_template_kwargs: { enable_thinking: false, thinking: false },
      reasoning_effort: "none",
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.content },
      ],
    }),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`NVIDIA ${opts.model} ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string }; finish_reason?: string }[] };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error(`Respuesta vacía de ${opts.model}`);
  return text;
}

/** Intenta con el modelo principal y, si falla, con el de respaldo. */
export async function nvidiaChatWithFallback(opts: Omit<Parameters<typeof nvidiaChat>[0], "model"> & { model?: string }) {
  const primary = opts.model || NVIDIA_MODEL;
  try {
    return { text: await nvidiaChat({ ...opts, model: primary }), model: primary };
  } catch (err) {
    console.warn("[nvidia] fallo del modelo principal, usando respaldo:", err instanceof Error ? err.message : err);
    return { text: await nvidiaChat({ ...opts, model: NVIDIA_FALLBACK_MODEL }), model: NVIDIA_FALLBACK_MODEL };
  }
}
