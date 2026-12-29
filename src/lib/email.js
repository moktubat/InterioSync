/*
 * Email service — Resend HTTP API (https://resend.com).
 * Chosen because it has a generous free tier, needs no SDK/SMTP ports and
 * works on Vercel with a custom domain (verify the domain in the Resend
 * dashboard, then set EMAIL_FROM, e.g. "InterioSync <noreply@yourdomain.com>").
 *
 * Behaviour without RESEND_API_KEY: emails are skipped and the payload is
 * logged to the server console, so local/demo development keeps working.
 * All sends are best-effort — failures are logged, never thrown into the
 * request path.
 */
import { STAGE_LABELS } from "@/constants/roles";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export function emailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

async function deliver({ to, subject, html }) {
  if (!to) return { sent: false, reason: "no recipient" };
  if (!emailConfigured()) {
    console.log(
      `[email] skipped (RESEND_API_KEY not set): "${subject}" -> ${to}`,
    );
    return { sent: false, reason: "not-configured" };
  }
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "InterioSync <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(
        `[email] Resend rejected "${subject}" (${res.status}):`,
        detail.slice(0, 300),
      );
      return { sent: false, reason: `resend-${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error(`[email] send failed for "${subject}":`, err.message);
    return { sent: false, reason: "network-error" };
  }
}

/* ---------- Templates (forest-green branded, email-client safe) ---------- */

function layout(heading, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#F2F2F2;font-family:Inter,Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#FFFFFF;border:1px solid #E8EAE8;border-radius:16px;overflow:hidden;">
<tr><td style="background:#20372D;padding:20px 32px;">
  <span style="color:#FFFFFF;font-size:18px;font-weight:700;">InterioSync</span>
  <span style="color:#C3EB6A;font-size:12px;font-weight:600;">&nbsp;&nbsp;·&nbsp;Interior Studio OS</span>
</td></tr>
<tr><td style="padding:32px;">
  <h2 style="margin:0 0 12px;font-size:20px;line-height:28px;color:#1C211F;">${heading}</h2>
  <div style="font-size:14px;line-height:22px;color:#6E7570;">${bodyHtml}</div>
</td></tr>
<tr><td style="padding:16px 32px;border-top:1px solid #E8EAE8;font-size:12px;color:#858B87;">
  InterioSync — one shared record per project, from proposal to after-sales.
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const ACTION_BTN = `display:inline-block;background:#20372D;color:#FFFFFF;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;`;

export function passwordResetEmail({ name, resetUrl, expiresInMinutes = 60 }) {
  const body = `
    <p style="margin:0 0 16px;">Hi ${escapeHtml(name || "there")},</p>
    <p style="margin:0 0 20px;">We received a request to reset the password for your InterioSync account.
    Click the button below to choose a new one. The link expires in ${expiresInMinutes} minutes and can be used once.</p>
    <p style="margin:0 0 20px;"><a href="${resetUrl}" style="${ACTION_BTN}">Reset password</a></p>
    <p style="margin:0 0 8px;">If the button doesn't work, copy this link into your browser:</p>
    <p style="margin:0;word-break:break-all;"><a href="${resetUrl}" style="color:#294738;">${resetUrl}</a></p>
    <p style="margin:20px 0 0;color:#858B87;">Didn't request this? You can safely ignore this email — your current password keeps working.</p>`;
  return layout("Reset your password", body);
}

export function passwordChangedEmail({ name }) {
  const body = `
    <p style="margin:0 0 16px;">Hi ${escapeHtml(name || "there")},</p>
    <p style="margin:0 0 12px;">Your InterioSync password was just changed successfully.</p>
    <p style="margin:0;color:#B03434;">If you didn't make this change, please contact your studio owner immediately — your account may be at risk.</p>`;
  return layout("Your password was changed", body);
}

export function projectUpdateEmail({
  clientName,
  projectName,
  fromStage,
  toStage,
  studioUrl,
}) {
  const from = STAGE_LABELS[fromStage] || fromStage;
  const to = STAGE_LABELS[toStage] || toStage;
  const url = studioUrl
    ? `<a href="${studioUrl}" style="${ACTION_BTN}">View your project</a>`
    : "";
  const body = `
    <p style="margin:0 0 16px;">Hi ${escapeHtml(clientName || "there")},</p>
    <p style="margin:0 0 20px;">Good news — your project <strong style="color:#1C211F;">${escapeHtml(projectName)}</strong>
    has moved forward to the <strong style="color:#1C211F;">${escapeHtml(to)}</strong> stage (previously: ${escapeHtml(from)}).</p>
    ${url ? `<p style="margin:0 0 16px;">${url}</p>` : ""}
    <p style="margin:0;color:#858B87;">You're receiving this because you're the client of record for this project.</p>`;
  return layout("Your project has a new update", body);
}

function escapeHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

/* ---------- Higher-level system notifications ---------- */

export async function sendPasswordResetEmail(to, payload) {
  return deliver({
    to,
    subject: "Reset your InterioSync password",
    html: passwordResetEmail(payload),
  });
}

export async function sendPasswordChangedEmail(to, payload) {
  return deliver({
    to,
    subject: "Your InterioSync password was changed",
    html: passwordChangedEmail(payload),
  });
}

export async function sendProjectUpdateEmail({ to, ...payload }) {
  return deliver({
    to,
    subject: `Project update: ${payload.projectName}`,
    html: projectUpdateEmail(payload),
  });
}

export function accountUpdatedEmail({ name }) {
  const body = `
    <p style="margin:0 0 16px;">
      Hi ${escapeHtml(name || "there")},
    </p>
    <p style="margin:0 0 16px;">
      Your InterioSync account profile was updated successfully.
    </p>
    <p style="margin:0;color:#858B87;">
      If you did not make this change, please contact your studio owner.
    </p>
  `;

  return layout("Your account was updated", body);
}

export async function sendAccountUpdatedEmail(to, payload = {}) {
  return deliver({
    to,
    subject: "Your InterioSync account was updated",
    html: accountUpdatedEmail(payload),
  });
}
