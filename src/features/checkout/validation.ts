import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

export const draftSchema = z.object({
  customerName: optionalText(120),
  phone: optionalText(32),
  fulfillmentMethod: z.enum(["DELIVERY", "PICKUP"]).nullable().optional(),
  township: optionalText(120),
  address: optionalText(1000),
  orderNotes: optionalText(500),
});

export const orderRequestSchema = z.object({
  idempotencyKey: z.string().trim().min(16).max(128),
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^\+?[0-9][0-9\s()\-]{6,30}$/),
  fulfillmentMethod: z.enum(["DELIVERY", "PICKUP"]),
  township: optionalText(120),
  address: optionalText(1000),
  orderNotes: optionalText(500),
  quote: z.object({
    items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(20), priceMmk: z.number().int().nonnegative() })).min(1).refine((items) => new Set(items.map((item) => item.productId)).size === items.length, "Duplicate product lines are not allowed"),
    subtotalMmk: z.number().int().nonnegative(),
    deliveryFeeMmk: z.number().int().nonnegative(),
    totalMmk: z.number().int().nonnegative(),
  }),
});

export type DraftInput = z.infer<typeof draftSchema>;
export type OrderRequestInput = z.infer<typeof orderRequestSchema>;
