import { randomUUID } from "node:crypto";
import { isValidElement, type ReactElement, type ReactNode } from "react";

import { db } from "@/lib/db";

declare global {
  var testUserId: string | null | undefined;
}

export const CREATOR = "creator_1";

export const signInAs = (userId: string | null) => {
  globalThis.testUserId = userId;
};

export const newUserId = () => `user_${randomUUID()}`;

export const jsonRequest = (method: string, body: unknown) =>
  new Request("http://localhost/api", { method, body: JSON.stringify(body) });

export const createCourse = (
  data: { title?: string; isPublished?: boolean; categoryId?: string } = {}
) =>
  db.course.create({
    data: { userId: CREATOR, title: "Course", isPublished: true, price: 100, ...data },
  });

export const createChapter = (
  courseId: string,
  data: { isPublished?: boolean; isFree?: boolean; position?: number } = {}
) =>
  db.chapter.create({
    data: { courseId, title: "Chapter", position: 1, isPublished: true, ...data },
  });

/** Finds the first element of a given component in a server component's output. */
export const findElement = (
  node: ReactNode,
  type: unknown
): ReactElement<any> | null => {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, type);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode }>(node)) return null;
  if (node.type === type) return node;
  return findElement(node.props.children, type);
};
