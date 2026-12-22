export interface SendEmailInput {
  to: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  attachments?: { name: string; url?: string; content?: string }[];
}

export async function sendBrevoEmail({
  to,
  toName,
  subject,
  htmlContent,
  attachments,
}: SendEmailInput) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || "jmgrouponline@gmail.com";
  const senderName = process.env.BREVO_SENDER_NAME || "JVM Institute";

  if (!apiKey) {
    console.warn("BREVO_API_KEY is not set; skipping email to:", to);
    return { success: false, error: "BREVO_API_KEY not configured" };
  }

  const payload: any = {
    sender: { name: senderName, email: senderEmail },
    to: [{ email: to, name: toName || to }],
    subject,
    htmlContent,
  };

  if (attachments && attachments.length > 0) {
    payload.attachment = attachments.map((a) => ({
      name: a.name,
      ...(a.content ? { content: a.content } : {}),
      ...(a.url ? { url: a.url } : {}),
    }));
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("Brevo email error:", res.status, errText);
    return { success: false, error: errText };
  }

  return { success: true };
}
