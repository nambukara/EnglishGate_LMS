import { userService } from './users.service';

describe('Users Module - Service Tests', () => {
  it('should have userService methods defined', () => {
    expect(userService).toBeDefined();
    expect(typeof userService.getUsers).toBe('function');
    expect(typeof userService.getUserById).toBe('function');
    expect(typeof userService.createUser).toBe('function');
    expect(typeof userService.updateUser).toBe('function');
    expect(typeof userService.updateUserStatus).toBe('function');
  });
});
