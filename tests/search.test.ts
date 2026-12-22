import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";

import SearchPage from "@/app/(dashboard)/(routes)/search/page";
import { CoursesList } from "@/components/courses-list";
import { db } from "@/lib/db";

import { createCourse, findElement, newUserId, signInAs } from "./helpers";

const search = async (params: Record<string, string | string[]>) => {
  const page = await SearchPage({ searchParams: Promise.resolve(params) } as any);
  const items = findElement(page, CoursesList)!.props.items as { title: string }[];
  return items.map((item) => item.title);
};

describe("course search", () => {
  const tag = randomUUID();
  const react = `React ${tag}`;
  const music = `Music ${tag}`;

  beforeEach(() => signInAs(newUserId()));

  it("filters by title, ignoring case", async () => {
    await createCourse({ title: react });
    await createCourse({ title: music });

    expect(await search({ title: `react ${tag}` })).toEqual([react]);
  });

  it("filters by category", async () => {
    const category = await db.category.create({ data: { name: randomUUID() } });
    const title = `In category ${randomUUID()}`;
    await createCourse({ title, categoryId: category.id });
    await createCourse({ title: `Elsewhere ${randomUUID()}` });

    expect(await search({ categoryId: category.id })).toEqual([title]);
  });

  it("lists published courses, and only those, without a filter", async () => {
    const shown = `Shown ${randomUUID()}`;
    const hidden = `Hidden ${randomUUID()}`;
    await createCourse({ title: shown });
    await createCourse({ title: hidden, isPublished: false });

    const titles = await search({});
    expect(titles).toContain(shown);
    expect(titles).not.toContain(hidden);
  });

  it("ignores a repeated parameter instead of failing", async () => {
    const title = `Repeated ${randomUUID()}`;
    await createCourse({ title });

    expect(await search({ title: ["a", "b"] })).toContain(title);
  });
});
