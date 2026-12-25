import { describe, expect, it } from 'vitest';
import { schemas } from './lib/validate.js';

const ok = (schema: keyof typeof schemas, body: unknown) => schemas[schema].safeParse(body).success;

describe('request body schemas', () => {
  it('accepts what the Chef app and the storefront send', () => {
    // Storefront: `id` and extra fields, no invoice.
    expect(
      ok('order', {
        items: [{ id: 'p1', name: 'Сүү', quantity: 2, price: 3800 }],
        totalAmount: 7600,
        deliveryAddress: 'Сүхбаатар, 1-р хороо',
        paymentMethod: 'card',
      })
    ).toBe(true);
    // Chef app: `productId`, JSON drops undefined fields.
    expect(ok('order', { items: [{ productId: 'x', quantity: 1 }], invoiceId: 'inv-1' })).toBe(
      true
    );
    expect(ok('post', { caption: 'x', imageUrl: null, authorAvatar: '' })).toBe(true);
    expect(
      ok('subscription', {
        subscription: {
          endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
          expirationTime: null,
          keys: { p256dh: 'a', auth: 'b' },
        },
      })
    ).toBe(true);
  });

  it('leaves an empty basket to the route, which has its own error code', () => {
    expect(ok('order', { items: [] })).toBe(true);
    expect(ok('order', {})).toBe(true);
  });

  it('refuses wrong types and oversized values', () => {
    expect(ok('order', { items: [{ id: 'x', quantity: {} }] })).toBe(false);
    expect(ok('order', { items: Array.from({ length: 201 }, () => ({ quantity: 1 })) })).toBe(
      false
    );
    expect(ok('chat', { message: 'x'.repeat(4001) })).toBe(false);
    expect(ok('receipt', { mimeType: 'text/html' })).toBe(false);
    expect(ok('post', { imageUrl: 'javascript:alert(1)' })).toBe(false);
  });

  it('refuses a push endpoint that is not a public https address', () => {
    for (const endpoint of [
      'http://push.example.com/x',
      'https://127.0.0.1/x',
      'https://[::1]/x',
    ]) {
      expect(ok('subscription', { subscription: { endpoint } })).toBe(false);
    }
  });
});
