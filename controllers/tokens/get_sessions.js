/**
 * Token: get_sessions.
 * @module controllers/tokens/get_sessions
 */
import tokens from '../../modules/token.js';

export default async (identity, type = 'users') => {
	return tokens.find({
		identity,
		type,
		is_active: true,
		is_deleted: false,
	}).sort({ 'created_details.when': -1 });
};
