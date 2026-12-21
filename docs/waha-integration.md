# WAHA Integration

Set `WAHA_BASE_URL`, `WAHA_API_KEY`, `WAHA_SESSION`, and `WAHA_WEBHOOK_SECRET` in `.env`. When unset, the client operates in safe `MOCK_SENT` mode and logs every message to PostgreSQL with idempotency protection.
