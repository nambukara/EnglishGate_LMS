import crypto from 'crypto';
import { config } from '../config/env';

export interface ZoomOAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface ZoomMeetingSettings {
  host_video?: boolean;
  participant_video?: boolean;
  join_before_host?: boolean;
  mute_upon_entry?: boolean;
  waiting_room?: boolean;
  audio?: 'both' | 'telephony' | 'voip';
  auto_recording?: 'none' | 'local' | 'cloud';
}

export interface ZoomCreateMeetingPayload {
  topic: string;
  type: 2; // Scheduled meeting
  start_time: string; // ISO 8601 string
  duration: number; // minutes
  timezone: string; // Asia/Colombo
  agenda?: string;
  password?: string;
  settings?: ZoomMeetingSettings;
}

export interface ZoomMeetingResponse {
  id: number | string;
  topic: string;
  agenda?: string;
  start_time: string;
  duration: number;
  timezone: string;
  join_url: string;
  start_url: string;
  password?: string;
  status: string;
}

export interface ZoomRecordingFile {
  id: string;
  meeting_id: string;
  recording_start: string;
  recording_end: string;
  file_type: string;
  file_extension: string;
  file_size: number;
  play_url: string;
  download_url: string;
  status: string;
  recording_type: string;
}

export interface ZoomRecordingResponse {
  id: number | string;
  uuid: string;
  account_id: string;
  host_id: string;
  topic: string;
  start_time: string;
  duration: number;
  total_size: number;
  recording_count: number;
  share_url: string;
  recording_files: ZoomRecordingFile[];
}

export class ZoomApiService {
  private cachedToken: string | null = null;
  private tokenExpiresAt: number = 0;
  private inFlightTokenPromise: Promise<string> | null = null;

  /**
   * Check if Zoom Server-to-Server OAuth credentials are configured
   */
  public isConfigured(): boolean {
    return !!(
      config.ZOOM_ACCOUNT_ID &&
      config.ZOOM_CLIENT_ID &&
      config.ZOOM_CLIENT_SECRET
    );
  }

  /**
   * Get valid Server-to-Server OAuth access token, caching until near expiration
   */
  public async getAccessToken(): Promise<string> {
    if (!this.isConfigured() || config.NODE_ENV === 'test') {
      if (config.NODE_ENV === 'production') {
        throw new Error('Zoom Server-to-Server OAuth credentials are not configured in production.');
      }
      // In local dev/test without credentials, return mock token
      return 'mock_zoom_access_token_dev_environment';
    }

    const now = Date.now();
    // Use cached token if valid with at least 5 minutes remaining
    if (this.cachedToken && this.tokenExpiresAt > now + 5 * 60 * 1000) {
      return this.cachedToken;
    }

    // Deduplicate concurrent OAuth token refresh calls
    if (this.inFlightTokenPromise) {
      return this.inFlightTokenPromise;
    }

    this.inFlightTokenPromise = (async () => {
      try {
        const oauthUrl = `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(config.ZOOM_ACCOUNT_ID)}`;
        const basicAuth = Buffer.from(
          `${config.ZOOM_CLIENT_ID}:${config.ZOOM_CLIENT_SECRET}`
        ).toString('base64');

        const response = await this.fetchWithRetry(oauthUrl, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          if (errorText.includes('disabled by the developer')) {
            throw new Error(
              'Your Zoom app is not activated yet. Go to Zoom App Marketplace (marketplace.zoom.us) > Manage > Created Apps > click your app > click the "Activation" tab on the left and click "Activate your app".'
            );
          }
          if (errorText.includes('invalid_client')) {
            throw new Error(
              'Invalid Zoom credentials. Please verify your ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET.'
            );
          }
          throw new Error(`Failed to obtain Zoom OAuth access token (Status: ${response.status})`);
        }

        const tokenData = (await response.json()) as ZoomOAuthTokenResponse;
        this.cachedToken = tokenData.access_token;
        this.tokenExpiresAt = Date.now() + tokenData.expires_in * 1000;
        return this.cachedToken;
      } finally {
        this.inFlightTokenPromise = null;
      }
    })();

    return this.inFlightTokenPromise;
  }

