/**
 * Soft-delete a user by setting is_deleted flag.
 * @param {string} id - MongoDB ObjectId
 * @returns {Promise<object|null>} Updated user document
 */
import users from '../../modules/user.js';

export default async (id) => {
	return users.findByIdAndUpdate(id, { $set: { is_deleted: true } }, { new: true });
};
