/**
 * Welcome email template — sent when a user registers.
 *
 * @param {object} params
 * @param {string} params.name - User's full name
 * @returns {string} HTML content
 */

export default ({ name }) => {
	const appName = global.configuration.powered_by || 'Lowert';
	const baseUrl = global.configuration.base_url || 'http://localhost:3000';

	return `
	<table width="100%" cellpadding="0" cellspacing="0" style="text-align:center;">
		<tr>
			<td style="padding-bottom: 16px;">
				<h2 style="color: #1a1a2e; font-size: 22px; margin: 0;">Welcome to ${appName}!</h2>
			</td>
		</tr>
		<tr>
			<td style="padding-bottom: 24px;">
				<p style="color: #555; font-size: 15px; margin: 0; line-height: 1.6;">
					Hi <strong>${name}</strong>,
				</p>
				<p style="color: #555; font-size: 15px; margin: 12px 0 0; line-height: 1.6;">
					Your account has been created successfully. You can now sign in and start using ${appName}.
				</p>
			</td>
		</tr>
		<tr>
			<td style="padding-bottom: 24px;">
				<a href="${baseUrl}"
				   style="
						display: inline-block;
						padding: 14px 36px;
						background: linear-gradient(135deg, #1a1a2e, #16213e);
						color: #ffffff;
						text-decoration: none;
						border-radius: 8px;
						font-size: 15px;
						font-weight: 600;
				   ">Sign In</a>
			</td>
		</tr>
		<tr>
			<td>
				<p style="color: #999; font-size: 13px; margin: 0;">
					If you did not create this account, please contact support immediately.
				</p>
			</td>
		</tr>
	</table>`;
};
