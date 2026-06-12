# Lowert API Reference

## Base URL

```
http://localhost:3000
```

## Authentication

Two token types used as HTTP headers:

| Header | Type | When |
|--------|------|------|
| `x-app-access-token` | Application token | Machine-to-machine |
| `x-user-access-token` | User token | User-authenticated actions |

### Getting an Application Token

```bash
POST /apis/tokens
Content-Type: application/json

{
    "key": "your-app-key",
    "secret": "your-app-secret"
}
```

Response:
```json
{
    "code": "1200",
    "data": {
        "access_token": "eyJ...",
        "refresh_token": "eyJ...",
        "max_age_access_token": 28800,
        "max_age_refresh_token": 2592000,
        "version": "2.0.0"
    }
}
```

---

## Auth Endpoints

### Register

Create a new user account with email and password.

```http
POST /apis/auth/register
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | ✅ | User email address |
| password | string | ✅ | Password (min 8 chars, upper, lower, number, special) |
| full_name | string | ✅ | User's full name |
| phone | string | ❌ | Phone number |

**Response `200`:**
```json
{
    "id": "user_object_id",
    "email": "user@example.com",
    "full_name": "User Name",
    "token": {
        "access_token": "eyJ...",
        "refresh_token": "eyJ...",
        "max_age_access_token": 28800,
        "max_age_refresh_token": 2592000
    }
}
```

---

### Login (Password)

Authenticate with email and password.

```http
POST /apis/auth/login
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | ✅ | User email |
| password | string | ✅ | User password |

**Response `200`:**
```json
{
    "id": "user_id",
    "email": "user@example.com",
    "full_name": "User Name",
    "phone": "0500000000",
    "profile_image": null,
    "about": "",
    "token": {
        "access_token": "eyJ...",
        "refresh_token": "eyJ...",
        "max_age_access_token": 28800,
        "max_age_refresh_token": 2592000
    },
    "group": {
        "_id": "group_id",
        "name": "consumers",
        "key": "consumers",
        "permissions": [...]
    }
}
```

---

### Generate OTP (Passwordless Login Step 1)

Send a one-time password to the user's email.

```http
POST /apis/auth/otp
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | ✅ | User email |

**Response `200`:**
```json
{
    "user": "user_id",
    "email": "user@example.com"
}
```

---

### Verify OTP (Passwordless Login Step 2)

Complete login by verifying the OTP code.

```http
POST /apis/auth/otp/verify
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | ✅ | User email |
| code | string | ✅ | OTP code (use `333333` in development) |

**Response `200`:** Same as Login response with user data + token.

---

### Forgot Password

Request a password reset code.

```http
POST /apis/auth/forgot-password
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | ✅ | User email |

**Response `200`:** (Always returns success for security)
```json
{
    "message": "If the email exists, a reset code has been sent"
}
```

---

### Reset Password

Reset password using the OTP code.

```http
POST /apis/auth/reset-password
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | ✅ | User email |
| code | string | ✅ | OTP code |
| new_password | string | ✅ | New password |

**Response `200`:**
```json
{
    "message": "Password reset successfully"
}
```

---

### Logout

Invalidate all active tokens for the current user.

```http
POST /apis/auth/logout
x-user-access-token: <token>
```

**Response `200`:**
```json
{
    "message": "Logged out successfully"
}
```

---

## User Endpoints

### Get My Profile

```http
GET /apis/user
x-user-access-token: <token>
```

**Response `200`:**
```json
{
    "id": "user_id",
    "email": "user@example.com",
    "full_name": "User Name",
    "phone": "0500000000",
    "profile_image": null,
    "about": "",
    "is_email_verified": true,
    "last_login": "2025-01-01T00:00:00.000Z",
    "created_at": "2025-01-01T00:00:00.000Z"
}
```

---

### Update My Profile

```http
PUT /apis/user
x-user-access-token: <token>
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| full_name | string | ❌ | New full name |
| phone | string | ❌ | New phone number |
| about | string | ❌ | Bio/about text |
| profile_image | string | ❌ | Profile image URL |

---

### Change Password

```http
PUT /apis/user/password
x-user-access-token: <token>
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| current_password | string | ✅ | Current password |
| new_password | string | ✅ | New password |

---

### List All Users (Admin)

```http
GET /apis/users
x-user-access-token: <token>
```

### Create User (Admin)

```http
POST /apis/users
x-user-access-token: <token>
Content-Type: application/json

{
    "email": "newuser@example.com",
    "password": "Password@123",
    "full_name": "New User",
    "group_key": "consumers"
}
```

### Get User By ID (Admin)

```http
GET /apis/users/:id
x-user-access-token: <token>
```

### Update User (Admin)

```http
PUT /apis/users/:id
x-user-access-token: <token>
Content-Type: application/json

{
    "full_name": "Updated Name",
    "is_active": true,
    "group_key": "admins"
}
```


### Search Users (Admin)

Search users by email, name, or phone.

```http
GET /apis/users/search?q=john
x-user-access-token: <token>
```

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| q | string | ✅ | Search query (case-insensitive) |

**Response:**
```json
{
    "code": "1200",
    "data": [
        {
            "_id": "user_id",
            "email": "john@example.com",
            "full_name": "John Doe",
            "phone": "0500000000"
        }
    ]
}
```

