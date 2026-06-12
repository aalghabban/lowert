/**
 * TOTP Two-Factor Authentication
 *
 * Uses otplib for TOTP generation and verification.
 * Generates QR code data URLs for authenticator app setup.
 *
 * @module controllers/auth/totp
 */

import { generateSecret as totpGenerateSecret, verify as totpVerify } from 'otplib';
import qrcode from 'qrcode';
import users from '../../modules/user.js';

const APP_NAME = () => global.configuration?.powered_by || 'Lowert';

/**
 * Generate a TOTP secret and corresponding QR code for authenticator app setup.
 * The secret is stored temporarily until the user verifies the first code.
 *
 * @param {object} user - Mongoose user document (must have email)
 * @returns {Promise<{secret: string, qrcode: string, otpauth: string}>}
 *   secret: Base32-encoded TOTP secret
 *   qrcode: data:image/png;base64 QR code URL
 *   otpauth: otpauth:// URI for manual setup
 */
export async function generateSecret(user) {
	const secret = totpGenerateSecret();
	const otpauth = `otpauth://totp/${APP_NAME()}:${user.email}?secret=${secret}&issuer=${APP_NAME()}`;
	const qrDataUrl = await qrcode.toDataURL(otpauth);

	return { secret, qrcode: qrDataUrl, otpauth };
}

/**
 * Verify a 6-digit TOTP code against a stored secret.
 * Wraps otplib.verify() with safe error handling.
 *
 * @param {string} token - 6-digit code from authenticator app
 * @param {string} secret - Base32 TOTP secret stored for the user
 * @returns {Promise<boolean>} true if token is valid
 */
export async function verifyToken(token, secret) {
	try {
		const r = await totpVerify({ token, secret });
		return typeof r === 'boolean' ? r : r.valid;
	} catch {
		return false;
	}
}

/**
 * Enable TOTP 2FA for a user by saving the secret and setting the enabled flag.
 *
 * @param {string} userId - MongoDB ObjectId of the user
 * @param {string} secret - Verified TOTP secret to store
 * @returns {Promise<object>} Updated user document
 */
export async function enable2FA(userId, secret) {
	return users.findByIdAndUpdate(userId, {
		$set: {
			'totp.secret': secret,
			'totp.enabled': true,
			'totp.setup_at': new Date(),
		},
	}, { new: true });
}

/**
 * Disable TOTP 2FA for a user by clearing the secret and setting the enabled flag.
 *
 * @param {string} userId - MongoDB ObjectId of the user
 * @returns {Promise<object>} Updated user document
 */
export async function disable2FA(userId) {
	return users.findByIdAndUpdate(userId, {
		$set: {
			'totp.secret': null,
			'totp.enabled': false,
		},
	}, { new: true });
}

/**
 * Check whether a user has TOTP 2FA enabled.
 *
 * @param {object} user - Mongoose user document
 * @returns {Promise<boolean>} true if 2FA is active
 */
export async function is2FAEnabled(user) {
	return user.totp?.enabled === true;
}
