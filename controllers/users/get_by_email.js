/**
 * Find a user by email (case-insensitive).
 * @param {string} email - User email
 * @returns {Promise<object|null>} User document or null
 */
import users from '../../modules/user.js';

export default async (email) => {
	return users.findOne({ email: email.toLowerCase(), is_deleted: false });
};
