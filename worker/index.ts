import { httpServerHandler } from 'cloudflare:node';
import { env, waitUntil } from 'cloudflare:workers';
import { createApp } from '../server/app.js';
import { platform } from '../server/lib/platform.js';
import { isOdooConfigured, reconcileOdooOrders } from '../server/routes/odoo.js';

// Cloudflare entry: the same Express app the Node server and the Vercel
// function use. Static files are served by the assets binding (wrangler.jsonc),
// so only /api/* reaches this code.
const PORT = 3002;

platform.isWorker = true;
platform.waitUntil = waitUntil;
platform.limiters = {
  general: env.LIMIT_GENERAL,
  write: env.LIMIT_WRITE,
  ai: env.LIMIT_AI,
  'payments-create': env.LIMIT_PAYMENTS_CREATE,
  payments: env.LIMIT_PAYMENTS,
};

createApp().listen(PORT);
const node = httpServerHandler({ port: PORT });

export default {
  fetch(request, bindings, ctx) {
    // Cloudflare appends to whatever X-Forwarded-For the caller sent. The app
    // rate-limits by this address, so only the verified one may get through.
    const headers = new Headers(request.headers);
    headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') ?? '127.0.0.1');
    return node.fetch!(new Request(request, { headers }) as typeof request, bindings, ctx);
  },

  // The hourly Odoo reconciliation server/index.ts runs on a timer.
  async scheduled() {
    if (!isOdooConfigured || process.env.ODOO_RECONCILE_INTERVAL_MINUTES === '0') return;
    const summary = await reconcileOdooOrders();
    console.log(`[Odoo reconcile] ${summary.message}`);
  },
} satisfies ExportedHandler<Cloudflare.Env>;
