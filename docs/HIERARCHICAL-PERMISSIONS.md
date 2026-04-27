# Hierarchical Permissions Model

**Date**: 2026-04-27
**Purpose**: Document how child objects inherit permissions from parent parties

## The Problem (Before)

Notes and phones had **direct role assignments**, requiring redundant tuples for every single note/phone:

```yaml
# BAD: Direct role assignment to every note
- user: role:super_admin#assignee
  relation: super_admin
  object: note:note-001-party-12345

- user: role:business_getter#assignee
  relation: business_getter
  object: note:note-001-party-12345

# Also had party relation (mixing two patterns!)
- user: party:12345
  relation: party
  object: note:note-001-party-12345
```

**Problems**:
- ❌ Every note needs role tuples for every role
- ❌ Doesn't scale (imagine 1000s of notes!)
- ❌ Not truly hierarchical - mixing direct and inherited permissions
- ❌ Hard to maintain - adding a new role means updating all notes

## The Solution (After)

Child objects **only** define their parent relationship. Permissions flow from parent → child:

```yaml
# GOOD: Note only knows its parent party
- user: party:12345
  relation: party
  object: note:note-001-party-12345

# Roles are assigned to the party once
- user: role:super_admin#assignee
  relation: super_admin
  object: party:12345
```

**Benefits**:
- ✅ One tuple per note (just the parent relation)
- ✅ Scales to millions of notes
- ✅ Truly hierarchical - permissions flow down
- ✅ Easy to maintain - change party permissions, all children update

## Hierarchy Model

```
Party (has role assignments)
  ├── Notes (inherit from party)
  ├── Phones (inherit from party)
  ├── Addresses (inherit from party)
  ├── Agreements (inherit from party)
  └── Bidding Agents (partially inherit from party)
```

## Type Definitions

### Party (Root - Has Direct Role Assignments)

```fga
type party
  relations
    # RBAC - Direct role assignments happen here
    define super_admin: [role#assignee]
    define business_getter: [role#assignee]
    define bids: [role#assignee]
    define marketplace: [role#assignee]
    define client_services: [role#assignee]
    define service_read_write_all: [role#assignee]

    # ReBAC - Customer ownership
    define owner: [customer]

    # Computed permissions
    define can_write: super_admin or service_read_write_all or owner
    define can_read: business_getter or bids or marketplace or client_services or can_write
```

### Note (Child - Inherits from Party)

```fga
type note
  relations
    # Only defines parent relationship
    define party: [party]

    # Permissions inherited from parent party
    # Special: client_services can also write notes (support use case)
    define can_write: can_write from party or client_services from party
    define can_read: can_read from party
```

### Phone (Child - Inherits from Party)

```fga
type phone
  relations
    # Only defines parent relationship
    define party: [party]

    # Permissions inherited from parent party
    # Special: client_services can also write phones (support use case)
    define can_write: can_write from party or client_services from party
    define can_read: can_read from party
```

## Permission Flow Examples

### Example 1: Alice (business_getter) reading a note

```
Query: Can user:alice read note:note-001-party-12345?

Flow:
1. Check: note.can_read
2. Model: can_read = can_read from party
3. Follow: note → party:12345
4. Check: party:12345.can_read
5. Model: can_read = business_getter or ...
6. Check: Is alice a business_getter on party:12345?
7. Tuple: role:business_getter#assignee → party:12345 ✓
8. Check: Is alice assigned to role:business_getter?
9. Tuple: user:alice → role:business_getter ✓
10. Result: TRUE ✅
```

### Example 2: Bob (customer owner) writing a note

```
Query: Can customer:12345 write note:note-001-party-12345?

Flow:
1. Check: note.can_write
2. Model: can_write = can_write from party or client_services from party
3. Follow: note → party:12345
4. Check: party:12345.can_write
5. Model: can_write = super_admin or service_read_write_all or owner
6. Check: Is customer:12345 an owner of party:12345?
7. Tuple: customer:12345 → owner → party:12345 ✓
8. Result: TRUE ✅
```

### Example 3: Eve (client_services) writing a note

```
Query: Can user:eve write note:note-001-party-12345?

Flow:
1. Check: note.can_write
2. Model: can_write = can_write from party or client_services from party
3. Try: can_write from party (checks party's can_write)
4. party.can_write = super_admin or service_read_write_all or owner
5. Eve is not any of these on party:12345 ✗
6. Try: client_services from party
7. Check: Is eve client_services on party:12345?
8. Tuple: role:client_services#assignee → party:12345 ✓
9. Tuple: user:eve → role:client_services ✓
10. Result: TRUE ✅ (via special client_services rule for notes)
```

## Tuple Patterns

### Party Tuples (One-time setup per party)

```yaml
# Role assignments to party (do once per party)
- user: role:super_admin#assignee
  relation: super_admin
  object: party:acme-corp

- user: role:business_getter#assignee
  relation: business_getter
  object: party:acme-corp

# Customer ownership
- user: customer:12345
  relation: owner
  object: party:12345
```

### Child Object Tuples (One tuple per child)

```yaml
# Note belongs to party (only tuple needed!)
- user: party:acme-corp
  relation: party
  object: note:note-001-acme-corp

# Phone belongs to party (only tuple needed!)
- user: party:acme-corp
  relation: party
  object: phone:phone-001-acme-corp

# Address belongs to party (only tuple needed!)
- user: party:acme-corp
  relation: party
  object: address:address-001-acme-corp
```

## Special Cases

### Client Services - Extra Write Access to Notes/Phones

Client Services role has special permission to write notes and phones for customer support:

```fga
type note
  define can_write: can_write from party or client_services from party
                    #                      ^^^ Special rule for support
```

This allows:
- Client Services can update contact info (phones)
- Client Services can add support notes
- But still inherits general party read permissions

### Bidding Agents - Hybrid Model

Bidding agents belong to parties but also have their own field-level security:

```fga
type bidding_agent
  relations
    # RBAC - Some roles apply directly to bidding agents
    define bids: [role#assignee]
    define marketplace: [role#assignee]

    # Hierarchy - Also belongs to party
    define party: [party]

    # Hybrid permissions
    define can_write: super_admin or bids or service_read_write_all
    define can_read: marketplace or can_write
```

## Scaling Benefits

### Before (Direct Assignment)
```yaml
# 1 party + 1000 notes = 1 + (1000 × 6 roles) = 6001 tuples
- party: 1 tuple
- notes: 1000 notes × 6 role tuples each = 6000 tuples
```

### After (Hierarchical)
```yaml
# 1 party + 1000 notes = 1 + 1000 = 1001 tuples (83% reduction!)
- party: 1 tuple
- notes: 1000 notes × 1 parent tuple each = 1000 tuples
```

## Key Takeaways

1. **Child objects only define parent relationship** - no direct role assignments
2. **Permissions flow from parent → child** - via `from party` clauses
3. **Roles assigned once to party** - inherited by all children
4. **Massive tuple reduction** - scales to millions of child objects
5. **Special rules possible** - e.g., client_services for notes/phones
6. **Truly hierarchical** - matches real-world party → child relationship

## Future Child Types

Following this pattern, we can add:
- `address` - belongs to party, inherits permissions
- `agreement` - belongs to party, inherits permissions
- `email` - belongs to party, inherits permissions
- `contact` - belongs to party, inherits permissions

All will use the same pattern:
```fga
type <child_type>
  relations
    define party: [party]
    define can_write: can_write from party
    define can_read: can_read from party
```
