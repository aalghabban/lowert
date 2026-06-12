/**
 * Token: get_by_access_token.
 * @module controllers/tokens/get_by_access_token
 */
import jwt from 'jsonwebtoken';
import tokens from '../../modules/token.js';

export default async (accessToken) => {
	const decoded = jwt.decode(accessToken);
	if (!decoded || !decoded.identity || !decoded.type) {
		return null;
	}

	const token = await tokens.findOne({
		access_token: { $in: [accessToken] },
		is_active: true,
		is_deleted: false,
	});

	if (!token) {
		return null;
	}

	return {
		identity: token.identity,
		type: token.type,
		_id: token._id,
	};
};
