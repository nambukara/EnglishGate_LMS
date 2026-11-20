/**
 * Calculate age in completed years from a given birthday.
 * 
 * @param birthday Date object or valid ISO/date string
 * @returns Age in years (number)
 */
export function calculateAge(birthday: string | Date): number {
  const birthDate = typeof birthday === 'string' ? new Date(birthday) : birthday;
  if (!birthDate || isNaN(birthDate.getTime())) {
    return 0;
  }

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return age;
}

/**
 * Check if a person is a minor (under 18 years of age) based on birthday.
 */
export function isUnder18(birthday: string | Date): boolean {
  return calculateAge(birthday) < 18;
}

