/**
 * Otps: get_by_user_usedfor.
 * @module controllers/otps/get_by_user_usedfor
 */
import otps from '../../modules/otp.js';

export default async (details) => {
	return otps.findOne({
		user: details.user._id,
		used_for: details.used_for,
		is_used: false,
		is_expired: false,
	});
};
