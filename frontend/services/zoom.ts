import {
  ApiResponse,
  ZoomMeeting,
  ZoomRecording,
  CreateZoomMeetingInput,
  JoinMeetingResponse,
  RecordingAccessResponse,
  ZoomIntegrationStatus,
  ZoomMeetingStatus,
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function fetchWithCredentials<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data: ApiResponse<T> = await response.json();

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    (error as unknown as { errors?: unknown }).errors = data.errors;
    throw error;
  }

  return data;
}

export const zoomService = {
  // ==========================================
  // MEETINGS
  // ==========================================

  /**
   * Fetch meetings with optional filters
   */
  async getMeetings(filters: {
    courseId?: string;
    teacherId?: string;
    status?: ZoomMeetingStatus;
    upcomingOnly?: boolean;
  } = {}): Promise<ZoomMeeting[]> {
    const query = new URLSearchParams();
    if (filters.courseId) query.append('courseId', filters.courseId);
    if (filters.teacherId) query.append('teacherId', filters.teacherId);
    if (filters.status) query.append('status', filters.status);
    if (filters.upcomingOnly) query.append('upcomingOnly', 'true');

    const res = await fetchWithCredentials<ZoomMeeting[]>(
      `/zoom/meetings${query.toString() ? `?${query.toString()}` : ''}`
    );
    return res.data;
  },

  /**
   * Get single meeting details
   */
  async getMeetingById(id: string): Promise<ZoomMeeting> {
    const res = await fetchWithCredentials<ZoomMeeting>(`/zoom/meetings/${id}`);
    return res.data;
  },

  /**
   * Schedule a new Zoom meeting
   */
  async createMeeting(payload: CreateZoomMeetingInput): Promise<ZoomMeeting> {
    const res = await fetchWithCredentials<ZoomMeeting>('/zoom/meetings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  /**
   * Update scheduled meeting
   */
  async updateMeeting(
    id: string,
    payload: Partial<CreateZoomMeetingInput> & { status?: ZoomMeetingStatus }
  ): Promise<ZoomMeeting> {
    const res = await fetchWithCredentials<ZoomMeeting>(`/zoom/meetings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  /**
   * Cancel meeting
   */
  async cancelMeeting(id: string): Promise<ZoomMeeting> {
    const res = await fetchWithCredentials<ZoomMeeting>(`/zoom/meetings/${id}/cancel`, {
      method: 'POST',
    });
    return res.data;
  },

  /**
   * Delete meeting
   */
  async deleteMeeting(id: string): Promise<void> {
    await fetchWithCredentials<null>(`/zoom/meetings/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * Request authorized student join action
   * Returns joinUrl (never startUrl)
   */
  async joinMeeting(id: string): Promise<JoinMeetingResponse> {
    const res = await fetchWithCredentials<JoinMeetingResponse>(`/zoom/meetings/${id}/join`, {
      method: 'POST',
    });
    return res.data;
  },

  /**
   * Fetch meetings for a specific course
   */
  async getCourseMeetings(courseId: string): Promise<ZoomMeeting[]> {
    const res = await fetchWithCredentials<ZoomMeeting[]>(`/courses/${courseId}/meetings`);
    return res.data;
  },

  /**
   * Fetch meetings for enrolled student
   */
  async getMyStudentMeetings(upcomingOnly = true): Promise<ZoomMeeting[]> {
    const res = await fetchWithCredentials<ZoomMeeting[]>(
      `/students/me/meetings?upcomingOnly=${upcomingOnly}`
    );
    return res.data;
  },

  // ==========================================
  // CLOUD RECORDINGS
  // ==========================================

  /**
   * Fetch cloud recordings
   */
  async getRecordings(filters: { courseId?: string; publishedOnly?: boolean } = {}): Promise<ZoomRecording[]> {
    const query = new URLSearchParams();
    if (filters.courseId) query.append('courseId', filters.courseId);
    if (filters.publishedOnly) query.append('publishedOnly', 'true');

    const res = await fetchWithCredentials<ZoomRecording[]>(
      `/zoom/recordings${query.toString() ? `?${query.toString()}` : ''}`
    );
    return res.data;
  },

  /**
   * Publish a recording to students
   */
  async publishRecording(id: string): Promise<ZoomRecording> {
    const res = await fetchWithCredentials<ZoomRecording>(`/zoom/recordings/${id}/publish`, {
      method: 'PATCH',
    });
    return res.data;
  },

  /**
   * Unpublish a recording
   */
  async unpublishRecording(id: string): Promise<ZoomRecording> {
    const res = await fetchWithCredentials<ZoomRecording>(`/zoom/recordings/${id}/unpublish`, {
      method: 'PATCH',
    });
    return res.data;
  },

  /**
   * Get authorized playback link
   */
  async getRecordingAccess(id: string): Promise<RecordingAccessResponse> {
    const res = await fetchWithCredentials<RecordingAccessResponse>(`/zoom/recordings/${id}/access`);
    return res.data;
  },

  // ==========================================
  // INTEGRATION STATUS
  // ==========================================

  async getIntegrationStatus(): Promise<ZoomIntegrationStatus> {
    const res = await fetchWithCredentials<ZoomIntegrationStatus>('/zoom/status');
    return res.data;
  },
};

