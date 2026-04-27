# Identity and Naming Conventions

**Date**: 2026-04-27
**Purpose**: Document identity model and naming conventions

## User Identity Model

### No Email Domains - Use Simple Names

**Format**: `user:<name>` (e.g., `user:alice`, `user:bob`, `user:charlie`)

**Rationale**:
- Identity is defined by **relationships**, not domains
- Cleaner, more readable tuple data
- Aligns with FGA's philosophy of relationship-based access

### Employee vs Customer Identification

Users are identified as employees or customers through **explicit relationships**:

```yaml
# Employee Example: Alice
- user: user:alice
  relation: assignee
  object: role:business_getter
- user: user:alice
  relation: user
  object: employee:alice

# Customer Example: Bob
- user: user:bob
  relation: assignee
  object: role:customer
- user: user:bob
  relation: user
  object: customer:12345
```

**Query to check if user is employee**:
```typescript
const isEmployee = await fga.check({
  user: 'user:alice',
  relation: 'user',
  object: 'employee:alice'
});
```

**Query to check if user is customer**:
```typescript
const isCustomer = await fga.check({
  user: 'user:bob',
  relation: 'user',
  object: 'customer:12345'
});
```

## Role Naming Conventions

### All Lowercase

**Format**: `role:<role_name>` (e.g., `role:super_admin`, `role:business_getter`)

**Changed from**: ~~`role:SUPER_ADMIN`~~, ~~`role:BUSINESS_GETTER`~~

**Rationale**:
- Consistent with FGA best practices
- More readable in logs and debugging
- Aligns with modern naming conventions
- Less jarring in configuration files

### POC Role Set

| Role | User Type | Application | Access Level |
|------|-----------|-------------|--------------|
| `super_admin` | Employee | Vasari's Admin | Full access to everything |
| `business_getter` | Employee | Client Canvas | Read access to most data |
| `bids` | Employee | Vasari's Admin | Bidding agent management |
| `marketplace` | Employee | Vasari's Admin | Marketplace operations (read-only on some fields) |
| `client_services` | Employee | Client Canvas | Customer support (read/write notes, phones) |
| `service_read_write_all` | System | Service-to-service | Full access like super_admin |
| `customer` | Customer | - | Self-access only (via ownership) |

## Example User Configurations

### Alice - Business Getter (Client Canvas)
```yaml
# Role assignment
- user: user:alice
  relation: assignee
  object: role:business_getter

# Employee relationship (defines alice as internal user)
- user: user:alice
  relation: user
  object: employee:alice
```

**Access**:
- ✅ Read parties, notes, phones
- ✅ Read standard fields
- ✗ Cannot write
- ✗ Cannot read sensitive fields

### Bob - Customer
```yaml
# Role assignment (minimal role for customers)
- user: user:bob
  relation: assignee
  object: role:customer

# Customer relationship (defines bob as external user)
- user: user:bob
  relation: user
  object: customer:12345

# Ownership (grants self-access)
- user: customer:12345
  relation: owner
  object: party:12345
```

**Access**:
- ✅ Read/write own party (12345)
- ✅ Read own notes, phones
- ✗ Cannot read other parties
- ✗ Cannot read sensitive fields

### Charlie - Super Admin (Vasari's Admin)
```yaml
# Role assignment
- user: user:charlie
  relation: assignee
  object: role:super_admin

# Employee relationship
- user: user:charlie
  relation: user
  object: employee:charlie
```

**Access**:
- ✅ Read/write everything
- ✅ Access to sensitive fields
- ✅ Full party management

### Dana - Dual Role (Bids + Marketplace)
```yaml
# First role assignment
- user: user:dana
  relation: assignee
  object: role:bids

# Second role assignment
- user: user:dana
  relation: assignee
  object: role:marketplace

# Employee relationship
- user: user:dana
  relation: user
  object: employee:dana
```

**Access**: Union of bids + marketplace permissions
- ✅ Read/write bidding agents (bids role)
- ✅ Read marketplace data (marketplace role)
- ✅ Read/write bidding_agent_id_field (bids grants write)

### Eve - Client Services (Client Canvas)
```yaml
# Role assignment
- user: user:eve
  relation: assignee
  object: role:client_services

# Employee relationship
- user: user:eve
  relation: user
  object: employee:eve
```

**Access**:
- ✅ Read parties
- ✅ Read/write notes (customer support)
- ✅ Read/write phones (customer support)
- ✗ Cannot write parties
- ✗ Cannot read sensitive fields

## Application Context

### Client Canvas (Employee Application)
**Users**: business_getter, client_services roles
**Purpose**: Centralized hub for client-facing employees
**Use Cases**:
- Business Getters and Relationship Managers view client information
- Client Services updates contact information and notes
- Read-heavy workload

### Vasari's Admin (Employee Application)
**Users**: super_admin, bids, marketplace roles
**Purpose**: Internal operations and auction management
**Use Cases**:
- Super admins manage all data
- Bids team manages bidding agents
- Marketplace team views marketplace data
- Write-heavy workload

## Migration Notes

### Before (Email Domains)
```yaml
- user: user:alice@example.com
  relation: assignee
  object: role:BUSINESS_GETTER
```

### After (Simple Names + Relationships)
```yaml
- user: user:alice
  relation: assignee
  object: role:business_getter
- user: user:alice
  relation: user
  object: employee:alice
```

**Benefits**:
1. **Clearer identity model** - relationship defines employee vs customer
2. **More readable** - no email clutter
3. **Flexible** - not tied to email system
4. **Queryable** - can check "is this user an employee?" via FGA

## Validation

All changes validated:
```bash
$ fga model validate --file authorization-model.fga
{"is_valid":true}
```

Store file ready for deployment with:
- ✅ Lowercase role names
- ✅ Simple user identifiers (no domains)
- ✅ Explicit employee/customer relationships
- ✅ Clear application context in comments
