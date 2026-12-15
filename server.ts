import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  InterBaseValidationError,
  ensureClientesTable,
  formatInterBaseError,
  getServerInterBaseDefaults,
  insertCliente,
  listClientes,
  testInterBaseConnection,
  type InterBaseConnectionInput,
} from './lib/server/interbaseBridge.ts';
import {
  askDelphi7Expert,
  type DelphiAiContext,
  type DelphiAiMessage,
} from './lib/server/delphiAi.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type InterBaseActionBody =
  | {
      action: 'test';
      connection?: InterBaseConnectionInput;
    }
  | {
      action: 'ensure_table';
      connection?: InterBaseConnectionInput;
    }
  | {
      action: 'list_clientes';
      connection?: InterBaseConnectionInput;
    }
  | {
      action: 'insert_cliente';
      connection?: InterBaseConnectionInput;
      cliente?: {
        codigo: number;
        nome: string;
        cidade: string;
      };
    };

function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;

  const forwardedHost = req.headers['x-forwarded-host'];
  const hostHeader = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || req.headers.host;
  if (!hostHeader) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === hostHeader.toLowerCase();
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/interbase', (_req: Request, res: Response) => {
    const defaults = getServerInterBaseDefaults();
    res.json({
      ok: true,
      ...defaults,
    });
  });

  app.post('/api/interbase', async (req: Request, res: Response) => {
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ ok: false, error: 'Origem da requisição não permitida.' });
      return;
    }

    const body = req.body as InterBaseActionBody | undefined;
    if (!body || typeof body !== 'object' || typeof body.action !== 'string') {
      res.status(400).json({ ok: false, error: 'Ação InterBase inválida.' });
      return;
    }

    const connection = body.connection ?? {};

    try {
      switch (body.action) {
        case 'test': {
          const result = await testInterBaseConnection(connection);
          res.json({ ok: true, ...result });
          return;
        }
        case 'ensure_table': {
          const result = await ensureClientesTable(connection);
          res.json({ ok: true, ...result });
          return;
        }
        case 'list_clientes': {
          const rows = await listClientes(connection);
          res.json({ ok: true, rows });
          return;
        }
        case 'insert_cliente': {
          if (!body.cliente || typeof body.cliente !== 'object') {
            res.status(400).json({ ok: false, error: 'Dados do cliente não informados.' });
            return;
          }
          const result = await insertCliente(connection, body.cliente);
          res.json({ ok: true, ...result });
          return;
        }
        default:
          res.status(400).json({ ok: false, error: 'Operação não suportada.' });
      }
    } catch (err) {
      const status = err instanceof InterBaseValidationError ? 400 : 500;
      const message = formatInterBaseError(err, connection.database);
      res.status(status).json({ ok: false, error: message });
    }
  });

  app.post('/api/delphi-ai', async (req: Request, res: Response) => {
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ ok: false, error: 'Origem da requisição não permitida.' });
      return;
    }

    const body = req.body as
      | {
          messages?: DelphiAiMessage[];
          context?: DelphiAiContext;
          projectSnapshot?: Parameters<typeof askDelphi7Expert>[2] extends infer O
            ? O extends { projectSnapshot?: infer P }
              ? P
              : never
            : never;
          allowFormControl?: boolean;
        }
      | undefined;

    if (!body || !Array.isArray(body.messages)) {
      res.status(400).json({ ok: false, error: 'Histórico de mensagens inválido.' });
      return;
    }

    try {
      const result = await askDelphi7Expert(body.messages, body.context, {
        projectSnapshot: body.projectSnapshot,
        allowFormControl: body.allowFormControl,
      });
      res.json({ ok: true, answer: result.answer, actions: result.actions });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Erro ao consultar especialista Delphi 7.';
      const lower = rawMessage.toLowerCase();
      if (lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
        res.status(403).json({
          ok: false,
          error: 'Chave Gemini API inválida ou sem permissão. Verifique Settings > Secrets.',
        });
        return;
      }
      if (lower.includes('resource_exhausted') || lower.includes('429')) {
        res.status(429).json({
          ok: false,
          error: 'Limite de requisições atingido no momento. Aguarde alguns instantes e tente novamente.',
        });
        return;
      }
      res.status(500).json({ ok: false, error: rawMessage });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Delphi 7 REA Studio listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
