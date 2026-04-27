# CIS r/rw Alignment - Model Refactoring

**Date**: 2026-04-27
**Purpose**: Align FGA model with CIS permission constraints AND FGA best practices

## The CIS Constraint

CIS has only **two action tokens**:
- **r** (read)
- **rw** (read plus write, where "write" covers insert, update, and delete)

**Key rule**: "A standalone `w` is not permitted; **write without read is not expressible**."

## FGA Best Practices

Per OpenFGA documentation:
- **Prefix permissions with `can_`**: Use `can_read`, `can_write` (not `read`, `write`)
- Use present tense for relations: `owner`, `viewer`
- Use singular nouns for types: `document`, `folder`

## FGA Implementation Strategy

We implement CIS's r/rw constraint using FGA's computed relations pattern with proper naming:

```fga
# Define can_write first (who can write)
define can_write: super_admin or service_read_write_all or owner

# Define can_read to include can_write (write implies read)
define can_read: business_getter or bids or marketplace or can_write
```

### Why This Works

When checking if a user can read:
```typescript
// Single check - FGA handles the logic
const canRead = await fga.check({
  user: 'user:alice',
  relation: 'can_read',
  object: 'party:acme-corp'
});
```

If alice has `can_write` permission:
1. FGA evaluates `can_read` relation
2. `can_read` includes `or can_write`
3. Returns `true` ✓

## What Changed

### Before (Incorrect)
```fga
define can_read: super_admin or business_getter or ...
define can_write: super_admin or owner or ...
define can_read_sensitive: super_admin or ... ❌ Third action!
```

**Problems**:
- Three separate permissions (violates r/rw constraint)
- No implicit hierarchy between read and write
- `can_read_sensitive` is a separate action

### After (Correct)
```fga
# Party object
define can_write: super_admin or service_read_write_all or owner
define can_read: business_getter or bids or marketplace or client_services or can_write

# Sensitive fields (separate object)
type party_sensitive_fields
  define can_write: super_admin or service_read_write_all
  define can_read: can_write  # Only writers can read
```

**Benefits**:
- ✅ Only two actions: `can_read` and `can_write`
- ✅ Write implies read (encoded in `can_read` definition)
- ✅ Sensitive access via object separation, not third action
- ✅ Aligns with CIS r/rw semantics
- ✅ Follows FGA naming conventions (`can_` prefix)

## Permission Mapping

| CIS Token | FGA Relation | Check |
|-----------|--------------|-------|
| `r` | `can_read` | `fga.check(user, 'can_read', object)` |
| `rw` | `can_write` (implies read) | `fga.check(user, 'can_write', object)` |

## Field-Level Security

Sensitive fields use **object separation**, not a third action:

```fga
type party
  define can_write: [roles with write]
  define can_read: [roles with read] or can_write

type party_sensitive_fields
  define can_write: super_admin or service_read_write_all
  define can_read: can_write  # Restricted readers
```

**To check sensitive field access**:
```typescript
// Check party_sensitive_fields object, not party with different action
const canReadSensitive = await fga.check({
  user: 'user:alice',
  relation: 'can_read',  // Still just 'can_read'
  object: 'party_sensitive_fields:acme-corp-sensitive'
});
```

## Examples

### Example 1: SUPER_ADMIN (has can_write)
```
Check: fga.check(user:charlie, 'can_read', party:acme-corp)
Model evaluates: can_read = ... or can_write
charlie has can_write? YES
Result: TRUE ✓ (can read because has write)
```

### Example 2: BUSINESS_GETTER (read-only)
```
Check: fga.check(user:alice, 'can_write', party:acme-corp)
Model evaluates: can_write = super_admin or service_read_write_all or owner
alice is business_getter? YES, but not in write list
Result: FALSE ✗ (read-only)

Check: fga.check(user:alice, 'can_read', party:acme-corp)
Model evaluates: can_read = business_getter or ... or can_write
alice is business_getter? YES
Result: TRUE ✓ (can read)
```

### Example 3: Sensitive Fields
```
Check: fga.check(user:alice, 'can_read', party_sensitive_fields:acme-corp-sensitive)
Model evaluates: can_read = can_write
Model evaluates: can_write = super_admin or service_read_write_all
alice is business_getter? Not in list
Result: FALSE ✗ (cannot read sensitive)

Check: fga.check(user:charlie, 'can_read', party_sensitive_fields:acme-corp-sensitive)
Model evaluates: can_read = can_write
Model evaluates: can_write = super_admin or service_read_write_all
charlie is super_admin? YES
Result: TRUE ✓ (can read sensitive)
```

## All Refactored Objects

✅ **party** - `can_read` / `can_write`
✅ **party_alias** - `can_read` / `can_write`
✅ **note** - `can_read` / `can_write`
✅ **phone** - `can_read` / `can_write`
✅ **bidding_agent** - `can_read` / `can_write`
✅ **party_public_fields** - `can_read`
✅ **party_standard_fields** - `can_read` / `can_write`
✅ **party_sensitive_fields** - `can_read` / `can_write`
✅ **bidding_agent_public_fields** - `can_read`
✅ **bidding_agent_standard_fields** - `can_read` / `can_write`
✅ **bidding_agent_sensitive_fields** - `can_read` / `can_write`
✅ **bidding_agent_id_field** - `can_read` / `can_write`
✅ **add_party_alias_request** - `can_read` / `can_write`
✅ **get_party_request** - `can_read`

## Validation

Model validated successfully:
```bash
$ fga model validate --file authorization-model.fga
{"is_valid":true}
```

Test assertions updated in `store.fga.yaml` to use `can_read` and `can_write`.

## Key Takeaways

1. **Two actions only** - `can_read` and `can_write` (matches CIS r/rw)
2. **Write implies read** - encoded via `define can_read: ... or can_write`
3. **Object separation for sensitivity** - not different actions
4. **Single check for read** - application doesn't need to check both
5. **CIS constraint satisfied** - "write without read is not expressible" ✓
6. **FGA best practices** - Uses `can_` prefix for permissions ✓
