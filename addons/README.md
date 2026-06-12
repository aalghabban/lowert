# Lowert Addons — Framework Utilities

| File | Purpose | Used By |
|------|---------|---------|
| `bootstrap.js` | Load .env, config, seed data into global scope | `server.js` |
| `connect.js` | MongoDB connection via Mongoose | `server.js`, tests |
| `web_server.js` | Express server setup, router loading, audit, CORS | `server.js` |
| `get_message_by_code.js` | Fetch unified message by error code | `middlewares/wrapper.js`, `routers/not_found.router.js` |
| `add_to_current_time.js` | Timestamp arithmetic with moment.js | `controllers/otps/create.js` |
| `emails/send_email.js` | Send OTP emails via nodemailer | `routers/auth.router.js` |
| `emails/otp_temp.js` | HTML email template for OTP | `addons/emails/send_email.js` |
| `strings/compare_hash.js` | bcrypt compare (plaintext vs hash) | `controllers/tokens/create.js`, `controllers/auth/*.js` (6 total) |
| `strings/salt_password.js` | bcrypt hash generation | `controllers/applications/init.js`, `controllers/users/*.js` (3 total) |
| `strings/difference_between_new_dates_in_seconds.js` | Date diff calculation for JWT expiry | `controllers/tokens/*.js` |
| `strings/json_parser.js` | Safe deep-clone via JSON parse/stringify | `middlewares/logger.js` |
