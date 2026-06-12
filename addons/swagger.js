/**
 * Swagger/OpenAPI — auto-generated API documentation.
 *
 * Serves at: GET /apis/docs
 * JSON spec at: GET /apis/docs.json
 *
 * @param {import('express').Application} app - Express app instance
 */

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
	definition: {
		openapi: '3.0.0',
		info: {
			title: 'Lowert API',
			version: '2.0.0',
			description: 'Lowert Framework — Full API reference',
		},
		servers: [
			{ url: 'http://localhost:3000', description: 'Development' },
		],
		components: {
			securitySchemes: {
				AppToken: {
					type: 'apiKey',
					in: 'header',
					name: 'x-app-access-token',
					description: 'Application-level access token',
				},
				UserToken: {
					type: 'apiKey',
					in: 'header',
					name: 'x-user-access-token',
					description: 'User-level access token',
				},
			},
			schemas: {
				Error: {
					type: 'object',
					properties: {
						code: { type: 'string' },
						http_code: { type: 'integer' },
						is_error: { type: 'boolean' },
						developer_message: { type: 'string' },
						data: { type: 'object', nullable: true },
					},
				},
				Success: {
					type: 'object',
					properties: {
						code: { type: 'string', example: '1200' },
						http_code: { type: 'integer', example: 200 },
						is_error: { type: 'boolean', example: false },
						data: { type: 'object' },
					},
				},
			},
		},
		paths: {
			'/apis/handshake': {
				get: {
					tags: ['System'],
					summary: 'Health check',
					security: [{ AppToken: [] }],
					responses: { 200: { description: 'OK' } },
				},
			},
			'/apis/auth/register': {
				post: {
					tags: ['Auth'],
					summary: 'Register a new user',
					security: [{ AppToken: [] }],
					requestBody: {
						content: { 'application/json': {
							schema: { type: 'object', properties: {
								email: { type: 'string' },
								password: { type: 'string' },
								full_name: { type: 'string' },
							}},
						}},
					},
					responses: { 200: { description: 'User registered' } },
				},
			},
			'/apis/auth/login': {
				post: {
					tags: ['Auth'],
					summary: 'Login with email + password',
					requestBody: {
						content: { 'application/json': {
							schema: { type: 'object', properties: {
								email: { type: 'string' },
								password: { type: 'string' },
							}},
						}},
					},
					responses: { 200: { description: 'Login successful' } },
				},
			},
			'/apis/auth/otp': {
				post: {
					tags: ['Auth'],
					summary: 'Generate OTP for passwordless login',
					security: [{ AppToken: [] }],
					requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' } } } } } },
					responses: { 200: { description: 'OTP sent' } },
				},
			},
			'/apis/auth/otp/verify': {
				post: {
					tags: ['Auth'],
					summary: 'Verify OTP and receive tokens',
					security: [{ AppToken: [] }],
					requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, code: { type: 'string' } } } } } },
					responses: { 200: { description: 'Login successful' } },
				},
			},
			'/apis/auth/forgot-password': {
				post: {
					tags: ['Auth'],
					summary: 'Request password reset OTP',
					security: [{ AppToken: [] }],
					requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' } } } } } },
					responses: { 200: { description: 'Reset code sent' } },
				},
			},
			'/apis/auth/reset-password': {
				post: {
					tags: ['Auth'],
					summary: 'Reset password with OTP',
					security: [{ AppToken: [] }],
					requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, code: { type: 'string' }, new_password: { type: 'string' } } } } } },
					responses: { 200: { description: 'Password reset' } },
				},
			},
			'/apis/auth/logout': {
				post: {
					tags: ['Auth'],
					summary: 'Logout — invalidate tokens',
					security: [{ UserToken: [] }],
					responses: { 200: { description: 'Logged out' } },
				},
			},
			'/apis/user': {
				get: { tags: ['Users'], summary: 'Get my profile', security: [{ UserToken: [] }], responses: { 200: { description: 'Profile' } } },
				put: { tags: ['Users'], summary: 'Update my profile', security: [{ UserToken: [] }], responses: { 200: { description: 'Updated' } } },
			},
			'/apis/user/password': {
				put: { tags: ['Users'], summary: 'Change password', security: [{ UserToken: [] }], responses: { 200: { description: 'Changed' } } },
			},
			'/apis/users': {
				get: { tags: ['Users'], summary: 'List all users (admin)', security: [{ UserToken: [] }], responses: { 200: { description: 'User list' } } },
				post: { tags: ['Users'], summary: 'Create user (admin)', security: [{ UserToken: [] }], responses: { 200: { description: 'Created' } } },
			},
			'/apis/users/search': {
				get: { tags: ['Users'], summary: 'Search users', security: [{ UserToken: [] }], parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'Results' } } },
			},
			'/apis/users/{id}': {
				get: { tags: ['Users'], summary: 'Get user by ID', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'User' } } },
				put: { tags: ['Users'], summary: 'Update user', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
				delete: { tags: ['Users'], summary: 'Delete user', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
			},
			'/apis/tokens': {
				post: { tags: ['Tokens'], summary: 'Create access token', requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { key: { type: 'string' }, secret: { type: 'string' } } } } } }, responses: { 200: { description: 'Token created' } } },
			},
			'/apis/tokens/refresh': {
				post: { tags: ['Tokens'], summary: 'Refresh access token', requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { refresh_token: { type: 'string' } } } } } }, responses: { 200: { description: 'Token refreshed' } } },
			},
			'/apis/applications': {
				get: { tags: ['Applications'], summary: 'List applications', security: [{ UserToken: [] }], responses: { 200: { description: 'List' } } },
				post: { tags: ['Applications'], summary: 'Create application', security: [{ UserToken: [] }], responses: { 200: { description: 'Created' } } },
			},
			'/apis/applications/{id}': {
				get: { tags: ['Applications'], summary: 'Get application', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Details' } } },
				put: { tags: ['Applications'], summary: 'Update application', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
				delete: { tags: ['Applications'], summary: 'Delete application', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
			},
			'/apis/applications/{id}/regenerate': {
				post: { tags: ['Applications'], summary: 'Regenerate credentials', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Regenerated' } } },
			},
			'/apis/applications/{id}/status': {
				patch: { tags: ['Applications'], summary: 'Toggle active status', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Toggled' } } },
			},
			'/apis/groups': {
				get: { tags: ['Groups'], summary: 'List groups', security: [{ UserToken: [] }], responses: { 200: { description: 'List' } } },
				post: { tags: ['Groups'], summary: 'Create group', security: [{ UserToken: [] }], responses: { 200: { description: 'Created' } } },
			},
			'/apis/groups/{id}': {
				get: { tags: ['Groups'], summary: 'Get group', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Details' } } },
				put: { tags: ['Groups'], summary: 'Update group', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
				delete: { tags: ['Groups'], summary: 'Delete group', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
			},
			'/apis/permissions': {
				get: { tags: ['Permissions'], summary: 'List permissions', security: [{ UserToken: [] }], responses: { 200: { description: 'List' } } },
				post: { tags: ['Permissions'], summary: 'Create permission', security: [{ UserToken: [] }], responses: { 200: { description: 'Created' } } },
			},
			'/apis/permissions/{id}': {
				get: { tags: ['Permissions'], summary: 'Get permission', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Details' } } },
				put: { tags: ['Permissions'], summary: 'Update permission', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
				delete: { tags: ['Permissions'], summary: 'Delete permission', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
			},
			'/apis/sessions': {
				get: { tags: ['Sessions'], summary: 'List active sessions', security: [{ UserToken: [] }], responses: { 200: { description: 'Session list' } } },
			},
			'/apis/sessions/{id}': {
				delete: { tags: ['Sessions'], summary: 'Revoke a session', security: [{ UserToken: [] }], parameters: [{ name: 'id', in: 'path', schema: { type: 'string' } }], responses: { 200: { description: 'Revoked' } } },
			},
			'/apis/settings': {
				get: { tags: ['System'], summary: 'Get app settings', security: [{ AppToken: [] }], responses: { 200: { description: 'Settings' } } },
			},
			'/apis/settings/version': {
				get: { tags: ['System'], summary: 'Get version', security: [{ AppToken: [] }], responses: { 200: { description: 'Version' } } },
			},
			'/apis/uploads': {
				post: { tags: ['System'], summary: 'Upload a file', security: [{ UserToken: [] }], responses: { 200: { description: 'Uploaded' } } },
			},
		},
	},
	apis: [],
};

export const spec = swaggerJsdoc(options);

/**
 * Mount Swagger UI on the Express app.
 * @param {import('express').Application} app
 */
// ─────────────────────────────────────────────
// Mount Swagger UI on the Express app.
// Serves interactive docs at GET /apis/docs
// and raw JSON spec at GET /apis/docs.json
// ─────────────────────────────────────────────
export const mountSwagger = (app) => {
	app.use('/apis/docs', swaggerUi.serve, swaggerUi.setup(spec, {
		customSiteTitle: 'Lowert API Docs',
		customfavIcon: '',
	}));

	app.get('/apis/docs.json', (req, res) => {
		res.json(spec);
	});

	console.log('📖 Swagger docs: /apis/docs');
};
