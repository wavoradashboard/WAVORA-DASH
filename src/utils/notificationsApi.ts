import { safeGetSession } from '../supabase';

export type EmailNotificationPayload =
  | {
      type: 'release_submitted';
      recipientEmail: string;
      artistName: string;
      albumName: string;
      releaseType: string;
      releaseDate: string;
      releaseId: string;
      numTracks: number;
    }
  | {
      type: 'release_approved';
      recipientEmail: string;
      artistName: string;
      albumName: string;
      releaseDate?: string;
    }
  | {
      type: 'release_live';
      recipientEmail: string;
      artistName: string;
      albumName: string;
    }
  | {
      type: 'release_rejected';
      recipientEmail: string;
      artistName: string;
      albumName: string;
      feedback?: string;
    }
  | {
      type: 'member_created';
      recipientEmail: string;
      artistName: string;
      plan: string;
      password: string;
    };

export interface EmailNotificationResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
}

export async function sendEmailNotification(
  payload: EmailNotificationPayload
): Promise<EmailNotificationResult> {
  try {
    const { session } = await safeGetSession();
    const accessToken = session?.access_token;

    if (!accessToken) {
      return {
        sent: false,
        skipped: true,
        reason: 'No active authenticated session token',
      };
    }

    const response = await fetch('/api/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as EmailNotificationResult;
    if (!response.ok) {
      return {
        sent: false,
        error: data?.error || `HTTP ${response.status}`,
      };
    }

    return data;
  } catch (err: any) {
    return {
      sent: false,
      error: err?.message || 'Network error while dispatching email notification',
    };
  }
}
