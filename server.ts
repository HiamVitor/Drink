import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_NAME = 'Hiam Vitor';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12h
const RATE_WINDOW_MS = 1000 * 60 * 5; // 5m
const MAX_ATTEMPTS = 10;

interface AdminSession {
  token: string;
  adminName: string;
  expiresAt: number;
}

interface StoredClaim {
  salt: string;
  hashHex: string;
}

const sessions = new Map<string, AdminSession>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
let claimedAdminHash: StoredClaim | null = null;

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getSource(): 'env' | 'claimed' | 'unset' {
  if (getEnvPasscode().length > 0) return 'env';
  if (claimedAdminHash) return 'claimed';
  return 'unset';
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasscode(passcode: string): StoredClaim {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hashHex };
}

function verifyClaimedPasscode(passcode: string, claim: StoredClaim): boolean {
  const derived = crypto.scryptSync(passcode, claim.salt, 64);
  const stored = Buffer.from(claim.hashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function verifyAdminPasscode(candidate: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return timingSafeCompareStrings(candidate, envPass);
  }
  if (claimedAdminHash) {
    return verifyClaimedPasscode(candidate, claimedAdminHash);
  }
  return false;
}

function issueSession(): AdminSession {
  const now = Date.now();
  for (const [k, v] of sessions.entries()) {
    if (v.expiresAt <= now) sessions.delete(k);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const session: AdminSession = {
    token,
    adminName: ADMIN_NAME,
    expiresAt: now + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return session;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

interface OrderItem {
  drinkId: string;
  drinkName: string;
  quantity: number;
  brand?: string;
}

interface DrinkOrder {
  id: string;
  guestName: string;
  drinkIds: string[];
  drinkNames: string[];
  items: OrderItem[];
  note: string;
  status: 'pendente' | 'pronto';
  read: boolean;
  createdAt: string;
}

type SoldOutMode = 'sinalizar' | 'esconder';

interface AvailabilityState {
  soldOutDrinkIds: string[];
  soldOutIngredientIds: string[];
  soldOutMode: SoldOutMode;
  updatedAt: string;
}

const orders: DrinkOrder[] = [];
const MAX_ORDERS = 200;
const orderAttempts = new Map<string, { count: number; resetAt: number }>();
const orderStreamClients = new Set<Response>();
const availabilityStreamClients = new Set<Response>();

const availability: AvailabilityState = {
  soldOutDrinkIds: [],
  soldOutIngredientIds: [],
  soldOutMode: 'sinalizar',
  updatedAt: new Date().toISOString(),
};

function sanitizeStringArray(input: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw.trim().slice(0, maxLen);
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

function formatOrderItemLabel(item: OrderItem): string {
  const qtyPrefix = item.quantity > 1 ? `${item.quantity}× ` : '';
  const brandSuffix = item.brand ? ` (${item.brand})` : '';
  return `${qtyPrefix}${item.drinkName}${brandSuffix}`;
}

function checkOrderRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = orderAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    orderAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= 25) return false;
  entry.count += 1;
  return true;
}

function requireAdminSession(req: Request, res: Response): AdminSession | null {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Acesso restrito ao administrador.' });
    return null;
  }
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) sessions.delete(token);
    res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
    return null;
  }
  return session;
}

function broadcastOrderEvent(eventName: string, payload: unknown): void {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of orderStreamClients) {
    try {
      client.write(message);
    } catch {
      orderStreamClients.delete(client);
    }
  }
}

