# Manacitra Health Data Cron Setup (oradev)

This document describes how to set up the automated health data collection on `oradev` that feeds the Manacitra infrastructure map.

## Architecture Overview

```
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Gatus     │────▶│  push-health │────▶│  Cloudflare KV   │────▶│  Portfolio      │
│  (oradev)   │     │  -to-kv.mjs  │     │  (manacitra:health)│     │  Worker         │
└─────────────┘     └─────────────┘     └──────────────────┘     └─────────────────┘
  (port 8080)         (cron, 5 min)        (global edge)          (API endpoint)
```

## Prerequisites on oradev

1. **Node.js 18+** (for native fetch)
2. **Gatus running** on `http://localhost:8080`
3. **Cloudflare API Token** with `Workers KV:Write` permission
4. **KV Namespace ID**: `34ee03d19291422a80aabeb309143e2d`
5. **Account ID**: `58282ee997b7a801c27e7d0276f9ae8e`

## Setup Steps

### 1. Create Cloudflare API Token

1. Go to https://dash.cloudflare.com/profile/api-tokens
2. Create Custom Token:
   - **Permissions**: `Account > Workers KV Storage > Edit`
   - **Account Resources**: Include your account (`sdachary`)
   - **TTL**: No expiration (or rotate periodically)

### 2. Store Credentials Securely

Add to `/opt/narad/.env` (or your preferred secrets location):

```bash
# Cloudflare credentials for Manacitra health push
CF_ACCOUNT_ID=58282ee997b7a801c27e7d0276f9ae8e
CF_API_TOKEN=your-token-here
KV_NAMESPACE_ID=34ee03d19291422a80aabeb309143e2d
```

**Never commit these to git!**

### 3. Deploy the Push Script

```bash
# Copy script to oradev
scp /home/deepak/Work/portfolio/scripts/push-health-to-kv.mjs oradev:/opt/manacitra/

# On oradev, make executable
chmod +x /opt/manacitra/push-health-to-kv.mjs
```

### 4. Test the Script

```bash
# On oradev
cd /opt/manacitra
source /opt/narad/.env
node push-health-to-kv.mjs
```

Expected output:
```
Fetching health from Gatus...
Transforming data...
Found 28 services
Pushing to Cloudflare KV...
Successfully pushed health data to KV
```

### 5. Set Up Cron Job

```bash
# On oradev, edit crontab
crontab -e

# Add this line (runs every 5 minutes)
*/5 * * * * /usr/bin/node /opt/manacitra/push-health-to-kv.mjs >> /var/log/manacitra-health.log 2>&1
```

### 6. Verify in Portfolio

After the first cron run, visit:
- https://sdachary.github.io/manacitra.html
- The health indicators should now show real-time data from Gatus

## Troubleshooting

### Gatus not returning expected format

The script tries multiple endpoints:
1. `/api/status` (JSON)
2. `/api/health` (JSON)
3. `/` (HTML parsing)

If Gatus changed its API, update `push-health-to-kv.mjs` `fetchGatusHealth()` function.

### Cron not running

Check logs:
```bash
tail -f /var/log/manacitra-health.log
```

Common issues:
- Node.js not in PATH: use full path `/usr/bin/node`
- Environment variables not loaded: source `.env` in script or use systemd
- Permission denied: `chmod +x push-health-to-kv.mjs`

### KV not updating

Verify the API token has correct permissions:
- Account > Workers KV Storage > Edit
- Correct account selected

Test manually:
```bash
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/58282ee997b7a801c27e7d0276f9ae8e/storage/kv/namespaces/34ee03d19291422a80aabeb309143e2d/values/manacitra:health" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"test": {"online": true, "checkedAt": "2026-01-01T00:00:00.000Z"}}'
```

## Monitoring

The worker caches data for 5 minutes. To force refresh:
```
https://portfolio-worker.sdachary-582.workers.dev/api/manacitra?refresh=1
```

Check cache status:
```
https://portfolio-worker.sdachary-582.workers.dev/api/health
```

## Security Notes

- API token only has KV write access (not read, not other resources)
- Token stored only on oradev (not in repo, not in GitHub Actions)
- KV namespace is dedicated to Manacitra only
- Health data is non-sensitive (service up/down, latency)