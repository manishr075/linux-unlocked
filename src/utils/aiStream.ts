import type { ExplanationDepth } from '../types';
import type { MentorMode, MigrationAuditPlanPayload } from '../types/api';

export interface SseChunkPayload {
  delta?: string;
  done?: boolean;
  error?: string;
  model?: string;
  mode?: MentorMode | 'offline';
  thinkingLevel?: string;
}

async function runOfflineFallback(
  url: string,
  body: Record<string, unknown>,
  onDelta: (accumulated: string, meta?: SseChunkPayload) => void,
): Promise<{ text: string; model?: string; mode?: MentorMode | 'offline' }> {
  const mod = await import('../engines/offlineMentor');
  let result: { text: string; model: string };

  if (url.endsWith('/chat')) {
    const messages = Array.isArray(body.messages)
      ? (body.messages as Array<{ role: 'user' | 'model'; text: string }>)
      : [];
    result = mod.generateOfflineMentorReply({
      messages,
      context: typeof body.context === 'string' ? body.context : undefined,
    });
  } else if (url.endsWith('/explain')) {
    result = mod.generateOfflineQuickExplain(
      typeof body.topic === 'string' ? body.topic : 'Linux',
      (body.depth as ExplanationDepth) || 'practical',
    );
  } else {
    result = mod.generateOfflineMigrationAudit(
      (body.plan as Partial<MigrationAuditPlanPayload> | undefined) ?? {},
    );
  }

  onDelta(result.text, { model: result.model, mode: 'offline', done: true });
  return { text: result.text, model: result.model, mode: 'offline' };
}

export async function postJsonOrSse(
  url: string,
  body: Record<string, unknown>,
  callbacks: {
    signal?: AbortSignal;
    onDelta: (accumulated: string, meta?: SseChunkPayload) => void;
  },
): Promise<{ text: string; model?: string; mode?: MentorMode | 'offline' }> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, stream: true }),
      signal: callbacks.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    return runOfflineFallback(url, body, callbacks.onDelta);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    if ([404, 405, 502, 503, 504].includes(res.status)) {
      return runOfflineFallback(url, body, callbacks.onDelta);
    }
    let errText = `Server responded with status ${res.status}`;
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) errText = json.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(errText);
  }

  if (contentType.includes('text/html')) {
    return runOfflineFallback(url, body, callbacks.onDelta);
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

