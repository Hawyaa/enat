import { NextResponse } from "next/server";
import { supabase } from "@/services/supabase";
import { messaging } from "@/services/firebaseAdmin";
import { sendSMS, SmsDispatchResult } from "@/services/sms";
import { createCaseFromStory } from "@/services/caseStore";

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
    const contactsJson = formData.get("contacts") as string | null;

    let fallbackContacts: ContactRecord[] = [];
    if (contactsJson) {
      try {
        const parsed = JSON.parse(contactsJson) as ContactRecord[];
        if (Array.isArray(parsed)) fallbackContacts = parsed;
      } catch {
        // ignore invalid contacts payload
      }
    }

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
      try {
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
      } catch {
        // storage optional when Supabase is not configured
      }
    }

    // 2. Persist Alert Record (fallback gracefully if Supabase is unconfigured)
    let alertId = `sos-${Date.now()}`;
    try {
      const { data: alertData } = await supabase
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
      if (alertData?.id) {
        alertId = String(alertData.id);
      }
    } catch {
      // continue to SMS dispatch using local contacts
    }

    // 3. Query Nearby Responders & Emergency Contacts in Parallel
    let helpers: HelperRecord[] = [];
    let dbContacts: ContactRecord[] = [];
    try {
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
      helpers = (helpersRes.data as HelperRecord[]) || [];
      dbContacts = (contactsRes.data as ContactRecord[]) || [];
    } catch {
      // continue with fallback contacts
    }

    const seenPhones = new Set<string>();
    const contacts: ContactRecord[] = [];
    for (const c of [...dbContacts, ...fallbackContacts]) {
      const clean = c?.phone?.trim();
      if (clean && !seenPhones.has(clean)) {
        seenPhones.add(clean);
        contacts.push({ name: c.name, phone: clean });
      }
    }

    const locationLink = `https://maps.google.com/?q=${latitude},${longitude}`;
    const alertSummary = message
      ? `EMERGENCY: ${message.substring(0, 80)}`
      : audioUrl
      ? "EMERGENCY: Voice note attached"
      : "EMERGENCY: SOS Triggered";

    // 4. Create real urgent SOS alert for verified partner responders in /organization-portal
    let emergencyCaseCode: string | null = null;
    let partnerResponders: string[] = [];
    try {
      const sosCase = await createCaseFromStory({
        story: `[SOS EMERGENCY] Immediate help requested.${
          message?.trim() ? ` Survivor note: ${message.trim()}` : ""
        }`,
        area: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        timeframe: "within_24h",
        evidence: [],
      });
      emergencyCaseCode = sosCase.code;
      partnerResponders = sosCase.offers.map((o) => o.orgName);
    } catch {
      // non-blocking
    }

    // 5. Dispatch Notifications (FCM Push & SMS)
    const dispatchPromises: PromiseLike<unknown>[] = [];
    const smsResults: SmsDispatchResult[] = [];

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
                  title: "🚨 KELELA Emergency Alert",
                  body: alertSummary,
                },
                data: {
                  alertId,
                  latitude: latitude.toString(),
                  longitude: longitude.toString(),
                  locationLink,
                },
              });
            }
          })
      );
    }

    // Dispatch Direct SMS to Saved Contacts
    if (contacts.length > 0) {
      const smsText = `KELELA ALERT: Help requested! Live location: ${locationLink}${
        message ? ` | Msg: ${message}` : ""
      }`;

      for (const contact of contacts) {
        if (contact.phone) {
          dispatchPromises.push(
            sendSMS(contact.phone, smsText).then((r) => {
              smsResults.push(r);
              return r;
            })
          );
        }
      }
    }

    await Promise.allSettled(dispatchPromises);

    const smsMode =
      (process.env.AFRICASTALKING_USERNAME || "").trim().toLowerCase() ===
      "sandbox" || !process.env.AFRICASTALKING_USERNAME
        ? "sandbox"
        : "live";
    const smsDelivered = smsResults.filter((r) => r.sent).length;
    const smsDetails = smsResults.map((r) => r.detail);

    return NextResponse.json(
      {
        success: true,
        alertId,
        emergencyCaseCode,
        partnerResponders,
        notified: {
          helpers: helpers.length,
          partnerOrgs: partnerResponders.length,
          contacts: contacts.length,
        },
        sms: {
          mode: smsMode,
          delivered: smsDelivered,
          attempted: smsResults.length,
          details: smsDetails,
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