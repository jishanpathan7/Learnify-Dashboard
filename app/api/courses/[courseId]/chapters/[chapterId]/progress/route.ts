import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { progressUpdateSchema } from "@/lib/validations";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ courseId: string; chapterId: string }> }
) {
  try {
    const { userId } = await auth();
    const body = progressUpdateSchema.safeParse(await req.json());

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    } 

    if (!body.success) {
      return new NextResponse("Invalid fields", { status: 400 });
    }

    const { isCompleted } = body.data;
    const { courseId, chapterId } = await params;

    const chapter = await db.chapter.findUnique({
      where: {
        id: chapterId,
        courseId: courseId,
        isPublished: true,
      }
    });

    if (!chapter) {
      return new NextResponse("Not found", { status: 404 });
    }

    if (!chapter.isFree) {
      const purchase = await db.purchase.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          }
        }
      });

      if (!purchase) {
        return new NextResponse("Forbidden", { status: 403 });
      }
    }

    const userProgress = await db.userProgress.upsert({
      where: {
        userId_chapterId: {
          userId,
          chapterId: chapterId,
        }
      },
      update: {
        isCompleted
      },
      create: {
        userId,
        chapterId: chapterId,
        isCompleted,
      }
    })

    return NextResponse.json(userProgress);
  } catch (error) {
    console.log("[CHAPTER_ID_PROGRESS]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}