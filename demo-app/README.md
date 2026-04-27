# CIS Permissions FGA Demo Application

Interactive Next.js demo showcasing OpenFGA authorization with 5 personas and field-level permissions.

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
# Copy the parent .env file or create a new one
cp ../.env .env

# Make sure these are set:
# FGA_STORE_ID=your-store-id
# FGA_API_URL=https://api.us1.fga.dev
# FGA_CLIENT_ID=your-client-id
# FGA_CLIENT_SECRET=your-client-secret
```

### 3. Load Demo Data

```bash
cd seed-data
./load-demo-data.sh
cd ..
```

### 4. Run the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Demo Features

### 5 Personas

1. **Alice (BUSINESS_GETTER)** - Standard employee
   - Sees 8 out of 10 parties (2 confidential excluded)
   - Can read standard fields, sensitive fields masked

2. **Bob (CUSTOMER)** - Customer user
   - Sees only party:12345 (their own)
   - Can read and update own party
   - Other parties return 404

3. **Charlie (SUPER_ADMIN)** - Administrator
   - Sees all 10 parties including confidential
   - Full access to all field levels

4. **Dana (BIDS + MARKETPLACE)** - Multi-role user
   - Demonstrates additive permissions
   - Write access from BIDS, read from MARKETPLACE

5. **Eve (CLIENT_SERVICES)** - Support representative
   - Access to assigned parties
   - Can add notes and update standard fields

### Field-Level Permissions

Each party has 3 field sensitivity levels:

- **Public Fields**: ID, Name, Type (always readable)
- **Standard Fields**: Address, Phone, Email, Contact (role-restricted)
- **Sensitive Fields**: SSN, Tax ID, Credit Score, Bank Account (highly restricted)

### FGA Debug Panel

The debug panel (bottom of screen) shows:
- Live FGA API calls (Check, List Objects)
- Request/response details
- Latency metrics
- Allow/deny results

## Project Structure

```
demo-app/
├── src/
│   ├── pages/
│   │   ├── index.tsx              # Persona selector
│   │   ├── dashboard.tsx          # Party listing
│   │   ├── party/[id].tsx         # Party detail with fields
│   │   └── _app.tsx               # App wrapper
│   ├── lib/
│   │   └── fga-client.ts          # FGA SDK wrapper
│   └── components/
│       ├── PermissionIndicator.tsx # Field permission badges
│       └── FGADebugPanel.tsx      # Live FGA call viewer
├── seed-data/
│   ├── demo-tuples.yaml           # All demo tuples
│   └── load-demo-data.sh          # Load script
├── package.json
└── README.md
```

## How It Works

### Authorization Flow

1. User selects a persona (e.g., Alice - BUSINESS_GETTER)
2. Dashboard checks `can_read` permission for each party
3. Only accessible parties are shown (confidential excluded)
4. Party detail page checks field-level permissions
5. Fields shown/hidden based on sensitivity and role

### FGA Checks

**Object-level check:**
```javascript
const { allowed } = await check({
  user: 'user:alice@example.com',
  relation: 'can_read',
  object: 'party:acme-corp'
});
// Returns: true (BUSINESS_GETTER can read non-confidential parties)
```

**Field-level check:**
```javascript
const { allowed } = await check({
  user: 'user:alice@example.com',
  relation: 'can_read',
  object: 'party_sensitive_fields:acme-corp-sensitive'
});
// Returns: false (BUSINESS_GETTER cannot read sensitive fields)
```

## Development

### Build for Production

```bash
npm run build
npm start
```

### Customize Personas

Edit `src/lib/fga-client.ts` to modify persona configurations.

### Add More Parties

1. Add party to `SAMPLE_PARTIES` in `src/lib/fga-client.ts`
2. Add tuples to `seed-data/demo-tuples.yaml`
3. Reload tuples: `cd seed-data && ./load-demo-data.sh`

## Troubleshooting

### "FGA_STORE_ID environment variable is required"

Make sure `.env` file exists with valid FGA credentials.

### "Authorization denied" for all checks

1. Verify model is deployed: `fga model get --store-id $FGA_STORE_ID`
2. Verify tuples are loaded: `fga tuple read --store-id $FGA_STORE_ID`
3. Check persona userId matches tuples

### Demo shows no parties for any persona

Run the load script again:
```bash
cd seed-data
./load-demo-data.sh
```

## Next Steps

- Explore different personas and compare permissions
- Check the FGA debug panel to see API calls
- Try modifying tuples to grant/revoke access
- Review the authorization model at `../authorization-model.fga`

---

For more information, see the main [README](../README.md) in the parent directory.
