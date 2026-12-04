import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionToken, verifySession, createSession, revokeToken } from "@/lib/session";
import { apiRoute, success, error, audit } from "@/lib/api-utils";
import { createHash, randomBytes } from "crypto";
import { z } from "zod";

const RefreshSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generateRefreshToken(): string {
  return randomBytes(40).toString("hex");
}

export const POST = apiRoute(async (request: NextRequest) => {
  // Accept refresh token from body (mobile) or session cookie (web)
  let token = await getSessionToken();

  if (!token) {
    const body = await request.json().catch(() => ({}));
    const data = RefreshSchema.safeParse(body);
    if (data.success && data.data.refreshToken) {
      // Mobile: look up refresh token by hash
      const refreshHash = hashRefreshToken(data.data.refreshToken);
      const stored = await prisma.refreshToken.findFirst({
        where: { tokenHash: refreshHash, revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
      });
      if (!stored) {
        return error("Invalid or expired refresh token", 401);
      }
      token = stored.tokenHash; // Use as identifier for the session
      // We still need the user — look up via refresh token family
      const user = await prisma.user.findUnique({ where: { id: stored.userId } });
      if (!user || user.status !== "ACTIVE") {
        return error("User not found or inactive", 401);
      }

      // Revoke old refresh token
      await prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date(), replacedBy: "rotated" },
      });

      // Create new refresh token in same family
      const family = stored.family;
      const newRefreshTokenValue = generateRefreshToken();
      const newRefreshTokenHash = hashRefreshToken(newRefreshTokenValue);

      await prisma.refreshToken.create({
        data: {
          tokenHash: newRefreshTokenHash,
          family,
          userId: user.id,
          tenantId: user.tenantId || user.hotelId || "legacy",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          ipAddress: request.headers.get("x-forwarded-for") || null,
          userAgent: request.headers.get("user-agent"),
        },
      });

      const newToken = await createSession(user.id, user.platformRole, user.tenantId || user.hotelId || "legacy");

      await audit({
        entityType: "USER",
        entityId: user.id,
        action: "REFRESH_TOKEN",
        tenantId: user.tenantId || user.hotelId || "legacy",
        actorId: user.id,
        actorRole: user.platformRole,
        ipAddress: request.headers.get("x-forwarded-for") || null,
        userAgent: request.headers.get("user-agent"),
      });

      return success({
        accessToken: newToken,
        refreshToken: newRefreshTokenValue,
        user: { id: user.id, email: user.email, name: user.name, role: user.role, platformRole: user.platformRole },
      });
    }

    return error("Unauthorized", 401);
  }

  // Web path: session cookie auth
  const session = await verifySession(token);
  if (!session) {
    return error("Invalid or expired session", 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });

  if (!user || user.status !== "ACTIVE") {
    return error("User not found or inactive", 401);
  }

  await revokeToken(token);

  const newToken = await createSession(user.id, user.platformRole, user.tenantId || user.hotelId || "legacy");

  // Refresh Token Rotation (web path)
  const existingRefreshToken = await prisma.refreshToken.findFirst({
    where: {
      userId: user.id,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existingRefreshToken) {
    if (existingRefreshToken.replacedBy) {
      await prisma.refreshToken.updateMany({
        where: { family: existingRefreshToken.family },
        data: { revokedAt: new Date() },
      });
      await audit({
        entityType: "USER",
        entityId: user.id,
        action: "REFRESH_TOKEN_REUSE_DETECTED",
        tenantId: user.tenantId || user.hotelId || "legacy",
        actorId: user.id,
        actorRole: user.platformRole,
        ipAddress: request.headers.get("x-forwarded-for") || null,
        userAgent: request.headers.get("user-agent"),
      });
      return error("Session expired. Please log in again.", 401);
    }

    const family = existingRefreshToken.family;
    const newRefreshTokenValue = generateRefreshToken();
    const newRefreshTokenHash = hashRefreshToken(newRefreshTokenValue);

    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: existingRefreshToken.id },
        data: { revokedAt: new Date(), replacedBy: "rotated" },
      }),
      prisma.refreshToken.create({
        data: {
          tokenHash: newRefreshTokenHash,
          family,
          userId: user.id,
          tenantId: user.tenantId || user.hotelId || "legacy",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          ipAddress: request.headers.get("x-forwarded-for") || null,
          userAgent: request.headers.get("user-agent"),
        },
      }),
    ]);

    return success({
      accessToken: newToken,
      refreshToken: newRefreshTokenValue,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, platformRole: user.platformRole },
    });
  }

  // First refresh for web — create family
  const family = `fam_${randomBytes(16).toString("hex")}`;
  const newRefreshTokenValue = generateRefreshToken();
  const newRefreshTokenHash = hashRefreshToken(newRefreshTokenValue);

  await prisma.refreshToken.create({
    data: {
      tokenHash: newRefreshTokenHash,
      family,
      userId: user.id,
      tenantId: user.tenantId || user.hotelId || "legacy",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress: request.headers.get("x-forwarded-for") || null,
      userAgent: request.headers.get("user-agent"),
    },
  });

  await audit({
    entityType: "USER",
    entityId: user.id,
    action: "REFRESH_TOKEN",
    tenantId: user.tenantId || user.hotelId || "legacy",
    actorId: user.id,
    actorRole: user.platformRole,
    ipAddress: request.headers.get("x-forwarded-for") || null,
    userAgent: request.headers.get("user-agent"),
  });

  return success({
    accessToken: newToken,
    refreshToken: newRefreshTokenValue,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, platformRole: user.platformRole },
  });
});
