/**
 * Find a user by MongoDB ObjectId.
 * @param {string} id - MongoDB ObjectId
 * @returns {Promise<object|null>} User document or null
 */
import users from '../../modules/user.js';

export default async (id) => {
	return users.findById(id);
};
