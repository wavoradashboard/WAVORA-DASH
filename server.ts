import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://piqzvuooqdrobqqewgtx.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_3N-9cM8hyEkVV2sPaDqm0g_eA2PkYR9';

const ADMIN_EMAILS = new Set([
  'admin@g.g',
  'wavoralive@gmail.com',
  'wavoradashboard@gmail.com',
]);

type NotifyEventType =
  | 'release_submitted'
  | 'release_approved'
  | 'release_rejected'
  | 'release_live'
  | 'member_created';

interface NotifyPayload {
  type: NotifyEventType;
  recipientEmail?: string;
  artistName?: string;
  albumName?: string;
  releaseType?: string;
  releaseDate?: string;
  releaseId?: string;
  numTracks?: number;
  feedback?: string;
  plan?: string;
  password?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSafeDashboardUrl(): string {
  const raw = (process.env.APP_URL || process.env.PUBLIC_DASHBOARD_URL || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().replace(/\/$/, '');
    }
  } catch {
    // Ignore invalid URL
  }
  return '';
}

function buildEmailLayout(options: {
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  bodyHtml: string;
  ctaLabel?: string;
}): string {
  const dashboardUrl = getSafeDashboardUrl();
  const ctaBlock =
    dashboardUrl && options.ctaLabel
      ? `<div style="margin-top:24px;">
          <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:12px 22px;background:#6366F1;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;border-radius:10px;letter-spacing:0.4px;">
            ${escapeHtml(options.ctaLabel)}
          </a>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px;background-color:#050711;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e5e7eb;">
  <div style="max-width:580px;margin:0 auto;background:#0a0f1d;border:1px solid #1e293b;border-radius:20px;overflow:hidden;">
    <div style="padding:24px 28px;border-bottom:1px solid #1e293b;background:linear-gradient(135deg,#0c1224,#111632);">
      <div style="font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:${options.badgeColor};margin-bottom:8px;">
        ${escapeHtml(options.badge)}
      </div>
      <h1 style="margin:0;font-size:20px;font-weight:800;color:#ffffff;line-height:1.3;">
        ${escapeHtml(options.title)}
      </h1>
      <p style="margin:6px 0 0;font-size:13px;color:#94a3b8;">
        ${escapeHtml(options.subtitle)}
      </p>
    </div>
    <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#cbd5e1;">
      ${options.bodyHtml}
      ${ctaBlock}
    </div>
    <div style="padding:16px 28px;border-top:1px solid #1e293b;background:#070a14;font-size:11px;color:#64748b;">
      Wavora Distribution Portal · Automated System Notification
    </div>
  </div>
</body>
</html>`;
}

async function verifySupabaseBearerToken(authHeader?: string): Promise<{ email: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { email?: string };
    if (!data?.email || !EMAIL_REGEX.test(data.email)) return null;
    return { email: data.email.toLowerCase() };
  } catch {
    return null;
  }
}

