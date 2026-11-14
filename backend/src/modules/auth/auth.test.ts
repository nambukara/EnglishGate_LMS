import { authService } from './auth.service';

describe('Auth Module - Service Tests', () => {
  it('should have authService initialized with all authentication workflows', () => {
    expect(authService).toBeDefined();
    expect(typeof authService.registerStudent).toBe('function');
    expect(typeof authService.login).toBe('function');
    expect(typeof authService.logout).toBe('function');
    expect(typeof authService.getCurrentUser).toBe('function');
    expect(typeof authService.forgotPassword).toBe('function');
    expect(typeof authService.resetPassword).toBe('function');
    expect(typeof authService.changePassword).toBe('function');
    expect(typeof authService.refreshTokens).toBe('function');
  });
});
