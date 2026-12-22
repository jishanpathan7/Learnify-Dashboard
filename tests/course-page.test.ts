import { describe, expect, it } from "vitest";

import { getProgress } from "@/actions/get-progress";
import CourseIdPage from "@/app/(course)/courses/[courseId]/page";
import { db } from "@/lib/db";

import { createChapter, createCourse, newUserId } from "./helpers";

const redirectTarget = async (courseId: string) => {
  const error = await CourseIdPage({ params: Promise.resolve({ courseId }) }).then(
    () => null,
    (reason) => reason
  );
  // redirect() throws an error whose digest is "NEXT_REDIRECT;<type>;<url>;<status>;"
  return String(error?.digest ?? error).split(";")[2];
};

describe("course entry page", () => {
  it("opens the first published chapter", async () => {
    const course = await createCourse();
    await createChapter(course.id, { position: 1, isPublished: false });
    const second = await createChapter(course.id, { position: 2 });
    await createChapter(course.id, { position: 3 });

    expect(await redirectTarget(course.id)).toBe(
      `/courses/${course.id}/chapters/${second.id}`
    );
  });

  it("goes home when no chapter is published", async () => {
    const course = await createCourse();
    await createChapter(course.id, { isPublished: false });

    expect(await redirectTarget(course.id)).toBe("/");
  });

  it("goes home when the course does not exist", async () => {
    expect(await redirectTarget("missing")).toBe("/");
  });
});

describe("getProgress", () => {
  it("is 0 for a course without published chapters", async () => {
    const course = await createCourse();

    expect(await getProgress(newUserId(), course.id)).toBe(0);
  });

  it("counts only completed, published chapters", async () => {
    const userId = newUserId();
    const course = await createCourse();
    const done = await createChapter(course.id, { position: 1 });
    await createChapter(course.id, { position: 2 });
    const hidden = await createChapter(course.id, { position: 3, isPublished: false });
    await db.userProgress.createMany({
      data: [done, hidden].map(({ id }) => ({ userId, chapterId: id, isCompleted: true })),
    });

    expect(await getProgress(userId, course.id)).toBe(50);
  });
});