async function sendViaResend(params: {
  to: string[];
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.RESEND_FROM_EMAIL || '').trim();
  const replyTo = (process.env.RESEND_REPLY_TO_EMAIL || '').trim();

  if (!apiKey || !from) {
    return { ok: false, error: 'RESEND_API_KEY or RESEND_FROM_EMAIL is missing in Secrets' };
  }

  const validRecipients = params.to
    .map((e) => e.trim())
    .filter((e) => EMAIL_REGEX.test(e));

  if (validRecipients.length === 0) {
    return { ok: false, error: 'No valid recipient email address provided' };
  }

  const body: Record<string, unknown> = {
    from,
    to: validRecipients,
    subject: params.subject,
    html: params.html,
  };
  if (replyTo && EMAIL_REGEX.test(replyTo)) {
    body.reply_to = replyTo;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errDetail = `Resend API error (${res.status})`;
    try {
      const errJson = (await res.json()) as { message?: string; name?: string };
      if (errJson?.message) errDetail = errJson.message;
    } catch {
      // Ignore JSON parse error
    }
    return { ok: false, error: errDetail };
  }

  return { ok: true };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      resendConfigured: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL),
    });
  });

  app.post('/api/notify', async (req: Request, res: Response) => {
    const caller = await verifySupabaseBearerToken(req.headers.authorization);
    if (!caller) {
      return res.status(401).json({ sent: false, error: 'Authentication required' });
    }

    const isAdminCaller = ADMIN_EMAILS.has(caller.email);
    const payload = (req.body || {}) as NotifyPayload;
    const eventType = payload.type;

    const allowedTypes: NotifyEventType[] = [
      'release_submitted',
      'release_approved',
      'release_rejected',
      'release_live',
      'member_created',
    ];
    if (!allowedTypes.includes(eventType)) {
      return res.status(400).json({ sent: false, error: 'Invalid notification event type' });
    }

    // Admin-only events
    if (eventType !== 'release_submitted' && !isAdminCaller) {
      return res.status(403).json({ sent: false, error: 'Admin privileges required for this notification' });
    }

    // Skip cleanly if Resend secrets haven't been added yet
    if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
      return res.status(200).json({
        sent: false,
        skipped: true,
        reason: 'Resend secrets (RESEND_API_KEY / RESEND_FROM_EMAIL) are not configured yet.',
      });
    }

    const adminNotifyEmail = (
      process.env.ADMIN_NOTIFICATION_EMAIL || 'wavoradashboard@gmail.com'
    ).trim();

    try {
      if (eventType === 'release_submitted') {
        const albumName = (payload.albumName || 'Untitled Release').slice(0, 200);
        const artistName = (payload.artistName || 'Artist').slice(0, 200);
        const releaseType = (payload.releaseType || 'Single').slice(0, 40);
        const releaseDate = (payload.releaseDate || 'TBD').slice(0, 40);
        const releaseId = (payload.releaseId || 'N/A').slice(0, 100);
        const numTracks = Number(payload.numTracks) || 1;

        const targetArtistEmail =
          isAdminCaller && payload.recipientEmail && EMAIL_REGEX.test(payload.recipientEmail)
            ? payload.recipientEmail.trim()
            : caller.email;

        const adminHtml = buildEmailLayout({
          badge: 'New Release Submitted',
          badgeColor: '#818CF8',
          title: albumName,
          subtitle: `${releaseType} by ${artistName} · ${numTracks} Track(s)`,
          bodyHtml: `
            <p style="margin-top:0;">A new release has been submitted for Stage 1 metadata & master review.</p>
            <table style="width:100%;border-collapse:collapse;background:#070a14;border:1px solid #1e293b;border-radius:12px;">
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Release ID</td><td style="padding:10px 14px;color:#ffffff;font-family:monospace;font-size:12px;">${escapeHtml(releaseId)}</td></tr>
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Artist Account</td><td style="padding:10px 14px;color:#ffffff;font-size:12px;">${escapeHtml(targetArtistEmail)}</td></tr>
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Primary Artist</td><td style="padding:10px 14px;color:#ffffff;font-size:12px;">${escapeHtml(artistName)}</td></tr>
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Release Date</td><td style="padding:10px 14px;color:#ffffff;font-size:12px;">${escapeHtml(releaseDate)}</td></tr>
            </table>
          `,
          ctaLabel: 'Review Release in Admin Panel',
        });

        const artistHtml = buildEmailLayout({
          badge: 'Submission Received',
          badgeColor: '#818CF8',
          title: `"${albumName}" is in Review`,
          subtitle: `${releaseType} · ${numTracks} Track(s) · Target Date: ${releaseDate}`,
          bodyHtml: `
            <p style="margin-top:0;">Hi <strong>${escapeHtml(artistName)}</strong>,</p>
            <p>We have received your release <strong>${escapeHtml(albumName)}</strong> (ID: <code>${escapeHtml(releaseId)}</code>). Our distribution review team is checking your artwork, audio masters, and metadata.</p>
            <p style="margin-bottom:0;">You will receive another email as soon as your release is approved, live, or needs updates.</p>
          `,
          ctaLabel: 'View Release Status',
        });

        const results = await Promise.all([
          EMAIL_REGEX.test(adminNotifyEmail)
            ? sendViaResend({
                to: [adminNotifyEmail],
                subject: `[New Release] ${albumName} — ${artistName}`,
                html: adminHtml,
              })
            : Promise.resolve<{ ok: boolean; error?: string }>({ ok: true }),
          sendViaResend({
            to: [targetArtistEmail],
            subject: `Release Submitted: ${albumName} is Under Review`,
            html: artistHtml,
          }),
        ]);

        const failed = results.find((r) => !r.ok);
        if (failed) {
          return res.status(502).json({ sent: false, error: failed.error });
        }
        return res.json({ sent: true });
      }

      const recipientEmail = (payload.recipientEmail || '').trim();
      if (!EMAIL_REGEX.test(recipientEmail)) {
        return res.status(400).json({ sent: false, error: 'Valid recipientEmail is required' });
      }

      if (eventType === 'release_approved') {
        const albumName = (payload.albumName || 'Your Release').slice(0, 200);
        const artistName = (payload.artistName || 'Artist').slice(0, 200);
        const releaseDate = (payload.releaseDate || 'Scheduled').slice(0, 40);

        const html = buildEmailLayout({
          badge: 'Stage 1 Approved',
          badgeColor: '#38BDF8',
          title: `"${albumName}" Approved for Delivery`,
          subtitle: `Artist: ${artistName} · Target Date: ${releaseDate}`,
          bodyHtml: `
            <p style="margin-top:0;">Hi <strong>${escapeHtml(artistName)}</strong>,</p>
            <p>Great news! Your release <strong>${escapeHtml(albumName)}</strong> has passed metadata & audio inspection and has been approved for global DSP delivery.</p>
            <p style="margin-bottom:0;">We will notify you once it goes live on Spotify, Apple Music, and partner stores.</p>
          `,
          ctaLabel: 'Open My Catalogue',
        });

        const result = await sendViaResend({
          to: [recipientEmail],
          subject: `Approved: "${albumName}" Ready for Store Delivery`,
          html,
        });
        return res.status(result.ok ? 200 : 502).json({ sent: result.ok, error: result.error });
      }

      if (eventType === 'release_live') {
        const albumName = (payload.albumName || 'Your Release').slice(0, 200);
        const artistName = (payload.artistName || 'Artist').slice(0, 200);

        const html = buildEmailLayout({
          badge: 'Now Live Across Stores',
          badgeColor: '#34D399',
          title: `"${albumName}" is LIVE!`,
          subtitle: `Artist: ${artistName} · Distributed Worldwide`,
          bodyHtml: `
            <p style="margin-top:0;">Congratulations <strong>${escapeHtml(artistName)}</strong>!</p>
            <p>Your release <strong>${escapeHtml(albumName)}</strong> has been delivered and is now <strong>LIVE</strong> across partner streaming platforms.</p>
            <p style="margin-bottom:0;">Head over to your Wavora Dashboard to download your promo poster and release manifest.</p>
          `,
          ctaLabel: 'View Live Release & Poster',
        });

        const result = await sendViaResend({
          to: [recipientEmail],
          subject: `Your Release "${albumName}" is Now LIVE!`,
          html,
        });
        return res.status(result.ok ? 200 : 502).json({ sent: result.ok, error: result.error });
      }

      if (eventType === 'release_rejected') {
        const albumName = (payload.albumName || 'Your Release').slice(0, 200);
        const artistName = (payload.artistName || 'Artist').slice(0, 200);
        const feedback = (payload.feedback || 'Please review metadata, cover artwork, or audio compliance in your catalogue.').slice(0, 1500);

        const html = buildEmailLayout({
          badge: 'Action Required · Rejected',
          badgeColor: '#F87171',
          title: `"${albumName}" Needs Corrections`,
          subtitle: `Artist: ${artistName}`,
          bodyHtml: `
            <p style="margin-top:0;">Hi <strong>${escapeHtml(artistName)}</strong>,</p>
            <p>Your release <strong>${escapeHtml(albumName)}</strong> could not be approved as submitted. Please review the reviewer note below:</p>
            <div style="padding:14px 16px;background:#1f0d14;border:1px solid rgba(248,113,113,0.35);border-radius:12px;color:#fecaca;margin:16px 0;">
              <strong>Reviewer Note:</strong><br />
              ${escapeHtml(feedback)}
            </div>
            <p style="margin-bottom:0;">Open your catalogue in Wavora Dashboard to update the details and resubmit.</p>
          `,
          ctaLabel: 'Fix Release in Catalogue',
        });

        const result = await sendViaResend({
          to: [recipientEmail],
          subject: `Action Required: Updates Needed for "${albumName}"`,
          html,
        });
        return res.status(result.ok ? 200 : 502).json({ sent: result.ok, error: result.error });
      }

      if (eventType === 'member_created') {
        const artistName = (payload.artistName || 'Artist').slice(0, 200);
        const plan = (payload.plan || 'Basic').slice(0, 40);
        const password = (payload.password || '').slice(0, 200);

        if (!password) {
          return res.status(400).json({ sent: false, error: 'Initial password is required for welcome credentials email' });
        }

        const html = buildEmailLayout({
          badge: 'Welcome to Wavora Live',
          badgeColor: '#818CF8',
          title: 'Your Artist Account is Ready',
          subtitle: `Assigned Tier: ${plan} · Pre-Approved Access`,
          bodyHtml: `
            <p style="margin-top:0;">Hi <strong>${escapeHtml(artistName)}</strong>,</p>
            <p>An administrator has provisioned and approved your <strong>Wavora Dashboard</strong> artist account. Use the login credentials below to sign in:</p>
            <table style="width:100%;border-collapse:collapse;background:#070a14;border:1px solid #1e293b;border-radius:12px;margin:16px 0;">
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Login Email</td><td style="padding:10px 14px;color:#ffffff;font-family:monospace;font-size:13px;">${escapeHtml(recipientEmail)}</td></tr>
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Password</td><td style="padding:10px 14px;color:#a5b4fc;font-family:monospace;font-size:13px;font-weight:700;">${escapeHtml(password)}</td></tr>
              <tr><td style="padding:10px 14px;color:#94a3b8;font-size:12px;">Plan Tier</td><td style="padding:10px 14px;color:#34d399;font-weight:700;font-size:12px;">${escapeHtml(plan)}</td></tr>
            </table>
            <p style="margin-bottom:0;font-size:12px;color:#94a3b8;">For account security, please update your password from your Profile settings after your first login.</p>
          `,
          ctaLabel: 'Sign In to Wavora Dashboard',
        });

        const result = await sendViaResend({
          to: [recipientEmail],
          subject: `Welcome to Wavora Live — Your Login Credentials`,
          html,
        });
        return res.status(result.ok ? 200 : 502).json({ sent: result.ok, error: result.error });
      }

      return res.status(400).json({ sent: false, error: 'Unsupported event' });
    } catch (err) {
      console.error('Notification dispatch failed:', err instanceof Error ? err.message : 'Unknown error');
      return res.status(500).json({ sent: false, error: 'Failed to send email notification' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wavora server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
