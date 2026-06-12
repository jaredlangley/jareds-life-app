import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function refreshAccessToken(userId: string, refreshToken: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const data = await response.json();

  if (!response.ok) throw new Error(data.error || "Failed to refresh token");

  await supabaseAdmin
    .from("google_calendar_tokens")
    .update({
      access_token: data.access_token,
      expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  return data.access_token;
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const {
    userId,
    eventId,
    title,
    description,
    date,
    startTime,
    endTime,
    category,
    googleCalendarEventId,
  } = body;

  if (!userId || !eventId || !title || !date || !startTime || !endTime) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const allowedCategories = ["Work", "Church", "Rehearsal", "Meeting", "Youth"];

  if (!allowedCategories.includes(category)) {
    return NextResponse.json({ skipped: true });
  }

  const { data: tokenRow, error: tokenError } = await supabaseAdmin
    .from("google_calendar_tokens")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (tokenError || !tokenRow) {
    return NextResponse.json(
      { error: "Google Calendar not connected" },
      { status: 401 }
    );
  }

  let accessToken = tokenRow.access_token;

  if (new Date(tokenRow.expires_at).getTime() < Date.now()) {
    accessToken = await refreshAccessToken(userId, tokenRow.refresh_token);
  }

  const calendarEvent = {
    summary: title,
    description: description || "",
    start: {
      dateTime: `${date}T${startTime}:00`,
      timeZone: "Africa/Johannesburg",
    },
    end: {
      dateTime: `${date}T${endTime}:00`,
      timeZone: "Africa/Johannesburg",
    },
  };

  const url = googleCalendarEventId
    ? `https://www.googleapis.com/calendar/v3/calendars/primary/events/${googleCalendarEventId}`
    : "https://www.googleapis.com/calendar/v3/calendars/primary/events";

  const response = await fetch(url, {
    method: googleCalendarEventId ? "PATCH" : "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(calendarEvent),
  });

  const googleEvent = await response.json();

  if (!response.ok) {
    console.error(googleEvent);
    return NextResponse.json(googleEvent, { status: 500 });
  }

  await supabaseAdmin
    .from("events")
    .update({
      google_calendar_event_id: googleEvent.id,
      synced_to_google: true,
    })
    .eq("id", eventId)
    .eq("user_id", userId);

  return NextResponse.json({ success: true, googleEventId: googleEvent.id });
}