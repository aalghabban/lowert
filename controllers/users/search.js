/**
 * Search users by email, full_name, or phone using regex.
 * Results exclude the password field.
 * @param {string} query - Search string
 * @returns {Promise<Array>} Matching user documents
 */
import users from '../../modules/user.js';

export default async (query) => {
	const regex = new RegExp(query, 'i');
	return users
		.find({
			is_deleted: false,
			$or: [
				{ full_name: regex },
				{ email: regex },
				{ phone: regex },
			],
		})
		.select('-password');
};
