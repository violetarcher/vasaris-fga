# FGA Dashboard Test Assertions

Use these test cases in the FGA Dashboard at https://dashboard.fga.dev

## How to Test in Dashboard

1. Go to https://dashboard.fga.dev
2. Select your store: `01KQ7PQ067F277AA84FRHJ9HWG`
3. Go to the "Playground" or "Check" tab
4. Enter the test cases below
5. Click "Run" to see results

---

## Test Suite

### 1. RBAC Tests - Role-Based Access Control

#### Test 1.1: SUPER_ADMIN has full access
```
User: user:charlie@example.com
Relation: can_read
Object: party:acme-corp
Expected: ✅ YES
```

```
User: user:charlie@example.com
Relation: can_read
Object: party:confidential-client-a
Expected: ✅ YES
```

#### Test 1.2: BUSINESS_GETTER can read standard parties
```
User: user:alice@example.com
Relation: can_read
Object: party:acme-corp
Expected: ✅ YES
```

```
User: user:alice@example.com
Relation: can_write
Object: party:acme-corp
Expected: ❌ NO (read-only)
```

#### Test 1.3: BUSINESS_GETTER cannot access confidential parties
```
User: user:alice@example.com
Relation: can_read
Object: party:confidential-client-a
Expected: ❌ NO
```

```
User: user:alice@example.com
Relation: can_read
Object: party:confidential-client-b
Expected: ❌ NO
```

---

### 2. ReBAC Tests - Customer Self-Access

#### Test 2.1: Customer Bob owns and can access party:12345
```
User: customer:12345
Relation: owner
Object: party:12345
Expected: ✅ YES
```

```
User: customer:12345
Relation: can_read
Object: party:12345
Expected: ✅ YES
```

```
User: customer:12345
Relation: can_write
Object: party:12345
Expected: ✅ YES
```

#### Test 2.2: Customer Bob can access notes owned by their party
```
User: customer:12345
Relation: can_read
Object: note:note-001-party-12345
Expected: ✅ YES
```

```
User: customer:12345
Relation: can_write
Object: note:note-001-party-12345
Expected: ✅ YES
```

#### Test 2.3: Customer Bob CANNOT access other parties
```
User: customer:12345
Relation: can_read
Object: party:acme-corp
Expected: ❌ NO
```

```
User: customer:12345
Relation: can_read
Object: note:note-001-acme-corp
Expected: ❌ NO
```

---

### 3. Field-Level Access Tests

#### Test 3.1: BUSINESS_GETTER can read standard fields but NOT sensitive
```
User: user:alice@example.com
Relation: can_read
Object: party_standard_fields:acme-corp-standard
Expected: ✅ YES
```

```
User: user:alice@example.com
Relation: can_read
Object: party_sensitive_fields:acme-corp-sensitive
Expected: ❌ NO
```

```
User: user:alice@example.com
Relation: can_write
Object: party_standard_fields:acme-corp-standard
Expected: ❌ NO (read-only)
```

#### Test 3.2: SUPER_ADMIN can access ALL field levels
```
User: user:charlie@example.com
Relation: can_read
Object: party_standard_fields:acme-corp-standard
Expected: ✅ YES
```

```
User: user:charlie@example.com
Relation: can_read
Object: party_sensitive_fields:acme-corp-sensitive
Expected: ✅ YES
```

```
User: user:charlie@example.com
Relation: can_write
Object: party_sensitive_fields:acme-corp-sensitive
Expected: ✅ YES
```

#### Test 3.3: Customer Bob can read standard fields of owned party
```
User: customer:12345
Relation: can_read
Object: party_standard_fields:12345-standard
Expected: ✅ YES
```

```
User: customer:12345
Relation: can_write
Object: party_standard_fields:12345-standard
Expected: ✅ YES (owner can write)
```

#### Test 3.4: Customer Bob CANNOT read sensitive fields (restricted)
```
User: customer:12345
Relation: can_read
Object: party_sensitive_fields:12345-sensitive
Expected: ❌ NO (even owners can't see SSN, etc.)
```

---

### 4. Multi-Role Tests - Additive Permissions

#### Test 4.1: Dana has BIDS + MARKETPLACE roles
```
User: user:dana@example.com
Relation: can_read
Object: bidding_agent:agent-001-manufacturing
Expected: ✅ YES (via either role)
```

```
User: user:dana@example.com
Relation: can_write
Object: bidding_agent:agent-001-manufacturing
Expected: ✅ YES (via BIDS role)
```

#### Test 4.2: Dana can read/write bidding agent ID field
```
User: user:dana@example.com
Relation: can_read
Object: bidding_agent_id_field:agent-001-id
Expected: ✅ YES (via both roles)
```

```
User: user:dana@example.com
Relation: can_write
Object: bidding_agent_id_field:agent-001-id
Expected: ✅ YES (via BIDS role)
```

#### Test 4.3: Dana CANNOT access sensitive bidding agent fields
```
User: user:dana@example.com
Relation: can_read
Object: bidding_agent_sensitive_fields:agent-001-sensitive
Expected: ❌ NO (only SUPER_ADMIN)
```

---

### 5. Message Type Inheritance Tests

