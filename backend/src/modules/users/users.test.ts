import { userService } from './users.service';
import { createUserSchema } from './users.validation';

describe('Users Module - Service Tests', () => {
  it('should have userService methods defined', () => {
    expect(userService).toBeDefined();
    expect(typeof userService.getUsers).toBe('function');
    expect(typeof userService.getUserById).toBe('function');
    expect(typeof userService.createUser).toBe('function');
    expect(typeof userService.updateUser).toBe('function');
    expect(typeof userService.updateUserStatus).toBe('function');
  });

  describe('User Creation Schema with Birthday & Under-18 Checks', () => {
    it('should validate creation of adult student without parent details', () => {
      const today = new Date();
      const adultDob = new Date(today.getFullYear() - 22, 5, 10).toISOString().split('T')[0];

      const res = createUserSchema.safeParse({
        firstName: 'Anura',
        lastName: 'Kumara',
        email: 'anura.adult@example.com',
        phoneNumber: '0711234567',
        password: 'Password@123',
        role: 'STUDENT',
        birthday: adultDob,
        studentProfile: { isidNumber: 'ISID-2026-999' },
      });

      expect(res.success).toBe(true);
    });

    it('should reject creation of minor student without parent details', () => {
      const today = new Date();
      const minorDob = new Date(today.getFullYear() - 16, 5, 10).toISOString().split('T')[0];

      const res = createUserSchema.safeParse({
        firstName: 'Kasun',
        lastName: 'Silva',
        email: 'kasun.minor@example.com',
        phoneNumber: '0711234568',
        password: 'Password@123',
        role: 'STUDENT',
        birthday: minorDob,
        studentProfile: { isidNumber: 'ISID-2026-998' },
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        const paths = res.error.issues.map((i) => i.path.join('.'));
        expect(paths).toContain('studentProfile.parentName');
        expect(paths).toContain('studentProfile.parentPhone');
      }
    });

    it('should approve creation of minor student with valid parent details', () => {
      const today = new Date();
      const minorDob = new Date(today.getFullYear() - 16, 5, 10).toISOString().split('T')[0];

      const res = createUserSchema.safeParse({
        firstName: 'Kasun',
        lastName: 'Silva',
        email: 'kasun.minor@example.com',
        phoneNumber: '0711234568',
        password: 'Password@123',
        role: 'STUDENT',
        birthday: minorDob,
        studentProfile: {
          isidNumber: 'ISID-2026-998',
          parentName: 'Gamini Silva',
          parentPhone: '0779998877',
        },
      });

      expect(res.success).toBe(true);
    });
  });
});
