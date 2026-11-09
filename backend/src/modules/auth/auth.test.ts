import { authService } from './auth.service';

describe('Auth Module - Foundation Tests', () => {
  it('should have authService initialized', () => {
    expect(authService).toBeDefined();
    expect(typeof authService.login).toBe('function');
    expect(typeof authService.register).toBe('function');
  });
});

