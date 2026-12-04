import AfricasTalking from "africastalking";

export interface SmsDispatchResult {
  sent: boolean;
  mode: "live" | "sandbox";
  detail: string;
}

export async function sendSMS(
  phone: string,
  message: string
): Promise<SmsDispatchResult> {
  const username = (process.env.AFRICASTALKING_USERNAME || "").trim();
  const apiKey = (process.env.AFRICASTALKING_API_KEY || "").trim();
  const senderId = (process.env.AFRICASTALKING_SENDER_ID || "").trim();

  const mode: "live" | "sandbox" =
    !username || username.toLowerCase() === "sandbox" ? "sandbox" : "live";

  if (!username || !apiKey) {
    return {
      sent: false,
      mode,
      detail: "AFRICASTALKING_USERNAME / AFRICASTALKING_API_KEY missing.",
    };
  }

  try {
    const africastalking = AfricasTalking({ username, apiKey });
    const sms = africastalking.SMS;
    const smsOptions = (
      senderId ? { to: [phone], from: senderId, message } : { to: [phone], message }
    ) as Parameters<typeof sms.send>[0];
    const response = (await sms.send(smsOptions)) as {
      SMSMessageData?: {
        Message?: string;
        Recipients?: Array<{ status?: string; statusCode?: number; number?: string }>;
      };
    };

    const recipient = response?.SMSMessageData?.Recipients?.[0];
    const summary = response?.SMSMessageData?.Message || "Submitted";
    const accepted =
      recipient?.status?.toLowerCase().includes("success") ||
      summary.toLowerCase().includes("sent");

    return {
      sent: mode === "live" && accepted,
      mode,
      detail: recipient?.status ? `${summary} (${recipient.status})` : summary,
    };
  } catch (error) {
    const errText =
      error instanceof Error ? error.message : "SMS delivery request failed";
    console.error("SMS error:", errText);
    return {
      sent: false,
      mode,
      detail: errText,
    };
  }
}
