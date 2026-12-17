/**
 * Oasis Dental - Date & Age Utility Functions
 */

/**
 * Returns today's date formatted as YYYY-MM-DD in local time
 */
export const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parses a date string or Date object into a local Date without timezone offset drift
 */
export const parseLocalDate = (dateInput) => {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const day = parseInt(match[3], 10);
      const d = new Date(year, month, day);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  const d = new Date(dateInput);
  return isNaN(d.getTime()) ? null : d;
};

/**
 * Checks whether a given DOB is strictly in the future compared to today's local date
 */
export const isFutureDate = (dob, referenceDate = new Date()) => {
  if (!dob) return false;
  const birthDate = parseLocalDate(dob);
  if (!birthDate) return true;

  const today = new Date(referenceDate);
  const birthMidnight = new Date(birthDate.getFullYear(), birthDate.getMonth(), birthDate.getDate());
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return birthMidnight.getTime() > todayMidnight.getTime();
};

/**
 * Calculates a patient's exact age in years from DOB and current date.
 * - Handles leap years and whether the birthday has occurred in the current year.
 * - Never returns a negative age.
 * - Returns 'Invalid DOB' if the DOB is in the future or cannot be parsed.
 * - Returns '-' if no DOB is provided.
 */
export const calculateAge = (dob, referenceDate = new Date()) => {
  if (!dob) return '-';

  const birthDate = parseLocalDate(dob);
  if (!birthDate) return 'Invalid DOB';

  const today = new Date(referenceDate);
  const birthMidnight = new Date(birthDate.getFullYear(), birthDate.getMonth(), birthDate.getDate());
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // Future DOB check
  if (birthMidnight.getTime() > todayMidnight.getTime()) {
    return 'Invalid DOB';
  }

  let age = todayMidnight.getFullYear() - birthMidnight.getFullYear();
  const monthDiff = todayMidnight.getMonth() - birthMidnight.getMonth();
  const dayDiff = todayMidnight.getDate() - birthMidnight.getDate();

  // If current month is before birth month, or same month and current day is before birth day
  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    age--;
  }

  if (age < 0) {
    return 'Invalid DOB';
  }

  return age;
};

/**
 * Formats a date string into readable English (e.g. Oct 22, 2026)
 */
export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const parsed = parseLocalDate(dateString);
  if (!parsed) return '-';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
