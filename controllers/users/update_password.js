/**
 * Change user password. Requires current password verification.
 * @param {string} userId - MongoDB ObjectId
 * @param {string} currentPassword - Existing password for verification
 * @param {string} newPassword - New password to set
 * @returns {Promise<boolean>} true on success
 * @throws 1432 - User not found
 * @throws 1434 - Current password incorrect
 * @throws 1460 - No password set
 */
import users from '../../modules/user.js';
import saltPassword from '../../addons/strings/salt_password.js';
import compareHash from '../../addons/strings/compare_hash.js';

export default async (userId, currentPassword, newPassword) => {
	const user = await users.findById(userId);
	if (!user) {
		throw new Error('1432');
	}

	if (!user.password) {
		throw new Error('1460');
	}

	const isValid = await compareHash(currentPassword, user.password);
	if (!isValid) {
		throw new Error('1434');
	}

	const salted = await saltPassword(newPassword);
	user.password = salted.password;
	await user.save();

	return true;
};
