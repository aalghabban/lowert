/**
 * Email Service — Send templated emails via nodemailer.
 *
 * Supported email types:
 *   - login_otp       → OTP code for passwordless login
 *   - password_reset  → OTP code for resetting password
 *   - welcome         → New user registration
 *   - login_notification → Alert on new sign-in
 *   - password_changed   → Confirmation of password change
 *
 * @param {string} to - Recipient email address
 * @param {string} type - Email template type (see above)
 * @param {object} data - Template data (varies by type)
 * @returns {Promise<void>}
 */

import { createTransport } from 'nodemailer';
import baseLayout from './templates/base.js';
import otpTemplate from './templates/otp.js';
import welcomeTemplate from './templates/welcome.js';
import loginNotificationTemplate from './templates/login_notification.js';
import passwordResetTemplate from './templates/password_reset.js';
import passwordChangedTemplate from './templates/password_changed.js';

// ─────────────────────────────────────────────
// Available email template types:
// - login_otp       → OTP code for passwordless login
// - password_reset  → OTP code for resetting password
// - welcome         → New user registration welcome
// - login_notification → Alert on new sign-in
// - password_changed   → Confirmation of password change
// ─────────────────────────────────────────────
const APP_NAME = () => global.configuration?.powered_by || 'Lowert';

const TEMPLATES = {
	login_otp: {
		subject: () => 'Your verification code',
		render: (data) => otpTemplate({ ...data, purpose: 'login' }),
	},
	password_reset: {
		subject: () => 'Reset your password',
		render: (data) => passwordResetTemplate(data),
	},
	welcome: {
		subject: () => 'Welcome to ' + APP_NAME(),
		render: (data) => welcomeTemplate(data),
	},
	login_notification: {
		subject: () => 'New sign-in to your account',
		render: (data) => loginNotificationTemplate(data),
	},
	password_changed: {
		subject: () => 'Your password has been changed',
		render: (data) => passwordChangedTemplate(data),
	},
};

export default async (to, type, data = {}) => {
	const config = TEMPLATES[type];
	if (!config) {
		throw new Error(`Unknown email template type: "${type}". Available: ${Object.keys(TEMPLATES).join(', ')}`);
	}

	const transport = createTransport({
		host: global.configuration.email.service,
		port: Number(global.configuration.email.port),
		secure: Number(global.configuration.email.port) === 465,
		auth: {
			user: global.configuration.email.user,
			pass: global.configuration.email.pass,
		},
	});

	const htmlContent = config.render(data);
	const fullHtml = baseLayout(htmlContent);

	await transport.sendMail({
		from: global.configuration.email.from,
		to,
		subject: config.subject(),
		html: fullHtml,
	});
};

/**
 * List of available email template types.
 */
export const EMAIL_TYPES = Object.keys(TEMPLATES);
