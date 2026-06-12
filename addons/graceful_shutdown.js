/**
 * Graceful Shutdown — safely stop the server on SIGTERM/SIGINT.
 *
 * Usage:
 *   import gracefulShutdown from './graceful_shutdown.js';
 *   const server = app.listen(port);
 *   gracefulShutdown(server);
 *
 * @param {http.Server|https.Server} server - The HTTP server instance
 */

import mongoose from 'mongoose';

export default (server) => {
	// ── Shutdown handler ──
	// 1. Close HTTP server (stop accepting new requests)
	// 2. Disconnect from MongoDB (flush pending writes)
	// 3. Force exit after 10s if graceful shutdown hangs
	const shutdown = async (signal) => {
		console.log(`\n⚠️  Received ${signal}. Shutting down gracefully...`);

		server.close(() => {
			console.log('✅ HTTP server closed');
		});

		try {
			await mongoose.disconnect();
			console.log('✅ MongoDB disconnected');
		} catch { /* ignore */ }

		// Force exit after 10s if graceful shutdown hangs
		setTimeout(() => {
			console.error('⚠️  Forced exit after timeout');
			process.exit(1);
		}, 10000).unref();

		process.exit(0);
	};

	process.on('SIGTERM', () => shutdown('SIGTERM'));
	process.on('SIGINT', () => shutdown('SIGINT'));
};
