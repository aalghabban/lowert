/**
 * OTP verification email template.
 *
 * @param {object} params
 * @param {string} params.otpCode - The one-time password
 * @param {string} params.expiry - Expiry duration text (e.g. "5 minutes")
 * @param {string} [params.purpose] - Purpose of the OTP (e.g. "login", "password reset")
 * @returns {string} HTML content
 */

export default ({ otpCode, expiry, purpose = 'verification' }) => {
	const actionText = {
		'login': 'sign in to your account',
		'password_reset': 'reset your password',
		'verify_email': 'verify your email address',
		'change_email': 'change your email address',
	};

	return `
	<table width="100%" cellpadding="0" cellspacing="0" style="text-align:center;">
		<tr>
			<td style="padding-bottom: 20px;">
				<h2 style="color: #1a1a2e; font-size: 20px; margin: 0;">Verification Code</h2>
				<p style="color: #666; font-size: 14px; margin: 8px 0 0;">
					Use the code below to ${actionText[purpose] || purpose}.
				</p>
			</td>
		</tr>
		<tr>
			<td style="padding: 10px 0 20px;">
				<div style="
					display: inline-block;
					font-size: 42px;
					font-weight: bold;
					letter-spacing: 10px;
					color: #1a1a2e;
					padding: 20px 30px;
					background: #f4f4f7;
					border-radius: 12px;
					font-family: 'SF Mono', 'Courier New', monospace;
				">${otpCode}</div>
			</td>
		</tr>
		<tr>
			<td>
				<p style="color: #999; font-size: 13px; margin: 0;">
					This code expires in <strong>${expiry}</strong>.
				</p>
				<p style="color: #999; font-size: 13px; margin: 16px 0 0;">
					If you did not request this code, someone may be trying to access your account.<br>
					Please ignore this email and ensure your password is secure.
				</p>
			</td>
		</tr>
	</table>`;
};
