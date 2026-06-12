/**
 * Add a duration to the current time and return a formatted timestamp.
 *
 * @param {number} duration - Amount of time to add
 * @param {string} unit - Time unit (minutes, hours, days, etc.)
 * @returns {Promise<string>} Formatted timestamp "YYYY/MM/DD HH:mm:ss"
 *
 * @example
 * await addToCurrentTime(10, 'minutes');
 * // → "2026/06/12 19:27:00"
 */
import moment from 'moment';

export default async (duration, unit) => {
	return moment().add(duration, unit).format('YYYY/MM/DD HH:mm:ss');
};
