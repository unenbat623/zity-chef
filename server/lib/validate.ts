import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

/**
 * Shape checks for request bodies: types and sizes only.
 *
 * What a value *means* (an empty basket, a price out of range, a stale cart) is
 * still decided by the route, with the error code its clients already handle.
 * Unknown fields pass, because the storefront sends some this API ignores.
 */
const text = (max: number) => z.string().max(max).nullish();
const numeric = z.union([z.number(), z.string().max(40)]).nullish();
const id = z.union([z.number(), z.string().max(200)]).nullish();
const lines = z
  .array(z.looseObject({ quantity: numeric }))
  .max(200)
  .nullish();
/** What the client can produce: an uploaded file, or an inline preview. */
const imageUrl = z
  .string()
  .regex(/^(https?:\/\/|data:image\/|\/|$)/)
  .nullish();

export const schemas = {
  inventoryItem: z.looseObject({
    id,
    name: z.union([z.string(), z.number()]).nullish(),
    nameEn: text(200),
    emoji: text(32),
    category: text(60),
    unit: text(20),
  }),
  order: z.looseObject({
    items: lines,
    totalAmount: numeric,
    deliveryAddress: text(500),
    paymentMethod: text(30),
    invoiceId: id,
    redeemPoints: numeric,
    deliveryMode: text(20),
    couponCode: text(60),
  }),
  checkout: z.looseObject({ items: lines, deliveryMode: text(20), couponCode: text(60) }),
  invoice: z.looseObject({
    amount: numeric,
    description: text(200),
    orderRef: text(80),
    plan: text(20),
    months: numeric,
  }),
  invoiceCheck: z.looseObject({ invoiceId: id }),
  points: z.looseObject({ orderId: id, chefOrderRef: id, amount: numeric }),
  post: z.looseObject({ imageUrl, authorName: text(120), authorAvatar: text(2048) }),
  comment: z.looseObject({ authorName: text(120) }),
  like: z.looseObject({ liked: z.boolean().nullish() }),
  follow: z.looseObject({ follow: z.boolean().nullish() }),
  story: z.looseObject({
    imageUrl,
    caption: text(2000),
    sticker: text(200),
    authorName: text(120),
    authorAvatar: text(2048),
  }),
  // The server posts to this address, so it has to be a public push service.
  subscription: z.looseObject({
    subscription: z
      .looseObject({
        endpoint: z
          .url({ protocol: /^https$/, hostname: z.regexes.domain })
          .max(2048)
          .optional(),
        keys: z.looseObject({ p256dh: z.string().max(200), auth: z.string().max(100) }).optional(),
      })
      .nullish(),
  }),
  pushTest: z.looseObject({ title: text(100), body: text(500) }),
  chat: z.looseObject({
    message: z.string().max(4000).nullish(),
    inventoryContext: z.string().max(20_000).optional(),
    lang: z.string().max(10).optional(),
  }),
  receipt: z.looseObject({
    mimeType: z
      .string()
      .regex(/^image\/(jpeg|png|webp|heic|heif|gif)$/)
      .optional(),
  }),
  orderStatus: z.looseObject({ status: text(20) }),
  odooOrder: z.looseObject({
    lines,
    items: lines,
    partner: z.looseObject({}).nullish(),
    delivery: z.looseObject({}).nullish(),
  }),
};

export function validateBody(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (result.success) return next();
    return res
      .status(400)
      .json({ error: 'INVALID_BODY', field: result.error.issues[0]?.path.join('.') ?? '' });
  };
}
