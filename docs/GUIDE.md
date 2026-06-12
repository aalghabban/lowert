# Lowert Developer Guide

## Adding Your First Business Logic

This guide walks through adding a complete `products` CRUD feature — from model to live API — in 5 minutes.

---

## The Pattern

Every feature follows the same 3-file structure:

```
1. modules/product.js         ──→  Mongoose schema (data structure)
2. controllers/products/*.js  ──→  Pure business logic (no HTTP)
3. routers/products.router.js ──→  Route + inline async handler
```

**No service layer.** No boilerplate. Just drop 3 files and restart.

---

## Step 1: Create the Model

`modules/product.js`

```javascript
import mongoose from 'mongoose';

const product = new mongoose.Schema({
    name: { type: String, required: true },          // Product name
    price: { type: Number, required: true },          // Product price
    owner: {                                          // Who created this
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true,
    },
    // ── Soft delete support ──
    is_active: { type: Boolean, default: true },
    is_deleted: { type: Boolean, default: false },

    // ── Automatic audit fields ──
    // The auth/audit.js middleware fills these automatically
    created_details: {
        when: { type: Date, default: Date.now },
        who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
    },
    updated_details: [{
        when: Date, who: ObjectId,
        what: { type: mongoose.Schema.Types.Mixed },
        was: { type: mongoose.Schema.Types.Mixed },
    }],
    deleted_details: {
        when: Date,
        who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
    },
});

export default mongoose.model('products', product);
```

---

## Step 2: Create the Controller

Controllers are **pure functions** — they take data, query the database, and return results or throw errors. No `req`, no `res`, no HTTP awareness.

### Create

`controllers/products/create.js`

```javascript
import products from '../../modules/product.js';

/**
 * Create a new product.
 * @param {object} data - { name, price, owner, ... }
 * @returns {Promise<object>} Saved product document
 */
export default async (data) => {
    return new products(data).save();
};
```

### List

`controllers/products/get.js`

```javascript
import products from '../../modules/product.js';

/**
 * List all non-deleted products with their owners.
 * @returns {Promise<Array>} Product documents
 */
export default async () => {
    return products.find({ is_deleted: false }).populate('owner', 'email full_name');
};
```

### Delete

`controllers/products/delete.js`

```javascript
import products from '../../modules/product.js';

/**
 * Soft-delete a product by ID.
 * @param {string} id - MongoDB ObjectId
 * @returns {Promise<object|null>} Updated product or null
 */
export default async (id) => {
    return products.findByIdAndUpdate(id, { $set: { is_deleted: true } }, { new: true });
};
```

---

## Step 3: Create the Router

Routers contain both the route definition AND the request handling logic inline. No separate service file needed.

`routers/products.router.js`

```javascript
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';

const router = express.Router();

// ── POST /apis/products — Create a product ──
router.post('/apis/products', auth, async (req, res, next) => {
    try {
        // Dynamic import — only loaded when this endpoint is hit
        const { default: create } = await import('../controllers/products/create.js');
        req.body.owner = res.locals.authorized.identity;
        res.locals.data = await create(req.body);
    } catch (err) {
        res.locals.error = err.message;
        res.locals.stack_trace = err.stack;
    }
    next();  // Pass to wrapper which builds the JSON response
}, wrapper);

// ── GET /apis/products — List all products ──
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

// ── DELETE /apis/products/:id — Delete a product ──
router.delete('/apis/products/:id', auth, async (req, res, next) => {
    try {
        const { default: deleteProduct } = await import('../controllers/products/delete.js');
        const product = await deleteProduct(req.params.id);
        if (!product || product.is_deleted) throw new Error('1448'); // Not found
        res.locals.data = { message: 'Product deleted' };
    } catch (err) {
        res.locals.error = err.message;
        res.locals.stack_trace = err.stack;
    }
    next();
}, wrapper);

export default router;
```

### Router Pattern Explained

