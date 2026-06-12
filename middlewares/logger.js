/**
 * Audit logger middleware for express-requests-logger.
 * Writes full request/response details to {uuid}.yml files.
 * @module middlewares/logger
 */
import fs from 'fs';
import yaml from 'yaml';
import jsonParser from '../addons/strings/json_parser.js';

export const info = (details) => {
	const logDir = `${process.cwd()}/logs`;
	if (!fs.existsSync(logDir)) {
		fs.mkdirSync(logDir, { recursive: true });
	}

	const requestId = details.request?.headers?.['x-request-id'] || 'unknown';

	fs.writeFileSync(
		`${logDir}/${requestId}.yml`,
		yaml.stringify({
			request_id: requestId,
			request: {
				headers: details.request?.headers || {},
				method: details.request?.method || 'UNKNOWN',
				timestamp: details.request?.timestamp || new Date().toISOString(),
				timestamp_ms: details.request?.timestamp_ms || Date.now(),
				url: details.request?.path || '',
				url_route: details.request?.url_route || '',
				query: details.request?.query || {},
				body: jsonParser(details.request?.body || {}),
			},
			response: {
				status: details.response?.status_code || 0,
				timestamp: details.response?.timestamp || '',
				elapsed: details.response?.elapsed || '',
				header: details.response?.header || {},
				body: jsonParser(details.response?.body || {}),
			},
		}),
		'utf8',
	);
};
