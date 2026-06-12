# Lowert 🌀

**A ready-to-use Express backend framework** — JWT auth, RBAC, unified messaging, audit logging, full user management, 2FA, webhooks, and Docker support.

> Build your API on a solid foundation — just add your models and controllers.

---

## 🚀 Quick Start

```bash
# 1. Clone & install
git clone <repo> && cd lowert
npm install

# 2. Configure
cp .env.example .env
# Edit DB, MASTER_APPLICATION_KEY, MASTER_USER_EMAIL

# 3. Run
node index.js

# 4. Verify
curl http://localhost:3000/apis/handshake
# See Swagger docs: http://localhost:3000/apis/docs
```

> 💡 First run automatically seeds: master app, master user, 4 groups, 54 permissions, 54 messages.

### Using Docker

```bash
docker compose up -d
```

---

## 🖥 CLI Tool

```bash
node bin/lowert.js <command>

# System
lowert help | version | status
lowert token <key> <secret>

# Users
lowert user:list | user:get <id> | user:create | user:update <id> | user:delete <id> | user:search <q>

# Applications
lowert app:list | app:get <id> | app:create | app:regenerate <id> | app:toggle <id> | app:delete <id>

# Groups & Permissions
lowert group:list | group:create
lowert perm:list | perm:get <id> | perm:create
```

---

## 🏗 Architecture

```
lowert/
├── addons/             # Utilities (bootstrap, email, rate-limit, swagger, webhook dispatcher)
├── bin/                # CLI tools
├── config/             # config.json, init.json (seed data), messages.json
├── controllers/        # Pure business logic (58 files)
├── middlewares/        # Request pipeline (auth chain, wrapper, logger)
├── modules/            # Mongoose schemas (8 models)
├── routers/            # 11 Express routers with inline async handlers
├── tests/              # 97 tests across 9 suites
├── Dockerfile          # Node 20 Alpine
├── docker-compose.yml  # API + MongoDB 7
└── postman/            # Postman collection
```

### Request Pipeline

```
Helmet → CORS → Compression → Rate Limiter → Body Parser → Request ID →
Audit Log → Router → auth(authenticate → authorize → audit) →
Controller → Wrapper → JSON Response
```

### Two-Tier Authentication

| Token | Header | Purpose |
|-------|--------|---------|
| **Application** | `x-app-access-token` | Machine-to-machine (key/secret) |
| **User** | `x-user-access-token` | End user password/OTP login |

---

## 📡 All API Endpoints (54 total)

### 🔐 Auth (12)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/apis/auth/register` | App | Register with email + password |
| POST | `/apis/auth/login` | — | Login with email + password |
| POST | `/apis/auth/otp` | App | Generate OTP (passwordless) |
| POST | `/apis/auth/otp/verify` | App | Verify OTP and login |
| POST | `/apis/auth/forgot-password` | App | Request reset OTP |
| POST | `/apis/auth/reset-password` | App | Reset password with OTP |
| POST | `/apis/auth/logout` | User | Invalidate session |
| POST | `/apis/auth/send-verification` | User | Send email verification code |
| POST | `/apis/auth/verify-email` | User | Verify email with code |
| GET | `/apis/auth/2fa/status` | User | Check 2FA status |
| POST | `/apis/auth/2fa/setup` | User | Generate TOTP secret + QR |
| POST | `/apis/auth/2fa/verify` | User | Verify TOTP & enable |
| POST | `/apis/auth/2fa/disable` | User | Disable 2FA |
| POST | `/apis/auth/2fa/login` | — | Complete 2FA login step |

### 👤 Users (9)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/apis/user` | User | My profile |
| PUT | `/apis/user` | User | Update profile |
| PUT | `/apis/user/password` | User | Change password |
| GET | `/apis/users` | User | List all (admin) |
| POST | `/apis/users` | User | Create user (admin) |
| GET | `/apis/users/search?q=` | User | Search users |
| GET | `/apis/users/:id` | User | Get user by ID |
| PUT | `/apis/users/:id` | User | Update user |
| DELETE | `/apis/users/:id` | User | Delete user |

