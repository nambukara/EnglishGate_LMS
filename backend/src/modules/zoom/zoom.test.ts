import { zoomService } from './zoom.service';

describe('Zoom Module - Foundation Tests', () => {
  it('should have zoomService defined', () => {
    expect(zoomService).toBeDefined();
    expect(typeof zoomService.getAllMeetings).toBe('function');
    expect(typeof zoomService.createMeeting).toBe('function');
  });
});

