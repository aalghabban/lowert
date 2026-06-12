/**
 * Expired Token Cleanup — periodically remove expired/inactive tokens.
 *
 * Runs on server startup and every 24 hours thereafter.
 * Tokens older than the configured refresh token expiry are hard-deleted.
 *
 * @param {number} [retentionDays=30] - Keep tokens for N days past expiry
 */

const DEFAULT_RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

let intervalHandle = null;

export const startTokenCleanup = async (retentionDays = 30) => {
	const retentionMs = retentionDays * 24 * 60 * 60 * 1000;

	const cleanup = async () => {
		try {
			const { default: tokens } = await import('../modules/token.js');
			const cutoff = new Date(Date.now() - retentionMs);

			const result = await tokens.deleteMany({
				$or: [
					{ is_active: false, 'created_details.when': { $lt: cutoff } },
					{ is_deleted: true, 'created_details.when': { $lt: cutoff } },
				],
			});

			if (result.deletedCount > 0) {
				console.log(`🧹 Token cleanup: removed ${result.deletedCount} expired token(s)`);
			}
		} catch (err) {
			console.warn('⚠️ Token cleanup failed:', err.message);
		}
	};

	// Run immediately, then every 24 hours
	await cleanup();
	intervalHandle = setInterval(cleanup, 24 * 60 * 60 * 1000);
};

export const stopTokenCleanup = () => {
	if (intervalHandle) {
		clearInterval(intervalHandle);
		intervalHandle = null;
	}
};