---

### Delete User (Admin)

```http
DELETE /apis/users/:id
x-user-access-token: <token>
```

---

## Token Endpoints

### Create Token

```http
POST /apis/tokens
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| key | string | ✅ | Application key |
| secret | string | ✅ | Application secret |

---

### Refresh Token

```http
POST /apis/tokens/refresh
Content-Type: application/json
```

**Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| refresh_token | string | ✅ | Refresh token from previous login |

---

## Application Endpoints

All require `x-user-access-token`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/apis/applications` | Create app with key/secret |
| GET | `/apis/applications` | List all apps |
| GET | `/apis/applications/:id` | Get app by ID |
| PUT | `/apis/applications/:id` | Update app |
| DELETE | `/apis/applications/:id` | Soft-delete app |
| POST | `/apis/applications/:id/regenerate` | Regenerate API key/secret |
| PATCH | `/apis/applications/:id/status` | Activate or deactivate app |

---

## System Endpoints

### Handshake

```http
GET /apis/handshake
x-app-access-token: <token>
```

**Response:**
```json
{
    "message": "Lowert API is running",
    "version": "2.0.0",
    "powered_by": "Lowert"
}
```

---

### Get Settings

```http
GET /apis/settings
x-app-access-token: <token>
```

---

### Get Version

```http
GET /apis/settings/version
x-app-access-token: <token>
```

---

### Get All Permissions

```http
GET /apis/permissions
x-user-access-token: <token>
```

### Create Permission

```http
POST /apis/permissions
x-user-access-token: <token>
Content-Type: application/json

{
    "name": "Permission Name",
    "description": "Description",
    "path": "/apis/my-endpoint",
    "method": "GET",
    "type": ["Users"],
    "key": "my.permission.key"
}
```

### Get Permission By ID

```http
GET /apis/permissions/:id
x-user-access-token: <token>
```

### Update Permission

```http
PUT /apis/permissions/:id
x-user-access-token: <token>
Content-Type: application/json
```

### Delete Permission

```http
DELETE /apis/permissions/:id
x-user-access-token: <token>
```

---

### Get All Groups

```http
GET /apis/groups
x-user-access-token: <token>
```

### Create Group

```http
POST /apis/groups
x-user-access-token: <token>
Content-Type: application/json

{
    "name": "Group Name",
    "description": "Group description",
    "key": "group-key",
    "permissions": ["permission.key1", "permission.key2"]
}
```

### Get Group By ID

```http
GET /apis/groups/:id
x-user-access-token: <token>
```

### Update Group

```http
PUT /apis/groups/:id
x-user-access-token: <token>
Content-Type: application/json
```

### Delete Group

```http
DELETE /apis/groups/:id
x-user-access-token: <token>
```

---

### Upload File

```http
POST /apis/uploads
x-user-access-token: <token>
Content-Type: multipart/form-data

file: <binary>
```

---

## Error Responses

All errors follow the same structure:

```json
{
    "code": "1434",
    "http_code": 401,
    "is_error": true,
    "is_technical_error": false,
    "developer_message": "Invalid password or OTP code.",
    "user_message": [
        { "language": "en", "message": "Invalid credentials. Please try again." },
        { "language": "ar", "message": "بيانات الدخول غير صحيحة. حاول مرة أخرى." }
    ],
    "path": null,
    "stack_trace": null,
    "data": null,
    "identity": null
}
```

### Common Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| 1200 | 200 | Success |
| 0000 | 404 | Resource not found |
| 1408 | 400 | Invalid JSON body |
| 1422 | 401 | Application key not found |
| 1423 | 401 | Application secret mismatch |
| 1424 | 400 | Missing required parameters |
| 1425 | 409 | Email already registered |
| 1432 | 404 | User not found |
| 1433 | 400 | No active OTP found |
| 1434 | 401 | Invalid credentials |
| 1435 | 400 | OTP expired |
| 1437 | 401 | Invalid/expired refresh token |
| 1447 | 401 | No valid token provided |
| 1449 | 404 | No permission definition |
| 1450 | 403 | Access denied |
| 1451 | 401 | Token expired/invalid |
| 1461 | 429 | Account locked |
| 1462 | 400 | Weak password |
| 1500 | 500 | Internal server error |


---

## 🖥 CLI Reference

Lowert includes a full administration CLI via `node bin/lowert.js`.

### System Commands

```
node bin/lowert.js help
node bin/lowert.js version
node bin/lowert.js status
node bin/lowert.js token <key> <secret>
```

### User Management

```
node bin/lowert.js user:list
node bin/lowert.js user:get <id>
node bin/lowert.js user:create
node bin/lowert.js user:update <id>
node bin/lowert.js user:delete <id>
node bin/lowert.js user:search <query>
```

### Application Management

```
node bin/lowert.js app:list
node bin/lowert.js app:get <id>
node bin/lowert.js app:create
node bin/lowert.js app:regenerate <id>
node bin/lowert.js app:toggle <id>
node bin/lowert.js app:delete <id>
```

### Group & Permission Management

```
node bin/lowert.js group:list
node bin/lowert.js group:create
node bin/lowert.js perm:list
node bin/lowert.js perm:get <id>
node bin/lowert.js perm:create
```
