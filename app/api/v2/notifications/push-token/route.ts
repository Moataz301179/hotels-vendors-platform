import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

const RegisterSchema = z.object({ token: z.string().min(1), platform: z.enum(["ios", "android", "web"]) });

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = RegisterSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  await prisma.pushToken.upsert({
    where: { userId_platform: { userId: actor.id, platform: body.data.platform } },
    create: { userId: actor.id, tenantId: actor.tenantId, token: body.data.token, platform: body.data.platform },
    update: { token: body.data.token },
  });
  return NextResponse.json({ registered: true });
}

export async function DELETE(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const platform = new URL(request.url).searchParams.get("platform");
  if (!platform) return NextResponse.json({ error: "PLATFORM_REQUIRED" }, { status: 400 });
  await prisma.pushToken.deleteMany({ where: { userId: actor.id, platform } });
  return NextResponse.json({ deleted: true });
}