#### Test 5.1: add_party_alias_request inherits from party_alias
```
User: user:alice@example.com
Relation: can_write
Object: add_party_alias_request:default
Expected: ✅ YES (BUSINESS_GETTER can write party aliases)
```

```
User: user:charlie@example.com
Relation: can_write
Object: add_party_alias_request:default
Expected: ✅ YES (SUPER_ADMIN can write)
```

#### Test 5.2: get_party_request inherits from party
```
User: user:alice@example.com
Relation: can_read
Object: get_party_request:default
Expected: ✅ YES (BUSINESS_GETTER can read parties)
```

```
User: user:charlie@example.com
Relation: can_read
Object: get_party_request:default
Expected: ✅ YES (SUPER_ADMIN can read)
```

---

### 6. Party Alias Tests

#### Test 6.1: BUSINESS_GETTER can read and write aliases
```
User: user:alice@example.com
Relation: can_read
Object: party_alias:acme-alias-001
Expected: ✅ YES
```

```
User: user:alice@example.com
Relation: can_write
Object: party_alias:acme-alias-001
Expected: ✅ YES
```

#### Test 6.2: Customer Bob CANNOT access other party aliases
```
User: customer:12345
Relation: can_read
Object: party_alias:acme-alias-001
Expected: ❌ NO
```

---

### 7. Cross-Object Relationship Tests

#### Test 7.1: Notes inherit party access permissions
```
User: user:alice@example.com
Relation: can_read
Object: note:note-001-acme-corp
Expected: ✅ YES (BUSINESS_GETTER can read notes)
```

```
User: user:eve@example.com
Relation: can_write
Object: note:note-001-acme-corp
Expected: ✅ YES (CLIENT_SERVICES can write notes)
```

#### Test 7.2: Phones inherit party access permissions
```
User: user:alice@example.com
Relation: can_read
Object: phone:phone-001-party-12345
Expected: ✅ YES (BUSINESS_GETTER can read phones)
```

```
User: user:eve@example.com
Relation: can_write
Object: phone:phone-001-party-12345
Expected: ✅ YES (CLIENT_SERVICES can write phones)
```

---

## Quick Test Commands (CLI)

If you prefer testing via CLI, use these commands:

```bash
# Set your store ID
export FGA_STORE_ID="01KQ7PQ067F277AA84FRHJ9HWG"

# Test 1: BUSINESS_GETTER can read acme-corp
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party:acme-corp

# Test 2: BUSINESS_GETTER cannot read confidential
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party:confidential-client-a

# Test 3: Customer Bob can read their party
fga query check --store-id $FGA_STORE_ID \
  customer:12345 can_read party:12345

# Test 4: Customer Bob cannot read other parties
fga query check --store-id $FGA_STORE_ID \
  customer:12345 can_read party:acme-corp

# Test 5: BUSINESS_GETTER cannot read sensitive fields
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party_sensitive_fields:acme-corp-sensitive

# Test 6: SUPER_ADMIN can read sensitive fields
fga query check --store-id $FGA_STORE_ID \
  user:charlie@example.com can_read party_sensitive_fields:acme-corp-sensitive

# Test 7: Dana (BIDS+MARKETPLACE) can write bidding agent
fga query check --store-id $FGA_STORE_ID \
  user:dana@example.com can_write bidding_agent:agent-001-manufacturing

# Test 8: Message inheritance - alice can write add_party_alias_request
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_write add_party_alias_request:default
```

---

## Expected Results Summary

| Test Category | Total Tests | Expected Pass |
|--------------|-------------|---------------|
| RBAC | 6 | 6 |
| ReBAC (Customer Self-Access) | 7 | 7 |
| Field-Level Access | 8 | 8 |
| Multi-Role (Additive) | 5 | 5 |
| Message Inheritance | 4 | 4 |
| Party Alias | 3 | 3 |
| Cross-Object | 4 | 4 |
| **TOTAL** | **37** | **37** |

All 37 tests should pass ✅

---

## Troubleshooting

### If tests fail:

1. **Check model is deployed:**
   ```bash
   fga model get --store-id $FGA_STORE_ID
   ```

2. **Check tuples are loaded:**
   ```bash
   fga tuple read --store-id $FGA_STORE_ID | head -20
   ```

3. **Verify user role assignments:**
   ```bash
   fga tuple read --store-id $FGA_STORE_ID --user user:alice@example.com
   ```

4. **Re-run deployment:**
   ```bash
   ./deploy-to-fga.sh
   ```

---

## Demo Personas

- **Alice** (`user:alice@example.com`) - BUSINESS_GETTER role
- **Bob** (`customer:12345` / `user:bob@example.com`) - CUSTOMER role, owns party:12345
- **Charlie** (`user:charlie@example.com`) - SUPER_ADMIN role
- **Dana** (`user:dana@example.com`) - BIDS + MARKETPLACE roles (multi-role)
- **Eve** (`user:eve@example.com`) - CLIENT_SERVICES role

---

## Next Steps

After verifying all tests pass:
1. ✅ Model is functionally correct
2. ✅ Ready for demo application
3. ✅ Ready for performance testing
4. ✅ Ready for production planning
