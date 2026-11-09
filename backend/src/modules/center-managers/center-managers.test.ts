import { centerManagerService } from './center-managers.service';

describe('Center Managers Module - Foundation Tests', () => {
  it('should have centerManagerService defined', () => {
    expect(centerManagerService).toBeDefined();
    expect(typeof centerManagerService.getAllCenterManagers).toBe('function');
    expect(typeof centerManagerService.createCenterManager).toBe('function');
  });
});

