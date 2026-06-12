/**
 * Connect to MongoDB using the connection string from global.configuration.
 *
 * @returns {Promise<void>}
 * @throws {Error} If the connection fails
 */

import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Connect to MongoDB using the connection string
// from global.configuration.connection_string.
// Called at startup; throws if connection fails.
// ─────────────────────────────────────────────
export default async () => {
	try {
		await mongoose.connect(global.configuration.connection_string);
		console.log('✅ Connected to MongoDB');
	} catch (err) {
		console.error('❌ MongoDB connection error:', err.message);
		throw err;
	}
};
