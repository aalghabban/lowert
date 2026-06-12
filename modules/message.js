/**
 * Unified message model.
 * Maps error/success codes to HTTP responses with multi-language messages.
 * @module modules/message
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Message Schema: Unified response templates.
// - code: Unique identifier (e.g., '1200' for success).
// - http_code: HTTP status code for the response.
// - user_message: Array of per-language message objects.
// - developer_message: Technical description for API consumers.
// ─────────────────────────────────────────────
const schema = new mongoose.Schema({
	code: { type: String, required: true, unique: true },

	http_code: { type: Number, required: true },

	is_error: { type: Boolean, required: true },

	is_technical_error: { type: Boolean, required: true },

	developer_message: { type: String, required: true },

	path: { type: String, required: false },

	user_message: [
		{
			language: { type: String, required: true },
			message: { type: String, required: true },
		},
	],

	stack_trace: { type: String, required: false },

	data: { type: mongoose.Schema.Types.Mixed, required: false },
});

export default mongoose.model('messages', schema);
