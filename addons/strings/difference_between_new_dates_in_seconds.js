/**
 * Calculate the difference in seconds between now and a future date.
 *
 * @param {string} date - Target date in "YYYY/MM/DD HH:mm:ss" format
 * @returns {Promise<number>} Seconds from now until the target date
 *
 * @example
 * await diffSeconds('2026/06/13 19:00:00');
 * // → 3600 (1 hour from now)
 */

import moment from 'moment';

// ── Calculate seconds between now and a future date ──
// Used for JWT token expiration calculation.
// Input: 'YYYY/MM/DD HH:mm:ss' format.
export default async (date) => {
	const now = moment();
	const target = moment(date, 'YYYY/MM/DD HH:mm:ss');
	return target.diff(now, 'seconds');
};