### 📱 Applications (7)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/apis/applications` | User | Create app |
| GET | `/apis/applications` | User | List apps |
| GET | `/apis/applications/:id` | User | Get app |
| PUT | `/apis/applications/:id` | User | Update app |
| POST | `/apis/applications/:id/regenerate` | User | Regenerate key/secret |
| PATCH | `/apis/applications/:id/status` | User | Activate/deactivate |
| DELETE | `/apis/applications/:id` | User | Delete app |

### 👥 Groups (5) · 🔑 Permissions (5) · 🔑 Tokens (2)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET/POST | `/apis/groups` | User | List/Create groups |
| GET/PUT/DELETE | `/apis/groups/:id` | User | Get/Update/Delete group |
| GET/POST | `/apis/permissions` | User | List/Create permissions |
| GET/PUT/DELETE | `/apis/permissions/:id` | User | Get/Update/Delete permission |
| POST | `/apis/tokens` | — | Create token (key/secret) |
| POST | `/apis/tokens/refresh` | — | Refresh token |

### 📡 Webhooks (5) · 🔌 Sessions (2) · ⚙️ System (5)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET/POST | `/apis/webhooks` | User | List/Create webhooks |
| GET/PUT/DELETE | `/apis/webhooks/:id` | User | Manage webhook |
| GET | `/apis/sessions` | User | List active sessions |
| DELETE | `/apis/sessions/:id` | User | Revoke session |
| GET | `/apis/handshake` | App | Health check |
| GET | `/apis/health` | App | Detailed health (uptime, memory) |
| GET | `/apis/settings` | App | App config |
| GET | `/apis/settings/version` | App | Version |
| POST | `/apis/uploads` | User | Upload file |

---

## 🧩 Adding Your First Feature

A complete example: add a `products` endpoint in 5 steps.

### Step 1: Create the Model

`modules/product.js`
```javascript
import mongoose from 'mongoose';

const product = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true },
    is_active: { type: Boolean, default: true },
    is_deleted: { type: Boolean, default: false },
    created_details: { when: { type: Date, default: Date.now }, who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' } },
    updated_details: [{ when: Date, who: ObjectId, what: Mixed, was: Mixed }],
    deleted_details: { when: Date, who: ObjectId },
});

export default mongoose.model('products', product);
```

### Step 2: Create the Controller

`controllers/products/create.js`
```javascript
import products from '../../modules/product.js';

export default async (data) => {
    return new products(data).save();
};
```

`controllers/products/get.js`
```javascript
import products from '../../modules/product.js';

export default async () => {
    return products.find({ is_deleted: false }).populate('owner', 'email full_name');
};
```

### Step 3: Create the Router with Inline Logic

`routers/products.router.js` — auto-loaded on next startup.
```javascript
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';

const router = express.Router();

// POST /apis/products — Create a product
router.post('/apis/products', auth, async (req, res, next) => {
    try {
        const { default: create } = await import('../controllers/products/create.js');
        req.body.owner = res.locals.authorized.identity;
        res.locals.data = await create(req.body);
    } catch (err) {
        res.locals.error = err.message;
        res.locals.stack_trace = err.stack;
    }
    next();
}, wrapper);

// GET /apis/products — List all products
router.get('/apis/products', auth, async (req, res, next) => {
    try {
        const { default: get } = await import('../controllers/products/get.js');
        res.locals.data = await get();
    } catch (err) {
        res.locals.error = err.message;
        res.locals.stack_trace = err.stack;
    }
    next();
}, wrapper);

export default router;
```

### Step 4: Register the Permission

In `config/init.json`, add to the `permissions` array:
```json
{
    "name": "Create Product", "description": "Create a product",
    "path": "/apis/products", "method": "POST",
    "type": ["Users"], "key": "products.create",
    "is_active": true, "is_deleted": false
},
{
    "name": "Get Products", "description": "List products",
    "path": "/apis/products", "method": "GET",
    "type": ["Users"], "key": "products.get",
    "is_active": true, "is_deleted": false
}
```

Then add `"products.create"` and `"products.get"` to the group permissions in the same file.

