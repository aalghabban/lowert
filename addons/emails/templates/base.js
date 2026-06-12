/**
 * Base email HTML layout.
 * Wraps content in a branded template with header, body, and footer.
 *
 * @param {string} content - HTML content for the email body
 * @returns {string} Full HTML email
 */

export default (content) => {
	const appName = global.configuration.powered_by || 'Lowert';
	const year = new Date().getFullYear();

	return `<!DOCTYPE html>
<html>
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<style>
		body {
			font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
			background: #f4f4f7;
			margin: 0;
			padding: 0;
		}
		.container {
			max-width: 600px;
			margin: 40px auto;
			background: #ffffff;
			border-radius: 16px;
			overflow: hidden;
			box-shadow: 0 4px 24px rgba(0,0,0,0.08);
		}
		.header {
			background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
			color: #ffffff;
			padding: 36px 30px;
			text-align: center;
		}
		.header h1 {
			margin: 0;
			font-size: 22px;
			font-weight: 600;
			letter-spacing: 0.5px;
		}
		.header .subtitle {
			margin: 8px 0 0;
			font-size: 13px;
			opacity: 0.8;
		}
		.body {
			padding: 36px 30px;
			color: #333;
			font-size: 15px;
			line-height: 1.6;
		}
		.body p {
			margin: 16px 0;
		}
		.footer {
			padding: 24px 30px;
			text-align: center;
			color: #999;
			font-size: 12px;
			border-top: 1px solid #eee;
			line-height: 1.8;
		}
		.footer a {
			color: #1a1a2e;
			text-decoration: none;
		}
		@media only screen and (max-width: 480px) {
			.container { margin: 20px auto; border-radius: 8px; }
			.header { padding: 24px 20px; }
			.body { padding: 24px 20px; }
		}
	</style>
</head>
<body>
	<div class="container">
		<div class="header">
			<h1>${appName}</h1>
			<p class="subtitle">Secure account management</p>
		</div>
		<div class="body">
			${content}
		</div>
		<div class="footer">
			<p>&copy; ${year} ${appName}. All rights reserved.</p>
			<p>If you did not request this email, please ignore it or contact support.</p>
		</div>
	</div>
</body>
</html>`;
};
