import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server.ts';

type VercelRequest = IncomingMessage & { body?: unknown; query?: Record<string, string | string[]> };
let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  appPromise ??= createApp();
  const app = await appPromise;
  await new Promise<void>((resolve) => {
    res.once('finish', resolve);
    res.once('close', resolve);
    app(req as never, res as never);
  });
}
