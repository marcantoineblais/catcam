import { NextRequest, NextResponse } from "next/server";

import { SERVER_URL } from "@/app/config";
import { getToken } from "@/libs/jwt";
import { withAdminRole } from "@/libs/withAdmin";

const SEGMENT = /^[\w.-]+$/;

/**
 * Deletes a recording on Shinobi. Admin only.
 * Body: { src } where src is the video path returned by /api/videos
 * ("<authToken>/videos/<groupKey>/<monitorId>/<file>").
 */
export const POST = withAdminRole(async (request: NextRequest) => {
  try {
    const token = await getToken({ isServerAction: true });
    if (!token?.authToken || !token.groupKey) {
      return NextResponse.json(
        { ok: false, message: "unauthorized" },
        { status: 401 },
      );
    }

    const { src } = await request.json();
    const [authToken, videos, groupKey, monitorId, file, ...rest] =
      typeof src === "string" ? src.split("/") : [];

    const isValid =
      authToken === token.authToken &&
      videos === "videos" &&
      groupKey === token.groupKey &&
      rest.length === 0 &&
      [monitorId, file].every(
        (segment) => SEGMENT.test(segment ?? "") && segment !== "..",
      );

    if (!isValid) {
      return NextResponse.json(
        { ok: false, message: "invalidVideo" },
        { status: 400 },
      );
    }

    const url = new URL(
      `${token.authToken}/videos/${token.groupKey}/${monitorId}/${file}/delete`,
      SERVER_URL,
    );
    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error("Failed to delete video: " + response.statusText);
    }

    const data = await response.json();
    if (data.ok === false) {
      throw new Error("Failed to delete video: " + (data.msg ?? "unknown"));
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("[Delete Video] Error deleting video:", error);
    return NextResponse.json(
      { ok: false, message: "Delete failed" },
      { status: 500 },
    );
  }
});
