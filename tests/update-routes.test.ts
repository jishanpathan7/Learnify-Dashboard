import { beforeEach, describe, expect, it, vi } from "vitest";

import { PATCH as patchChapter } from "@/app/api/courses/[courseId]/chapters/[chapterId]/route";
import { PATCH as patchCourse } from "@/app/api/courses/[courseId]/route";
import { db } from "@/lib/db";

import { CREATOR, createChapter, createCourse, jsonRequest, newUserId, signInAs } from "./helpers";

vi.mock("@mux/mux-node", () => ({
  default: class {
    Video = {
      Assets: {
        create: async () => ({ id: "asset_1", playback_ids: [{ id: "playback_1" }] }),
        del: async () => undefined,
      },
    };
  },
}));

beforeEach(() => signInAs(CREATOR));

describe("PATCH course", () => {
  const patch = (courseId: string, body: unknown) =>
    patchCourse(jsonRequest("PATCH", body), { params: Promise.resolve({ courseId }) });

  it("saves every field the creator forms send", async () => {
    const course = await createCourse();
    const category = await db.category.create({ data: { name: newUserId() } });
    const fields = {
      title: "New title",
      description: "About",
      imageUrl: "https://utfs.io/f/x",
      price: 0,
      categoryId: category.id,
    };

    for (const [key, value] of Object.entries(fields)) {
      expect((await patch(course.id, { [key]: value })).status).toBe(200);
    }
    expect(await db.course.findUnique({ where: { id: course.id } })).toMatchObject(fields);
  });

  it.each([
    ["isPublished", { isPublished: true }],
    ["userId", { userId: "someone_else" }],
    ["a mix of allowed and other fields", { title: "x", isPublished: true }],
    ["an empty title", { title: "" }],
    ["a negative price", { price: -1 }],
  ])("refuses %s", async (_name, body) => {
    const course = await createCourse({ isPublished: false });

    expect((await patch(course.id, body)).status).toBe(400);
    expect(await db.course.findUnique({ where: { id: course.id } })).toEqual(course);
  });

  it("refuses someone who is not a creator", async () => {
    const course = await createCourse();
    signInAs(newUserId());

    expect((await patch(course.id, { title: "x" })).status).toBe(401);
  });
});

describe("PATCH chapter", () => {
  const patch = (courseId: string, chapterId: string, body: unknown) =>
    patchChapter(jsonRequest("PATCH", body), {
      params: Promise.resolve({ courseId, chapterId }),
    });

  it("saves every field the creator forms send", async () => {
    const course = await createCourse();
    const chapter = await createChapter(course.id);
    const fields = {
      title: "New title",
      description: "<p>About</p>",
      isFree: true,
      videoUrl: "https://utfs.io/f/video",
    };

    for (const [key, value] of Object.entries(fields)) {
      expect((await patch(course.id, chapter.id, { [key]: value })).status).toBe(200);
    }
    expect(
      await db.chapter.findUnique({ where: { id: chapter.id }, include: { muxData: true } })
    ).toMatchObject({ ...fields, muxData: { assetId: "asset_1", playbackId: "playback_1" } });
  });

  it.each([
    ["isPublished", { isPublished: true }],
    ["courseId", { courseId: "other" }],
    ["position", { position: 9 }],
  ])("refuses %s", async (_name, body) => {
    const course = await createCourse();
    const chapter = await createChapter(course.id, { isPublished: false });

    expect((await patch(course.id, chapter.id, body)).status).toBe(400);
    expect(await db.chapter.findUnique({ where: { id: chapter.id } })).toEqual(chapter);
  });
});
