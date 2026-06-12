/**
 * Create a new user. Hashes password with bcrypt before saving.
 * @param {object} userData - User fields (email, password, full_name, group, etc.)
 * @returns {Promise<object>} Created user document
 */
import users from '../../modules/user.js';
import saltPassword from '../../addons/strings/salt_password.js';

export default async (userData) => {
	if (userData.password) {
		const salted = await saltPassword(userData.password);
		userData.password = salted.password;
	}

	return new users(userData).save();
};
