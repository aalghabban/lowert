/**
 * Logout user by deactivating all their active tokens.
 * @param {object} authorized - { identity, type }
 * @returns {Promise<{message}>}
 */
import invalidateToken from '../tokens/invalidate.js';

export default async (authorized) => {
	if (!authorized || !authorized._id) {
		return { message: 'Logged out' };
	}

	// Invalidate all active tokens for this identity
	const { default: tokens } = await import('../../modules/token.js');
	await tokens.updateMany(
		{ identity: authorized.identity, type: authorized.type, is_active: true },
		{ $set: { is_active: false } },
	);

	return { message: 'Logged out successfully' };
};
