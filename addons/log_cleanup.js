/**
 * Log Cleanup — periodically remove old audit log files.
 *
 * Deletes YAML log files older than the configured retention period.
 * Runs on server startup and every 24 hours thereafter.
 *
 * @param {number} [retentionDays=7] - Keep logs for N days (default: 7)
 */

import fs from 'fs';
import path from 'path';

const LOG_DIR = './logs';
const LOG_FILE = './logs.txt';
const DEFAULT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const startLogCleanup = (retentionDays = 7) => {
	const retentionMs = retentionDays * 24 * 60 * 60 * 1000;

	// ── Delete .yml log files older than retention period ──
	const cleanup = () => {
		if (!fs.existsSync(LOG_DIR)) return;

		const now = Date.now();
		let deleted = 0;

		const files = fs.readdirSync(LOG_DIR);
		for (const file of files) {
			if (!file.endsWith('.yml')) continue;
			const filePath = path.join(LOG_DIR, file);
			try {
				const stat = fs.statSync(filePath);
				if (now - stat.mtimeMs > retentionMs) {
					fs.unlinkSync(filePath);
					deleted++;
				}
			} catch { /* skip locked files */ }
		}

		// Also clean logs.txt
		if (fs.existsSync(LOG_FILE)) {
			try {
				const stat = fs.statSync(LOG_FILE);
				if (now - stat.mtimeMs > retentionMs) {
					fs.unlinkSync(LOG_FILE);
				}
			} catch { /* ignore */ }
		}

		if (deleted > 0) {
			console.log(`🧹 Log cleanup: removed ${deleted} old log file(s)`);
		}
	};

	// Run immediately, then every 24 hours
	cleanup();
	setInterval(cleanup, 24 * 60 * 60 * 1000);

	console.log(`🧹 Log retention: ${retentionDays} days (cleaning every 24h)`);
};
