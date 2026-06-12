/**
 * Hash a password using bcrypt with the configured salt rounds.
 *
 * @param {string} password - Plaintext password
 * @returns {Promise<{password: string, salt: string}>} Object containing hashed password and salt
 */

import bcrypt from 'bcrypt';

// ── Hash a password with bcrypt ──
// Uses globally configured salt rounds.
// Returns { password (hash), salt }.
export default async (password) => {
	const salt = await bcrypt.genSalt(global.configuration.password.salt_round);

	return {
		password: await bcrypt.hash(password, salt),
		salt,
	};
};