function broadcastAvailability(): void {
  const message = `event: availability\ndata: ${JSON.stringify(availability)}\n\n`;
  for (const client of availabilityStreamClients) {
    try {
      client.write(message);
    } catch {
      availabilityStreamClients.delete(client);
    }
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const source = getSource();
    res.json({
      adminName: ADMIN_NAME,
      configured: source !== 'unset',
      source,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getSource() !== 'unset') {
      res.status(409).json({ error: 'A senha de administrador já foi configurada.' });
      return;
    }
    const raw = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (raw.length < 4 || raw.length > 64) {
      res.status(400).json({ error: 'Escolha uma senha com entre 4 e 64 caracteres.' });
      return;
    }
    claimedAdminHash = hashPasscode(raw);
    const session = issueSession();
    res.status(201).json({
      token: session.token,
      adminName: session.adminName,
      expiresAt: session.expiresAt,
      source: 'claimed',
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (!checkRateLimit(clientKey)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
      return;
    }
    if (getSource() === 'unset') {
      res.status(400).json({ error: 'Configure a senha de administrador primeiro.' });
      return;
    }
    const raw = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!raw || !verifyAdminPasscode(raw)) {
      res.status(401).json({ error: 'Senha incorreta.' });
      return;
    }
    loginAttempts.delete(clientKey);
    const session = issueSession();
    res.json({
      token: session.token,
      adminName: session.adminName,
      expiresAt: session.expiresAt,
    });
  });

  app.get('/api/admin/verify', (req: Request, res: Response) => {
    const session = requireAdminSession(req, res);
    if (!session) return;
    res.json({ valid: true, adminName: session.adminName, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Public availability endpoints (sold-out drinks & depleted ingredients)
  app.get('/api/menu/availability', (_req: Request, res: Response) => {
    res.json(availability);
  });

  app.get('/api/menu/availability/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    availabilityStreamClients.add(res);
    res.write(`event: availability\ndata: ${JSON.stringify(availability)}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        availabilityStreamClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      availabilityStreamClients.delete(res);
    });
  });

  app.patch('/api/admin/availability', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;
    let changed = false;

    if (Array.isArray(req.body?.soldOutDrinkIds)) {
      availability.soldOutDrinkIds = sanitizeStringArray(req.body.soldOutDrinkIds, 300, 80);
      changed = true;
    }
    if (Array.isArray(req.body?.soldOutIngredientIds)) {
      availability.soldOutIngredientIds = sanitizeStringArray(
        req.body.soldOutIngredientIds,
        200,
        80
      );
      changed = true;
    }
    if (req.body?.soldOutMode === 'sinalizar' || req.body?.soldOutMode === 'esconder') {
      availability.soldOutMode = req.body.soldOutMode;
      changed = true;
    }

    if (changed) {
      availability.updatedAt = new Date().toISOString();
      broadcastAvailability();
    }
    res.json(availability);
  });

  // Public guest endpoint: send drink choice order to administrator
  app.post('/api/orders', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (!checkOrderRateLimit(clientKey)) {
      res.status(429).json({ error: 'Muitos pedidos seguidos. Aguarde um instante.' });
      return;
    }

    const guestName =
      typeof req.body?.guestName === 'string' ? req.body.guestName.trim().slice(0, 60) : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 160) : '';

    const items: OrderItem[] = [];
    if (Array.isArray(req.body?.items) && req.body.items.length > 0) {
      for (const rawItem of req.body.items) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const drinkId =
          typeof rawItem.drinkId === 'string' ? rawItem.drinkId.trim().slice(0, 80) : '';
        const drinkName =
          typeof rawItem.drinkName === 'string' ? rawItem.drinkName.trim().slice(0, 100) : '';
        if (!drinkId || !drinkName) continue;
        const rawQty = Number(rawItem.quantity);
        const quantity = Number.isFinite(rawQty) ? Math.min(10, Math.max(1, Math.round(rawQty))) : 1;
        const rawBrand =
          typeof rawItem.brand === 'string' ? rawItem.brand.trim().slice(0, 48) : '';
        const item: OrderItem = rawBrand
          ? { drinkId, drinkName, quantity, brand: rawBrand }
          : { drinkId, drinkName, quantity };
        items.push(item);
        if (items.length >= 15) break;
      }
    } else {
      const rawIds = Array.isArray(req.body?.drinkIds) ? req.body.drinkIds : [];
      const rawNames = Array.isArray(req.body?.drinkNames) ? req.body.drinkNames : [];
      const drinkIds = rawIds
        .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x: string) => x.trim().slice(0, 80))
        .slice(0, 15);
      const drinkNames = rawNames
        .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x: string) => x.trim().slice(0, 100))
        .slice(0, 15);
      for (let i = 0; i < Math.min(drinkIds.length, drinkNames.length); i += 1) {
        items.push({ drinkId: drinkIds[i], drinkName: drinkNames[i], quantity: 1 });
      }
    }

    if (!guestName) {
      res.status(400).json({ error: 'Informe seu nome.' });
      return;
    }
    if (items.length === 0) {
      res.status(400).json({ error: 'Escolha pelo menos 1 drink.' });
      return;
    }

    const soldOutSet = new Set(availability.soldOutDrinkIds);
    const unavailableItem = items.find((item) => soldOutSet.has(item.drinkId));
    if (unavailableItem) {
      res.status(409).json({
        error: `Desculpe, ${unavailableItem.drinkName} está esgotado no momento. Remova do pedido e tente novamente.`,
        soldOutDrinkId: unavailableItem.drinkId,
      });
      return;
    }

    const drinkIds = items.map((i) => i.drinkId);
    const drinkNames = items.map(formatOrderItemLabel);

    const order: DrinkOrder = {
      id: `ped-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
      guestName,
      drinkIds,
      drinkNames,
      items,
      note,
      status: 'pendente',
      read: false,
      createdAt: new Date().toISOString(),
    };

    orders.unshift(order);
    if (orders.length > MAX_ORDERS) orders.length = MAX_ORDERS;
    broadcastOrderEvent('new-order', order);

    const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
    res.status(201).json({
      id: order.id,
      createdAt: order.createdAt,
      drinkCount: totalUnits,
    });
  });

  // Admin-only order routes
  app.get('/api/admin/orders', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;
    res.json({ orders });
  });

  app.get('/api/admin/orders/stream', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    orderStreamClients.add(res);
    res.write(`event: connected\ndata: ${JSON.stringify({ count: orders.length })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        orderStreamClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      orderStreamClients.delete(res);
    });
  });

  app.patch('/api/admin/orders/:id', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    if (typeof req.body?.read === 'boolean') {
      order.read = req.body.read;
    }
    if (req.body?.status === 'pendente' || req.body?.status === 'pronto') {
      order.status = req.body.status;
      if (req.body.status === 'pronto') order.read = true;
    }
    broadcastOrderEvent('update-order', order);
    res.json({ order });
  });

  app.post('/api/admin/orders/mark-all-read', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;
    for (const o of orders) o.read = true;
    broadcastOrderEvent('orders-sync', { orders });
    res.json({ ok: true });
  });

  app.delete('/api/admin/orders/:id', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;
    const idx = orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    const [removed] = orders.splice(idx, 1);
    broadcastOrderEvent('delete-order', { id: removed.id });
    res.json({ ok: true });
  });

  app.delete('/api/admin/orders', (req: Request, res: Response) => {
    if (!requireAdminSession(req, res)) return;
    for (let i = orders.length - 1; i >= 0; i -= 1) {
      if (orders[i].status === 'pronto') orders.splice(i, 1);
    }
    broadcastOrderEvent('orders-sync', { orders });
    res.json({ orders });
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Rota não encontrada.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    // Prevent Vite 8's injected /@vite/client from opening a failing WebSocket to port 24678
    // when HMR is disabled in middleware mode.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Drinks server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
