import { CourseModel } from '../modules/courses/courses.model';

/**
 * Generates an auto-incrementing unique course code:
 * Format: CRS-<YY><XXXX> (e.g. CRS-260001, CRS-260002 for year 2026)
 */
export async function generateUniqueCourseCode(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const twoDigitYear = currentYear.toString().slice(-2); // e.g. "26"
  const prefix = `CRS-${twoDigitYear}`;

  // If DB connection is offline (e.g. during isolated unit tests)
  if (!CourseModel || !CourseModel.db || CourseModel.db.readyState !== 1) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${randomSuffix}`;
  }

  try {
    const lastCourse = await CourseModel.findOne({
      code: new RegExp(`^CRS-${twoDigitYear}\\d{4}$`, 'i'),
    })
      .sort({ code: -1 })
      .select('code')
      .exec();

    let nextNumber = 1;
    if (lastCourse && lastCourse.code) {
      const numPart = lastCourse.code.substring(lastCourse.code.length - 4);
      const parsed = parseInt(numPart, 10);
      if (!isNaN(parsed)) {
        nextNumber = parsed + 1;
      }
    } else {
      const existingCount = await CourseModel.countDocuments();
      nextNumber = existingCount + 1;
    }

    const paddedNumber = nextNumber.toString().padStart(4, '0');
    let candidate = `${prefix}${paddedNumber}`;

    // Ensure candidate is unique
    let conflict = await CourseModel.findOne({ code: candidate }).select('_id').exec();
    let collisionCount = 0;
    while (conflict && collisionCount < 100) {
      nextNumber += 1;
      collisionCount += 1;
      candidate = `${prefix}${nextNumber.toString().padStart(4, '0')}`;
      conflict = await CourseModel.findOne({ code: candidate }).select('_id').exec();
    }

    return candidate;
  } catch {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${randomSuffix}`;
  }
}

