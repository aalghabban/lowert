/**
 * List all non-deleted users. Excludes password field.
 * @returns {Promise<Array>} Array of user documents without passwords
 */
import users from '../../modules/user.js';

export default async () => {
	return users.find({ is_deleted: false }).select('-password');
};
