import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const PORT = 3000;

const ROUTES: Record<string, string> = {
  '/api/companies': '../api/companies.ts',
  '/api/company': '../api/company.ts',
  '/api/disclosures': '../api/disclosures.ts',
  '/api/financials': '../api/financials.ts',
  '/api/summarize': '../api/summarize.ts',
};

function loadEnvFile(filename: string) {
  const envPath = resolve(root, filename);
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function parseQuery(url: string): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {};
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return query;
  const params = new URLSearchParams(url.slice(qIndex + 1));
  params.forEach((value, key) => {
    if (query[key]) {
      const existing = query[key];
      query[key] = Array.isArray(existing) ? [...existing, value] : [existing, value];
    } else {
      query[key] = value;
    }
  });
  return query;
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return {};
  }
}

function createMockResponse(res: ServerResponse): VercelResponse {
  const mock = {} as VercelResponse;
  mock.status = (code: number) => {
    res.statusCode = code;
    return mock;
  };
  mock.json = (body: unknown) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
    return mock;
  };
  mock.end = (data?: string) => {
    res.end(data);
    return mock;
  };
  mock.setHeader = (name: string, value: string | number | readonly string[]) => {
    res.setHeader(name, value);
    return mock;
  };
  return mock;
}

async function handleRoute(
  pathname: string,
  req: IncomingMessage,
  res: ServerResponse,
) {
  const handlerPath = ROUTES[pathname];
  if (!handlerPath) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  const mod = await import(pathToFileURL(resolve(__dirname, handlerPath)).href);
  const handler = mod.default as (
    req: VercelRequest,
    res: VercelResponse,
  ) => Promise<void> | void;

  const mockReq = req as VercelRequest;
  mockReq.query = parseQuery(req.url ?? '');
  mockReq.body =
    req.method === 'POST' || req.method === 'PUT' ? await readBody(req) : {};

  await handler(mockReq, createMockResponse(res));
}

loadEnvFile('.env');
loadEnvFile('.env.local');

const server = createServer(async (req, res) => {
  const url = req.url ?? '/';
  const pathname = url.split('?')[0];

  try {
    await handleRoute(pathname, req, res);
  } catch (error) {
    console.error('[dev-api]', error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Internal server error' }));
    }
  }
});

server.listen(PORT, () => {
  console.log(`[dev-api] http://localhost:${PORT}`);
  console.log(`[dev-api] DART_API_KEY: ${process.env.DART_API_KEY ? 'loaded' : 'missing'}`);
  console.log(`[dev-api] OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? 'loaded' : 'missing'}`);
});
