/**
 * Compare a plaintext value against a bcrypt hash.
 *
 * @param {string} data - Plaintext value to compare
 * @param {string} hash - bcrypt hash to compare against
 * @returns {Promise<boolean>} Whether the value matches the hash
 */

import bcrypt from 'bcrypt';

// ── Compare plaintext value against bcrypt hash ──
// Used for password verification and OTP validation.
export default async (data, hash) => {
	return bcrypt.compare(data, hash);
};
