/**
 * Otps: create.
 * @module controllers/otps/create
 */
import otpGenerator from 'otp-generator';
import otps from '../../modules/otp.js';
import addToCurrentTime from '../../addons/add_to_current_time.js';

export default async (details) => {
	let code;

	if (global.configuration.mode === 'Development' && global.configuration.otp.development_code) {
		code = global.configuration.otp.development_code;
	} else {
		code = otpGenerator.generate(global.configuration.otp.length, {
			upperCaseAlphabets: false,
			lowerCaseAlphabets: false,
			specialChars: false,
			digits: true,
		});
	}

	let expirationDate = await addToCurrentTime(
		global.configuration.otp.duration,
		'minutes',
	);

	let otp = {
		user: details.user,
		code: code,
		used_for: details.used_for,
		expiration_date: expirationDate,
		is_used: false,
		is_expired: false,
	};

	await new otps(otp).save();

	return code;
};
