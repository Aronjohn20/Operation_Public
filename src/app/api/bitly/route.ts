import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const longUrl = typeof body?.longUrl === "string" ? body.longUrl.trim() : "";
    const eventName = typeof body?.eventName === "string" ? body.eventName.trim() : "event";

    if (!longUrl || (!longUrl.startsWith("https://") && !longUrl.startsWith("http://"))) {
      return NextResponse.json(
        { success: false, error: "A valid registration form URL is required." },
        { status: 400 }
      );
    }

    const bitlyToken = process.env.BITLY_ACCESS_TOKEN?.trim();

    // Live Bitly v4 Shortener when BITLY_ACCESS_TOKEN is configured
    if (bitlyToken) {
      const bitlyRes = await fetch("https://api-ssl.bitly.com/v4/shorten", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bitlyToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ long_url: longUrl }),
      });

      const bitlyData = await bitlyRes.json();
      if (!bitlyRes.ok || !bitlyData?.link) {
        return NextResponse.json(
          {
            success: false,
            error: bitlyData?.description || bitlyData?.message || "Bitly API failed to shorten URL.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        bitlyUrl: bitlyData.link,
        mode: "live",
      });
    }

    // Sandbox Mode fallback when BITLY_ACCESS_TOKEN is not configured
    const slug = eventName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "event";
    return NextResponse.json({
      success: true,
      bitlyUrl: `https://bit.ly/csi-${slug}`,
      mode: "sandbox",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to generate Bitly link." },
      { status: 500 }
    );
  }
}

