import { NextResponse } from "next/server";
import { supabase } from "@/services/supabase";
import { messaging } from "@/services/firebaseAdmin";
import { sendSMS } from "@/services/sms";

type HelperRecord = { user_id: string };
type ContactRecord = { phone: string; name?: string };
type TokenRecord = { fcm_token: string };

const MAX_HELPERS = 5;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const userId = formData.get("userId") as string;
    const latitudeStr = formData.get("latitude") as string;
    const longitudeStr = formData.get("longitude") as string;
    const message = formData.get("message") as string | null;
    const audioFile = formData.get("audio") as File | null;

    const latitude = parseFloat(latitudeStr);
    const longitude = parseFloat(longitudeStr);

    if (!userId || isNaN(latitude) || isNaN(longitude)) {
      return NextResponse.json(
        { error: "Missing required fields: userId, latitude, longitude" },
        { status: 400 }
      );
    }

    // 1. Upload Optional Voice Note
    let audioUrl: string | null = null;
    if (audioFile && audioFile.size > 0) {
      const fileName = `emergency-${Date.now()}-${audioFile.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

      const { error: uploadError } = await supabase.storage
        .from("emergency-audio")
        .upload(fileName, audioFile, {
          contentType: audioFile.type || "audio/wav",
          upsert: false,
        });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from("emergency-audio")
          .getPublicUrl(fileName);
        audioUrl = urlData?.publicUrl || null;
      }
    }

    // 2. Persist Alert Record
    const { data: alertData, error: insertError } = await supabase
      .from("panic_alerts")
      .insert({
        user_id: userId,
        latitude,
        longitude,
        status: "active",
        message: message?.trim() || null,
        audio_url: audioUrl,
        recording_active: true,
        recording_started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError || !alertData) {
      throw new Error("Failed to create alert record");
    }

    // 3. Query Nearby Responders & Emergency Contacts in Parallel
    const [helpersRes, contactsRes] = await Promise.all([
      supabase.rpc("get_nearby_helpers", {
        panic_lat: latitude,
        panic_lng: longitude,
        max_helpers: MAX_HELPERS,
      }),
      supabase
        .from("emergency_contacts")
        .select("phone, name")
        .eq("user_id", userId),
    ]);

    const helpers = (helpersRes.data as HelperRecord[]) || [];
    const contacts = (contactsRes.data as ContactRecord[]) || [];

    const locationLink = `https://maps.google.com/?q=${latitude},${longitude}`;
    const alertSummary = message
      ? `EMERGENCY: ${message.substring(0, 80)}`
      : audioUrl
      ? "EMERGENCY: Voice note attached"
      : "EMERGENCY: SOS Triggered";

    // 4. Dispatch Notifications (FCM Push & SMS)
    const dispatchPromises = [];

    // Dispatch Push to Responders
    if (helpers.length > 0) {
      const helperIds = helpers.map((h) => h.user_id);
      dispatchPromises.push(
        supabase
          .from("notification_tokens")
          .select("fcm_token")
          .in("user_id", helperIds)
          .then(({ data: tokensData }) => {
            const tokens =
              (tokensData as TokenRecord[])
                ?.map((t) => t.fcm_token)
                .filter(Boolean) || [];

            if (tokens.length > 0) {
              return messaging.sendEachForMulticast({
                tokens,
                notification: {
                  title: "🚨 ALEWLSH Emergency Alert",
                  body: alertSummary,
                },
                data: {
                  alertId: alertData.id,
                  latitude: latitude.toString(),
                  longitude: longitude.toString(),
                  locationLink,
                },
              });
            }
          })
      );
    }

    // Dispatch Direct SMS to Contacts
    if (contacts.length > 0) {
      const smsText = `ALEWLSH ALERT: Help requested! Live location: ${locationLink}${
        message ? ` | Msg: ${message}` : ""
      }`;

      for (const contact of contacts) {
        if (contact.phone) {
          dispatchPromises.push(sendSMS(contact.phone, smsText));
        }
      }
    }

    // Fire non-blocking delivery
    await Promise.allSettled(dispatchPromises);

    return NextResponse.json(
      {
        success: true,
        alertId: alertData.id,
        notified: {
          helpers: helpers.length,
          contacts: contacts.length,
        },
        location: { latitude, longitude },
        hasAudio: !!audioUrl,
        recordingActive: true,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}