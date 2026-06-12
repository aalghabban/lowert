/**
 * Permission model.
 * Maps API paths+methods to permission keys with auth type (Applications/Users).
 * @module modules/permission
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Permission Schema: Maps API endpoints to access control.
// - path: Express route pattern (e.g., '/apis/users/:id').
// - method: HTTP verb (GET, POST, PUT, DELETE, PATCH).
// - type: ['Applications'] or ['Users'] — determines token tier.
// - key: Unique identifier (e.g., 'users.get').
// ─────────────────────────────────────────────
const permission = new mongoose.Schema({
	name: {
		type: String,
		required: [true, '1464'],
	},

	description: {
		type: String,
		required: [true, '1465'],
	},

	path: {
		type: String,
		required: [true, '1466'],
	},

	type: {
		type: [String],
		required: [true, '1467'],
	},

	method: {
		type: String,
		required: [true, '1468'],
	},

	key: {
		type: String,
		required: [true, '1469'],
		unique: true,
	},

	is_active: {
		type: Boolean,
		default: true,
	},

	is_deleted: {
		type: Boolean,
		default: false,
	},

	is_listed: {
		type: Boolean,
		default: true,
	},

	created_details: {
		when: { type: Date, default: Date.now },
		who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
	},

	updated_details: {
		type: [
			{
				when: { type: Date, default: Date.now },
				who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
				what: { type: mongoose.Schema.Types.Mixed, default: null },
				was: { type: mongoose.Schema.Types.Mixed, default: null },
			},
		],
	},

	deleted_details: {
		type: {
			when: { type: Date, default: Date.now },
			who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
		},
	},
});

permission.index({ key: 1 }, { unique: true });
permission.index({ path: 1, method: 1 });

export default mongoose.model('permissions', permission);
