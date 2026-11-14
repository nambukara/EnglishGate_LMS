import { UserRole } from '../types';
import { UserModel } from '../modules/users/users.model';

export const ROLE_CODE_PREFIX: Record<UserRole, string> = {
  ADMIN: 'ADM',
  TEACHER: 'TCH',
  STUDENT: 'STU',
  CENTER_MANAGER: 'MGR',
};

/**
 * Extracts the user role from a formatted unique user code
 * e.g., 'ADM-0001' -> 'ADMIN', 'STU-260001' -> 'STUDENT', 'TCH-0005' -> 'TEACHER', 'MGR-0002' -> 'CENTER_MANAGER'
 */
export function getRoleFromUserCode(userCode: string): UserRole | null {
  if (!userCode || typeof userCode !== 'string') return null;
  const upper = userCode.toUpperCase().trim();
  if (upper.startsWith('ADM-') || upper.startsWith('EG-ADM')) return 'ADMIN';
  if (upper.startsWith('TCH-') || upper.startsWith('EG-TCH')) return 'TEACHER';
  if (upper.startsWith('STU-') || upper.startsWith('EG-STU')) return 'STUDENT';
  if (upper.startsWith('MGR-') || upper.startsWith('EG-MGR') || upper.startsWith('CM-')) return 'CENTER_MANAGER';
  return null;
}

/**
 * Generates an auto-incrementing unique user code based on the user's role:
 * - ADMIN:          ADM-0001, ADM-0002...
 * - TEACHER:        TCH-0001, TCH-0002...
 * - CENTER_MANAGER: MGR-0001, MGR-0002...
 * - STUDENT:        STU-<YY><XXXX> (e.g. STU-260001, STU-260002 for registration year 2026)
 */
export async function generateUniqueUserCode(role: UserRole): Promise<string> {
  const currentYear = new Date().getFullYear();
  const twoDigitYear = currentYear.toString().slice(-2); // e.g. "26"

  // Base prefix
  const prefix = role === 'STUDENT'
    ? `STU-${twoDigitYear}`
    : ROLE_CODE_PREFIX[role] || 'USR';

  // If DB connection is offline (e.g. during isolated unit tests)
  if (!UserModel || !UserModel.db || UserModel.db.readyState !== 1) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return role === 'STUDENT'
      ? `STU-${twoDigitYear}${randomSuffix}`
      : `${prefix}-${randomSuffix}`;
  }

  try {
    if (role === 'STUDENT') {
      // Find latest student userCode matching STU-<YY><XXXX>
      const lastStudent = await UserModel.findOne({
        userCode: new RegExp(`^STU-${twoDigitYear}\\d{4}$`, 'i'),
      })
        .sort({ userCode: -1 })
        .select('userCode')
        .exec();

      let nextNumber = 1;
      if (lastStudent && lastStudent.userCode) {
        // userCode format: STU-260001 -> extract last 4 digits
        const numPart = lastStudent.userCode.substring(lastStudent.userCode.length - 4);
        const parsed = parseInt(numPart, 10);
        if (!isNaN(parsed)) {
          nextNumber = parsed + 1;
        }
      } else {
        const existingCount = await UserModel.countDocuments({ role: 'STUDENT' });
        nextNumber = existingCount + 1;
      }

      let candidate = `STU-${twoDigitYear}${String(nextNumber).padStart(4, '0')}`;
      let conflict = await UserModel.findOne({ userCode: candidate }).select('_id').exec();
      let collisionCount = 0;
      while (conflict && collisionCount < 100) {
        nextNumber += 1;
        collisionCount += 1;
        candidate = `STU-${twoDigitYear}${String(nextNumber).padStart(4, '0')}`;
        conflict = await UserModel.findOne({ userCode: candidate }).select('_id').exec();
      }

      return candidate;
    }

    // For ADMIN, TEACHER, CENTER_MANAGER: <PREFIX>-<0001>
    const lastUser = await UserModel.findOne({
      userCode: new RegExp(`^${prefix}-\\d+$`, 'i'),
    })
      .sort({ userCode: -1 })
      .select('userCode')
      .exec();

    let nextNumber = 1;
    if (lastUser && lastUser.userCode) {
      const parts = lastUser.userCode.split('-');
      const parsedNum = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(parsedNum)) {
        nextNumber = parsedNum + 1;
      }
    } else {
      const existingCount = await UserModel.countDocuments({ role });
      nextNumber = existingCount + 1;
    }

    let candidate = `${prefix}-${String(nextNumber).padStart(4, '0')}`;
    let conflict = await UserModel.findOne({ userCode: candidate }).select('_id').exec();
    let collisionCount = 0;
    while (conflict && collisionCount < 100) {
      nextNumber += 1;
      collisionCount += 1;
      candidate = `${prefix}-${String(nextNumber).padStart(4, '0')}`;
      conflict = await UserModel.findOne({ userCode: candidate }).select('_id').exec();
    }

    return candidate;
  } catch (err) {
    // Fallback if regex query fails
    const fallbackCount = await UserModel.countDocuments({ role }).catch(() => 0);
    if (role === 'STUDENT') {
      return `STU-${twoDigitYear}${String(fallbackCount + 1).padStart(4, '0')}`;
    }
    return `${prefix}-${String(fallbackCount + 1).padStart(4, '0')}`;
  }
}