| Part | Purpose |
|------|---------|
| `auth` | Middleware that verifies JWT + checks RBAC |
| `async (req, res, next) => { try { ... } catch { ... } }` | Inline handler replaces a separate service layer |
| `await import(...)` | Dynamic import — controller loaded on first request |
| `res.locals.data = ...` | Success data that the wrapper transforms into JSON |
| `res.locals.error = ...` | Error code that the wrapper looks up in messages.json |
| `next()` | Pass control to the wrapper |
| `wrapper` | Builds unified JSON response, logs, sends HTTP |

---

## Step 4: Register the Permission

In `config/init.json`, add to the `permissions` array:

```json
{
    "name": "Create Product",
    "description": "Create a new product",
    "path": "/apis/products",
    "method": "POST",
    "type": ["Users"],
    "key": "products.create",
    "is_active": true,
    "is_deleted": false
},
{
    "name": "Get Products",
    "description": "List all products",
    "path": "/apis/products",
    "method": "GET",
    "type": ["Users"],
    "key": "products.get",
    "is_active": true,
    "is_deleted": false
},
{
    "name": "Delete Product",
    "description": "Delete a product",
    "path": "/apis/products/:id",
    "method": "DELETE",
    "type": ["Users"],
    "key": "products.delete",
    "is_active": true,
    "is_deleted": false
}
```

Add the permission keys to the groups that should have access:

```json
{
    "name": "consumers",
    "permissions": [
        "handshake", "uploads", "auth.login", "...",
        "products.create",
        "products.get"
    ]
}
```

---

## Step 5: Restart the Server

```bash
node index.js
```

Your new endpoints are live:

```
POST   /apis/products   →  Create product
GET    /apis/products   →  List products
DELETE /apis/products/:id →  Delete product
```

**The router was auto-loaded** — no server configuration needed.

---

## Seed Data (Optional)

Add default products to `config/init.json`:

```json
{
    "products": [
        { "name": "Sample Product", "price": 99.99 }
    ]
}
```

Create an init controller:

`controllers/products/init.js`

```javascript
import products from '../../modules/product.js';

export default async () => {
    const list = global.init.products || [];
    for (const item of list) {
        const exists = await products.findOne({ name: item.name });
        if (!exists) await new products(item).save();
    }
};
```

Register it in `server.js`:

```javascript
import initProducts from './controllers/products/init.js';
// In the start function, after initMessages:
await initProducts();
```

---

## The Auth/RBAC Flow (What Happens on Every Request)

```
Request → Router → auth middleware:
  1. authenticate.js: Read x-user-access-token → JWT verify → DB lookup
  2. authorize.js: Fetch user's group → Check permission match
  3. audit.js: Add audit fields (who, when)
Your handler → Controller → Wrapper → Response
```

| If ... | Returns |
|--------|---------|
| Token missing | 401 — code 1542 |
| Token expired/invalid | 401 — code 1451 |
| No permission defined | 404 — code 1449 |
| Group lacks permission | 403 — code 1450 |
| Everything OK | 200 — code 1200 with your data |

---

## Router Auto-Load System

The web server scans `routers/` at startup and imports every `.js` file.  
Just drop your router file in and restart — no registration needed.

**Exception:** `not_found.router.js` is the global 404 handler.

---

## Error Codes You Can Use

| Code | HTTP | When to Use |
|------|------|-------------|
| 1424 | 400 | Missing/invalid input |
| 1432 | 404 | Entity not found |
| 1448 | 404 | Resource not found (generic) |
| 1500 | 500 | Unexpected error |

Throw with: `throw new Error('1424');`  
The wrapper automatically looks up the message and builds the response.

---

## Testing Your New Feature

```bash
# Run all tests
npm test

# Run specific test file
npm test -- --testPathPattern=products

# Watch mode
npm run test:watch
```

Tests use mongodb-memory-server — no external MongoDB needed.

---

## Directory Quick Reference

```
modules/             → Your Mongoose models (data structure)
controllers/         → Your business logic (pure functions)
routers/             → Your routes + inline handlers (auto-loaded)
config/init.json     → Your permissions + seed data
config/messages.json → Your custom error/success messages
tests/               → Your Jest tests
```
