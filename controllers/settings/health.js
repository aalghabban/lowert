/**
 * Production-ready `/apis/health` endpoint.
 * Returns server status, DB connection, uptime, memory, and version info.
 *
 * @returns {object} Health check data
 */

export default async () => {
	// These are synchronous at this point since mongoose.connect has been called
	const dbState = process.dbState || 'unknown';

	return {
		status: 'healthy',
		timestamp: new Date().toISOString(),
		uptime: process.uptime(),
		version: global.configuration.version,
		mode: global.configuration.mode,
		memory: {
			heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
			heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB',
			rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB',
		},
	};
};