### Step 5: Restart

```bash
node index.js
# Your new endpoints are live at POST/GET /apis/products 🎉
```

> 🔁 The router auto-loads — just drop the file in `routers/` and restart.

---

## ⚙️ Configuration

### Environment (`.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MODE` | ✅ | Development | Environment |
| `HTTP_PORT` | ✅ | 3000 | Server port |
| `DB` | ✅ | mongodb://localhost:27017/lowert | MongoDB |
| `MASTER_APPLICATION_KEY` | ✅ | — | Master app key |
| `MASTER_APPLICATION_SECRET` | ✅ | — | Master app secret |
| `MASTER_USER_EMAIL` | ✅ | admin@lowert.local | Admin email |
| `MASTER_USER_PASSWORD` | ✅ | Admin@123456 | Admin password |
| `EMAIL_SERVICE` | ❌ | smtp.fastmail.com | SMTP host |
| `EMAIL_USER/PASS` | ❌ | — | SMTP credentials |
| `DEFAULT_OTP` | ❌ | 333333 | Dev OTP override |

### Default Groups

| Group | Permissions | When to Use |
|-------|-------------|-------------|
| **master** | 54 | Super admin |
| **administrators** | 44 | User & app management |
| **developers** | 20 | API app developers |
| **consumers** | 25 | End users |

---

## 🧪 Test Suite (97 tests)

```bash
npm test                    # Run all 97 tests
npm run test:watch          # Watch mode
```

```
PASS tests/auth.test.js              16 ✓
PASS tests/auth-advanced.test.js      9 ✓ (2 ⏭️)
PASS tests/users.test.js             13 ✓
PASS tests/applications.test.js       7 ✓
PASS tests/groups.test.js            12 ✓
PASS tests/middleware.test.js        12 ✓
PASS tests/rbac-validation.test.js   14 ✓
PASS tests/sessions-tokens.test.js    9 ✓
PASS tests/webhooks.test.js           9 ✓
───────────────────────────────────────────────
9/9 Suites — 95 passed, 2 skipped 🎉
```

---

## 📋 API Response Format

```json
{
    "code": "1200",
    "http_code": 200,
    "is_error": false,
    "is_technical_error": false,
    "developer_message": "Request completed successfully.",
    "user_message": [
        { "language": "en", "message": "Operation completed successfully." },
        { "language": "ar", "message": "تمت العملية بنجاح." }
    ],
    "data": { ... },
    "stack_trace": null,
    "identity": "user_id"
}
```

### Key Error Codes

| Code | HTTP | Meaning |
|------|------|---------|
| 1200 | 200 | Success |
| 0000 | 404 | Not found |
| 1424 | 400 | Missing parameters |
| 1434 | 401 | Invalid credentials |
| 1450 | 403 | Access denied (RBAC) |
| 1451 | 401 | Token expired |
| 1461 | 429 | Account locked |
| 1462 | 400 | Weak password |
| 1500 | 500 | Server error |

---

## 🛡 Security Features

- ✅ Helmet security headers (XSS, clickjack, MIME sniff)
- ✅ Rate limiting (100/15min, auth: 20/15min)
- ✅ bcrypt password hashing
- ✅ HMAC-SHA256 signed JWT tokens
- ✅ Account lockout after N failed attempts
- ✅ TOTP two-factor authentication
- ✅ RBAC group-based permission control
- ✅ Input validation (express-validator)
- ✅ Input masking in audit logs
- ✅ Graceful shutdown with MongoDB disconnect
- ✅ 7-day log retention with auto-cleanup

---

## 📚 Documentation

| Resource | Location |
|----------|----------|
| Swagger UI | `GET /apis/docs` |
| Postman | `postman/lowert.postman_collection.json` |
| CLI | `node bin/lowert.js help` |
| Full Code Reference | `docs/Code Reference.md` |
| Architecture Concept | `docs/Architecture Concept.md` |

---

## 📦 Deploy

```bash
# Docker
docker compose up -d

# npm publish
npm version patch
npm publish
```

---

📄 **License:** ISC — Free to use, modify, and distribute.