  /**
   * Perform fetch with bounded timeout and exponential backoff for transient 429/5xx errors
   */
  private async fetchWithRetry(
    url: string,
    options: RequestInit,
    retries = 2,
    delayMs = 1000
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });

      // Handle Rate Limiting (429) or transient server errors (500, 502, 503, 504)
      if ((response.status === 429 || response.status >= 500) && retries > 0) {
        const retryAfterHeader = response.headers.get('retry-after');
        const parsedRetryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : NaN;
        const waitTime =
          Number.isFinite(parsedRetryAfter) && parsedRetryAfter > 0
            ? Math.min(parsedRetryAfter * 1000, 5000)
            : Math.min(delayMs, 5000);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        return this.fetchWithRetry(url, options, retries - 1, delayMs * 2);
      }

      return response;
    } catch (err: unknown) {
      if (retries > 0) {
        await new Promise((resolve) => setTimeout(resolve, Math.min(delayMs, 5000)));
        return this.fetchWithRetry(url, options, retries - 1, delayMs * 2);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Create a scheduled Zoom meeting
   */
  public async createMeeting(payload: {
    topic: string;
    agenda?: string;
    startTime: Date | string;
    durationMinutes: number;
    timezone?: string;
    passcode?: string;
  }): Promise<ZoomMeetingResponse> {
    const startTimeIso = new Date(payload.startTime).toISOString();
    const timezone = payload.timezone || 'Asia/Colombo';

    if (!this.isConfigured() || config.NODE_ENV === 'test') {
      if (config.NODE_ENV === 'production') {
        throw new Error('Zoom Server-to-Server OAuth credentials are not configured in production.');
      }
      // Mock generation for local development / testing without live Zoom account
      const mockMeetingId = crypto.randomInt(1000000000, 9999999999).toString();
      const generatedPasscode = payload.passcode || crypto.randomBytes(3).toString('hex').toUpperCase();
      return {
        id: mockMeetingId,
        topic: payload.topic,
        agenda: payload.agenda,
        start_time: startTimeIso,
        duration: payload.durationMinutes,
        timezone,
        join_url: `https://zoom.us/j/${mockMeetingId}?pwd=${generatedPasscode}`,
        start_url: `https://zoom.us/s/${mockMeetingId}?zak=dev_host_zak_token`,
        password: generatedPasscode,
        status: 'waiting',
      };
    }

    const token = await this.getAccessToken();
    const body: ZoomCreateMeetingPayload = {
      topic: payload.topic,
      type: 2,
      start_time: startTimeIso,
      duration: payload.durationMinutes,
      timezone,
      agenda: payload.agenda,
      password: payload.passcode,
      settings: {
        host_video: true,
        participant_video: false,
        join_before_host: false,
        mute_upon_entry: true,
        waiting_room: true,
        audio: 'both',
        auto_recording: 'cloud',
      },
    };

    const response = await this.fetchWithRetry(
      `${config.ZOOM_API_BASE_URL}/users/me/meetings`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Zoom API create meeting failed (${response.status}): ${errText.substring(0, 200)}`);
    }

    return (await response.json()) as ZoomMeetingResponse;
  }

  /**
   * Update an existing Zoom meeting
   */
  public async updateMeeting(
    zoomMeetingId: string,
    payload: {
      topic?: string;
      agenda?: string;
      startTime?: Date | string;
      durationMinutes?: number;
      passcode?: string;
    }
  ): Promise<void> {
    if (!this.isConfigured()) {
      if (config.NODE_ENV === 'production') {
        throw new Error('Zoom Server-to-Server OAuth credentials are not configured in production.');
      }
      return;
    }

    const token = await this.getAccessToken();
    const body: Record<string, unknown> = {};

    if (payload.topic) body.topic = payload.topic;
    if (payload.agenda !== undefined) body.agenda = payload.agenda;
    if (payload.startTime) body.start_time = new Date(payload.startTime).toISOString();
    if (payload.durationMinutes) body.duration = payload.durationMinutes;
    if (payload.passcode) body.password = payload.passcode;

    const response = await this.fetchWithRetry(
      `${config.ZOOM_API_BASE_URL}/meetings/${encodeURIComponent(zoomMeetingId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok && response.status !== 204) {
      const errText = await response.text();
      throw new Error(`Zoom API update meeting failed (${response.status}): ${errText.substring(0, 200)}`);
    }
  }

  /**
   * Delete or cancel an existing Zoom meeting
   */
  public async deleteMeeting(zoomMeetingId: string): Promise<void> {
    if (!this.isConfigured()) {
      if (config.NODE_ENV === 'production') {
        throw new Error('Zoom Server-to-Server OAuth credentials are not configured in production.');
      }
      return;
    }

    const token = await this.getAccessToken();
    const response = await this.fetchWithRetry(
      `${config.ZOOM_API_BASE_URL}/meetings/${encodeURIComponent(zoomMeetingId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    // 204 No Content or 404 (already deleted) are considered successful
    if (!response.ok && response.status !== 204 && response.status !== 404) {
      const errText = await response.text();
      throw new Error(`Zoom API delete meeting failed (${response.status}): ${errText.substring(0, 200)}`);
    }
  }

  /**
   * Fetch meeting metadata from Zoom
   */
  public async getMeeting(zoomMeetingId: string): Promise<ZoomMeetingResponse | null> {
    if (!this.isConfigured()) {
      if (config.NODE_ENV === 'production') {
        throw new Error('Zoom Server-to-Server OAuth credentials are not configured in production.');
      }
      return null;
    }

    const token = await this.getAccessToken();
    const response = await this.fetchWithRetry(
      `${config.ZOOM_API_BASE_URL}/meetings/${encodeURIComponent(zoomMeetingId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Zoom API get meeting failed (${response.status}): ${errText.substring(0, 200)}`);
    }

    return (await response.json()) as ZoomMeetingResponse;
  }

  /**
   * Fetch Cloud Recordings for a meeting from Zoom
   */
  public async getRecordings(zoomMeetingId: string): Promise<ZoomRecordingResponse | null> {
    if (!this.isConfigured()) {
      if (config.NODE_ENV === 'production') {
        throw new Error('Zoom Server-to-Server OAuth credentials are not configured in production.');
      }
      return null;
    }

    const token = await this.getAccessToken();
    const response = await this.fetchWithRetry(
      `${config.ZOOM_API_BASE_URL}/meetings/${encodeURIComponent(zoomMeetingId)}/recordings`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Zoom API get recordings failed (${response.status}): ${errText.substring(0, 200)}`);
    }

    return (await response.json()) as ZoomRecordingResponse;
  }

  /**
   * Handle Zoom Webhook URL Validation (endpoint.url_validation)
   * Formula: response plainToken and encryptedToken = HMAC-SHA256(plainToken, secretToken)
   */
  public validateWebhookEndpoint(plainToken: string): {
    plainToken: string;
    encryptedToken: string;
  } {
    const secret =
      config.ZOOM_WEBHOOK_SECRET_TOKEN ||
      (config.NODE_ENV === 'test' ? 'test_webhook_secret_token' : '');

    if (!secret) {
      throw new Error('ZOOM_WEBHOOK_SECRET_TOKEN is not configured.');
    }

    const encryptedToken = crypto
      .createHmac('sha256', secret)
      .update(plainToken)
      .digest('hex');

    return {
      plainToken,
      encryptedToken,
    };
  }

  /**
   * Verify authenticity of a regular Zoom webhook request
   * Header: x-zm-request-timestamp, x-zm-signature: v0=<hash>
   * message: v0:<timestamp>:<rawBodyString>
   */
  public verifyWebhookSignature(
    signatureHeader: string | undefined,
    timestampHeader: string | undefined,
    rawBody: string
  ): boolean {
    if (!signatureHeader || !timestampHeader) {
      return false;
    }

    // Protect against replay attacks (reject timestamp drifts > 5 minutes / 300 seconds)
    const timestampNumber = parseInt(timestampHeader, 10);
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (isNaN(timestampNumber) || Math.abs(nowSeconds - timestampNumber) > 300) {
      return false;
    }

    const secret =
      config.ZOOM_WEBHOOK_SECRET_TOKEN ||
      (config.NODE_ENV === 'test' ? 'test_webhook_secret_token' : '');

    if (!secret) {
      return false;
    }

    const message = `v0:${timestampHeader}:${rawBody}`;
    const hash = crypto.createHmac('sha256', secret).update(message).digest('hex');
    const expectedSignature = `v0=${hash}`;

    // Constant-time comparison to prevent timing attacks
    if (signatureHeader.length !== expectedSignature.length) {
      return false;
    }

    return crypto.timingSafeEqual(
      Buffer.from(signatureHeader, 'utf-8'),
      Buffer.from(expectedSignature, 'utf-8')
    );
  }

  /**
   * Health status of Zoom Integration
   */
  public async getIntegrationStatus(): Promise<{
    configured: boolean;
    hasAccountId: boolean;
    hasClientId: boolean;
    hasClientSecret: boolean;
    hasWebhookSecret: boolean;
    apiBaseUrl: string;
    status: 'CONNECTED' | 'PARTIALLY_CONFIGURED' | 'NOT_CONFIGURED';
  }> {
    const hasAccountId = !!config.ZOOM_ACCOUNT_ID;
    const hasClientId = !!config.ZOOM_CLIENT_ID;
    const hasClientSecret = !!config.ZOOM_CLIENT_SECRET;
    const hasWebhookSecret = !!config.ZOOM_WEBHOOK_SECRET_TOKEN;
    const configured = this.isConfigured();

    let status: 'CONNECTED' | 'PARTIALLY_CONFIGURED' | 'NOT_CONFIGURED' = 'NOT_CONFIGURED';
    if (configured && hasWebhookSecret) {
      status = 'CONNECTED';
    } else if (hasAccountId || hasClientId || hasClientSecret || hasWebhookSecret) {
      status = 'PARTIALLY_CONFIGURED';
    }

    return {
      configured,
      hasAccountId,
      hasClientId,
      hasClientSecret,
      hasWebhookSecret,
      apiBaseUrl: config.ZOOM_API_BASE_URL,
      status,
    };
  }
}

export const zoomApiService = new ZoomApiService();
