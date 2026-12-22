import { describe, expect, it } from "vitest";

import { PUT } from "@/app/api/courses/[courseId]/chapters/[chapterId]/progress/route";
import { db } from "@/lib/db";

import { createChapter, createCourse, jsonRequest, newUserId, signInAs } from "./helpers";

const setProgress = (courseId: string, chapterId: string, isCompleted: unknown = true) =>
  PUT(jsonRequest("PUT", { isCompleted }), {
    params: Promise.resolve({ courseId, chapterId }),
  });

const signInNewUser = () => {
  const userId = newUserId();
  signInAs(userId);
  return userId;
};

describe("chapter progress", () => {
  it("lets a buyer complete a chapter and undo it", async () => {
    const userId = signInNewUser();
    const course = await createCourse();
    const chapter = await createChapter(course.id);
    await db.purchase.create({ data: { userId, courseId: course.id } });

    expect((await setProgress(course.id, chapter.id)).status).toBe(200);
    expect((await setProgress(course.id, chapter.id, false)).status).toBe(200);
    const rows = await db.userProgress.findMany({ where: { userId } });
    expect(rows.map((row) => row.isCompleted)).toEqual([false]);
  });

  it("lets anyone signed in complete a free chapter", async () => {
    signInNewUser();
    const course = await createCourse();
    const chapter = await createChapter(course.id, { isFree: true });

    expect((await setProgress(course.id, chapter.id)).status).toBe(200);
  });

  it("refuses a paid chapter without a purchase", async () => {
    const userId = signInNewUser();
    const course = await createCourse();
    const chapter = await createChapter(course.id);

    expect((await setProgress(course.id, chapter.id)).status).toBe(403);
    expect(await db.userProgress.count({ where: { userId } })).toBe(0);
  });

  it("refuses a chapter reached through another course the user bought", async () => {
    const userId = signInNewUser();
    const bought = await createCourse();
    await db.purchase.create({ data: { userId, courseId: bought.id } });
    const other = await createCourse();
    const chapter = await createChapter(other.id);

    expect((await setProgress(bought.id, chapter.id)).status).toBe(404);
  });

  it("refuses an unpublished chapter", async () => {
    signInNewUser();
    const course = await createCourse();
    const chapter = await createChapter(course.id, { isFree: true, isPublished: false });

    expect((await setProgress(course.id, chapter.id)).status).toBe(404);
  });

  it("refuses a value that is not true or false", async () => {
    signInNewUser();
    const course = await createCourse();
    const chapter = await createChapter(course.id, { isFree: true });

    expect((await setProgress(course.id, chapter.id, "yes")).status).toBe(400);
  });

  it("refuses a visitor", async () => {
    signInAs(null);
    expect((await setProgress("any", "any")).status).toBe(401);
  });
});
