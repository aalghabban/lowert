/**
 * Password changed confirmation email template.
 *
 * @param {object} params
 * @param {string} params.name - User's full name
 * @param {string} params.time - When the change occurred
 * @param {string} params.ip - IP address of the request
 * @returns {string} HTML content
 */

export default ({ name, time, ip }) => {
	const appName = global.configuration.powered_by || 'Lowert';

	return `
	<table width="100%" cellpadding="0" cellspacing="0" style="text-align:center;">
		<tr>
			<td style="padding-bottom: 16px;">
				<div style="font-size: 48px; margin-bottom: 8px;">✓</div>
				<h2 style="color: #1a1a2e; font-size: 20px; margin: 0;">Password Changed Successfully</h2>
			</td>
		</tr>
		<tr>
			<td style="padding-bottom: 20px;">
				<p style="color: #555; font-size: 15px; margin: 0; line-height: 1.6;">
					Hi <strong>${name}</strong>,
				</p>
				<p style="color: #555; font-size: 15px; margin: 12px 0 0; line-height: 1.6;">
					Your ${appName} account password was changed successfully.
				</p>
			</td>
		</tr>
		<tr>
			<td style="padding: 16px 0;">
				<table width="100%" cellpadding="8" cellspacing="0" style="background: #f8f8fa; border-radius: 10px; font-size: 14px;">
					<tr>
						<td style="color: #888; width: 100px; padding-left: 20px;">Time</td>
						<td style="color: #333; font-weight: 500;">${time}</td>
					</tr>
					<tr>
						<td style="color: #888; width: 100px; padding-left: 20px;">IP Address</td>
						<td style="color: #333; font-weight: 500;">${ip}</td>
					</tr>
				</table>
			</td>
		</tr>
		<tr>
			<td style="padding-top: 16px;">
				<p style="color: #999; font-size: 13px; margin: 0;">
					If you did not make this change, please contact support immediately.
				</p>
			</td>
		</tr>
	</table>`;
};
