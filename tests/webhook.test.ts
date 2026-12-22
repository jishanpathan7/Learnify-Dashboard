import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/webhook/route";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";

import { createCourse, newUserId } from "./helpers";

let signature = "";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "Stripe-Signature": signature }),
}));

const send = (metadata: Record<string, string>, secret = "whsec_dummy") => {
  const payload = JSON.stringify({
    id: `evt_${randomUUID()}`,
    object: "event",
    type: "checkout.session.completed",
    data: { object: { object: "checkout.session", metadata } },
  });
  signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return POST(new Request("http://localhost/api/webhook", { method: "POST", body: payload }));
};

describe("Stripe webhook", () => {
  it("records one purchase, even when Stripe repeats the event", async () => {
    const course = await createCourse();
    const metadata = { userId: newUserId(), courseId: course.id };

    expect((await send(metadata)).status).toBe(200);
    expect((await send(metadata)).status).toBe(200);
    expect(await db.purchase.count({ where: metadata })).toBe(1);
  });

  it("rejects a bad signature", async () => {
    const course = await createCourse();
    const metadata = { userId: newUserId(), courseId: course.id };

    expect((await send(metadata, "whsec_other")).status).toBe(400);
    expect(await db.purchase.count({ where: metadata })).toBe(0);
  });

  it("rejects an event without metadata", async () => {
    expect((await send({})).status).toBe(400);
  });
});
