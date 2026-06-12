/**
 * Update user fields. Uses $set to only modify provided fields.
 * @param {string} id - MongoDB ObjectId
 * @param {object} updates - Fields to update
 * @returns {Promise<object|null>} Updated user document
 */
import users from '../../modules/user.js';

export default async (id, updates) => {
	return users.findByIdAndUpdate(id, { $set: updates }, { new: true });
};
