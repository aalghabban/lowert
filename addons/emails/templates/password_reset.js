/**
 * Password reset request email template.
 *
 * @param {object} params
 * @param {string} params.name - User's full name
 * @param {string} params.otpCode - Reset verification code
 * @param {string} params.expiry - Code expiry duration
 * @returns {string} HTML content
 */

export default ({ name, otpCode, expiry }) => {
	return `
	<table width="100%" cellpadding="0" cellspacing="0" style="text-align:center;">
		<tr>
			<td style="padding-bottom: 16px;">
				<div style="font-size: 48px; margin-bottom: 8px;">🔄</div>
				<h2 style="color: #1a1a2e; font-size: 20px; margin: 0;">Password Reset Request</h2>
			</td>
		</tr>
		<tr>
			<td style="padding-bottom: 20px;">
				<p style="color: #555; font-size: 15px; margin: 0; line-height: 1.6;">
					Hi <strong>${name}</strong>,
				</p>
				<p style="color: #555; font-size: 15px; margin: 12px 0 0; line-height: 1.6;">
					We received a request to reset your password. Use the code below to complete the process.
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
					If you did not request this, please ignore this email.<br>
					Your password will remain unchanged.
				</p>
			</td>
		</tr>
	</table>`;
};
