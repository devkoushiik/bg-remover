import { NextRequest } from "next/server";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "[::1]" ||
    lower.endsWith(".local")
  ) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (!ipv4Match) return false;

  const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
  return (
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/**
 * Proxies a remote public image URL to bypass browser CORS restrictions
 * when users paste an image link into the uploader.
 */
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return Response.json({ error: "Missing url parameter." }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return Response.json({ error: "Invalid image URL." }, { status: 400 });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return Response.json({ error: "Only http and https URLs are supported." }, { status: 400 });
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return Response.json({ error: "Private or local network URLs are not allowed." }, { status: 400 });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: {
        Accept: "image/*,*/*;q=0.8",
        "User-Agent": "remove-bg-studio/1.0",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!upstream.ok) {
      return Response.json(
        { error: `Failed to fetch image (HTTP ${upstream.status}).` },
        { status: 502 },
      );
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return Response.json(
        { error: "The provided URL does not point to an image." },
        { status: 415 },
      );
    }

    const contentLength = Number(upstream.headers.get("content-length") ?? "0");
    if (contentLength > MAX_IMAGE_BYTES) {
      return Response.json(
        { error: "Image exceeds the 15 MB size limit." },
        { status: 413 },
      );
    }

    const bytes = await upstream.arrayBuffer();
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      return Response.json(
        { error: "Image exceeds the 15 MB size limit." },
        { status: 413 },
      );
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return Response.json(
      { error: "Could not download the image from that URL." },
      { status: 502 },
    );
  }
}
