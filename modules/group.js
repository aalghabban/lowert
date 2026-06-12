/**
 * Group (RBAC role) model.
 * Contains name, key (unique), and array of permission ObjectIds.
 * @module modules/group
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Group Schema: RBAC role definition.
// - name: Human-readable role name.
// - key: Unique identifier (e.g., 'master', 'consumers').
// - permissions: Array of ObjectId references to Permission docs.
// ─────────────────────────────────────────────
const group = new mongoose.Schema({
	name: {
		type: String,
		required: [true, '1459'],
	},

	description: {
		type: String,
		required: [true, '1460'],
	},

	key: {
		type: String,
		required: [true, '1461'],
		unique: true,
	},

	permissions: [
		{
			type: mongoose.Schema.Types.ObjectId,
			ref: 'permissions',
		},
	],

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

group.index({ key: 1 }, { unique: true });

export default mongoose.model('groups', group);
