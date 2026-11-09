import { contentService } from './content.service';

describe('Content Module - Foundation Tests', () => {
  it('should have contentService defined', () => {
    expect(contentService).toBeDefined();
    expect(typeof contentService.getAllContent).toBe('function');
    expect(typeof contentService.createContent).toBe('function');
  });
});

