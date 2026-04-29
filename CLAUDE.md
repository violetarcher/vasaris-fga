# Vasaris FGA Demo Project

## Overview
This is a proof-of-concept demonstrating OpenFGA (Fine-Grained Authorization) for Vasaris CIS (Client Information System) permissions. The project includes an authorization model, test cases, and a Next.js demo application.

## Project Structure
```
vasaris-fga/
├── authorization-model.fga    # OpenFGA DSL model
├── store.fga.yaml             # Store config, tuples, and test cases
├── data/tuples.json           # Backup of tuples
└── demo-app/                  # Next.js demo application
    ├── src/pages/             # Page components
    ├── src/components/        # UI components
    ├── src/lib/               # FGA client and API utilities
    └── .env.local             # FGA credentials (not in git)
```

## Authorization Patterns Demonstrated

1. **RBAC** - Role-based access via `resource_type` grants (e.g., BUSINESS_GETTER role gets party access)
2. **ReBAC** - Relationship-based access (assignee for employees, owner for customers)
3. **ABAC** - Attribute-based with `is_restricted` context blocking global role grants
4. **Field-Level** - Sensitivity tiers (public, standard, sensitive fields)
5. **Temporal** - Time-limited access with `is_not_expired` condition

## Demo Personas

| Persona | User ID | Roles | Access Pattern |
|---------|---------|-------|----------------|
| Alice | `user:alice` | BUSINESS_GETTER | Assignee to ACME Corp |
| Bob | `user:bob` | CUSTOMER | Owner of globex-portal |
| Charlie | `user:charlie` | SUPER_ADMIN | Full access via restricted_reader |
| Dana | `user:dana` | BIDS, MARKETPLACE | Assignee to Tech Startup |
| Eve | `user:eve` | CLIENT_SERVICES | Access to notes and phones |
| Frank | `user:frank` | TEMP_ACCESS | Temporal access to Tech Startup |

## Sample Parties

- `party:acme-corp` - Business, non-confidential
- `party:tech-startup` - Business, non-confidential
- `party:globex-portal` - Individual (Bob's self-service record)
- `party:confidential-client` - Business, confidential (requires restricted_reader)

## Key Implementation Details

### Temporal Access (Frank)
Frank demonstrates time-limited access using the `is_not_expired` condition:
```fga
condition is_not_expired(current_time: timestamp, expiry: timestamp) {
  current_time < expiry
}

type party
  relations
    define temp_reader: [user with is_not_expired]
```

The demo UI allows granting/revoking Frank's access with a button on his persona card.

### Conditional Tuple Deletion
When deleting conditional tuples, the condition name must be included:
```typescript
await deleteTuples([{
  user: 'user:frank',
  relation: 'temp_reader',
  object: 'party:tech-startup',
  condition: { name: 'is_not_expired' }, // Required!
}]);
```

### ABAC Context
All FGA checks pass context parameters:
- `is_restricted: boolean` - Blocks global role grants when true
- `current_time: string` - ISO timestamp for temporal checks

## Running the Demo

```bash
cd demo-app
npm install
npm run dev
# Open http://localhost:3000
```

## FGA CLI Commands

```bash
# Run model tests
fga model test --tests store.fga.yaml

# Deploy model changes
fga store write --file authorization-model.fga

# Sync tuples
fga tuple write --file data/tuples.json
```

## Environment Variables (demo-app/.env.local)

```
FGA_STORE_ID=01KQ7PQ067F277AA84FRHJ9HWG
FGA_API_URL=https://api.us1.fga.dev
FGA_CLIENT_ID=<client_id>
FGA_CLIENT_SECRET=<client_secret>
FGA_MODEL_ID=01KQDDNWJXQJ095W6KNN71KNRJ
```

**Important:** When deploying model changes, update `FGA_MODEL_ID` with the new model ID from the deployment output.

## Common Issues

1. **Permissions not reflecting model changes** - Update `FGA_MODEL_ID` in `.env.local` after deploying model changes
2. **Conditional tuple delete fails silently** - Include `condition: { name: '...' }` in delete request
3. **Webpack cache issues** - Run `rm -rf demo-app/.next` and restart dev server
