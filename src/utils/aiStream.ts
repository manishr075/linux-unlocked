export interface SseChunkPayload {
  delta?: string;
  done?: boolean;
  error?: string;
  model?: string;
  mode?: string;
  thinkingLevel?: string;
}

export async function postJsonOrSse(
  url: string,
  body: Record<string, unknown>,
  callbacks: {
    signal?: AbortSignal;
    onDelta: (accumulated: string, meta?: SseChunkPayload) => void;
  },
): Promise<{ text: string; model?: string }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, stream: true }),
    signal: callbacks.signal,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let errText = `Server responded with status ${res.status}`;
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) errText = json.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(errText);
  }

  if (!contentType.includes('text/event-stream') || !res.body) {
    const json = (await res.json()) as { text?: string; model?: string; error?: string };
    if (json.error) throw new Error(json.error);
    const full = json.text || '';
    callbacks.onDelta(full, { model: json.model });
    return { text: full, model: json.model };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';
  let lastModel: string | undefined;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const evt of events) {
      const line = evt
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;
      let parsed: SseChunkPayload;
      try {
        parsed = JSON.parse(line.slice(6)) as SseChunkPayload;
      } catch {
        continue;
      }
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.model) lastModel = parsed.model;
      if (parsed.delta) {
        fullText += parsed.delta;
        callbacks.onDelta(fullText, parsed);
      }
    }
  }

  return { text: fullText, model: lastModel };
}

