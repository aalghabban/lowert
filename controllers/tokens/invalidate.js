/**
 * Token: invalidate.
 * @module controllers/tokens/invalidate
 */
import tokens from '../../modules/token.js';

export default async (accessToken) => {
	const result = await tokens.findOneAndUpdate(
		{
			access_token: { $in: [accessToken] },
			is_active: true,
			is_deleted: false,
		},
		{ $set: { is_active: false } },
		{ new: true },
	);

	return result;
};
