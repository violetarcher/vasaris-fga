# CIS Authorization Model - Single Comprehensive Diagram

Copy the mermaid code below and paste it into Lucid (or any mermaid viewer):

```mermaid
graph TB
    %% Subjects
    User([user])
    Role([role])
    Customer([customer])

    %% Core Domain Objects
    Party[party<br/>---<br/>Roles: SA, BG, BIDS, MKT, CS, SVC<br/>Owner: customer<br/>---<br/>can_read<br/>can_write<br/>can_read_sensitive]

    PartyAlias[party_alias<br/>---<br/>Roles: SA, BG, SVC<br/>---<br/>can_read<br/>can_write]

    Note[note<br/>---<br/>Roles: SA, BG, CS, SVC<br/>---<br/>can_read<br/>can_write]

    Phone[phone<br/>---<br/>Roles: SA, BG, CS, SVC<br/>---<br/>can_read<br/>can_write]

    BiddingAgent[bidding_agent<br/>---<br/>Roles: SA, BIDS, MKT, SVC<br/>---<br/>can_read<br/>can_write]

    %% Party Field Groups
    PartyPub[party_public_fields<br/>GREEN: All with party access]
    PartyStd[party_standard_fields<br/>YELLOW: SA, BG, SVC, Owner]
    PartySens[party_sensitive_fields<br/>RED: SA, SVC only]

    %% Bidding Agent Field Groups
    BAPub[bidding_agent_public_fields<br/>GREEN: All with BA access]
    BAStd[bidding_agent_standard_fields<br/>YELLOW: SA, BIDS, SVC]
    BASens[bidding_agent_sensitive_fields<br/>RED: SA, SVC only]
    BAID[bidding_agent_id_field<br/>BLUE: BIDS R/W, MKT R only]

    %% Message Types
    AddAliasReq[add_party_alias_request<br/>derives can_write from party_alias]
    GetPartyReq[get_party_request<br/>derives can_read from party]

    %% Relationships - Subjects
    User -->|assignee| Role
    Customer -->|user| User
    Customer -->|owner| Party

    %% Relationships - Party Hierarchy
    Party -->|has fields| PartyPub
    Party -->|has fields| PartyStd
    Party -->|has fields| PartySens

    PartyAlias -->|belongs to| Party
    Note -->|belongs to| Party
    Phone -->|belongs to| Party

    %% Relationships - Bidding Agent Hierarchy
    BiddingAgent -->|belongs to| Party
    BiddingAgent -->|has fields| BAPub
    BiddingAgent -->|has fields| BAStd
    BiddingAgent -->|has fields| BASens
    BiddingAgent -->|has fields| BAID

    %% Relationships - Message Inheritance
    AddAliasReq -.->|derives_from| PartyAlias
    GetPartyReq -.->|derives_from| Party

    %% Styling
    classDef publicFields fill:#90EE90,stroke:#2d5016,stroke-width:2px
    classDef standardFields fill:#FFD700,stroke:#8B6914,stroke-width:2px
    classDef sensitiveFields fill:#FF6B6B,stroke:#8B0000,stroke-width:2px
    classDef specialFields fill:#87CEEB,stroke:#00008B,stroke-width:2px
    classDef coreObjects fill:#E6E6FA,stroke:#4B0082,stroke-width:3px
    classDef subjects fill:#FFE4B5,stroke:#8B4513,stroke-width:2px
    classDef messages fill:#F0E68C,stroke:#8B8B00,stroke-width:2px

    class PartyPub,BAPub publicFields
    class PartyStd,BAStd standardFields
    class PartySens,BASens sensitiveFields
    class BAID specialFields
    class Party,PartyAlias,Note,Phone,BiddingAgent coreObjects
    class User,Role,Customer subjects
    class AddAliasReq,GetPartyReq messages
```

---

## Role Legend

| Code | Role Name | Access Level |
|------|-----------|--------------|
| **SA** | SUPER_ADMIN | Full access to everything (R/W all fields) |
| **BG** | BUSINESS_GETTER | Read most data, cannot write or see sensitive |
| **BIDS** | BIDS | Bidding agent management (R/W) |
| **MKT** | MARKETPLACE | Marketplace operations (Read bidding agents) |
| **CS** | CLIENT_SERVICES | Customer support (R/W notes, phones) |
| **SVC** | SERVICE_READ_WRITE_ALL | Service accounts (Full access like SA) |
| **Owner** | Customer (ReBAC) | Can R/W own party and related objects |

## Color Legend

- 🟢 **GREEN** = Public fields (anyone with object access can read)
- 🟡 **YELLOW** = Standard fields (limited roles + owner)
- 🔴 **RED** = Sensitive fields (SUPER_ADMIN + SERVICE only)
- 🔵 **BLUE** = Special case (different read/write permissions)

## Key Relationships

1. **User → Role → Object**: RBAC pattern (41+ roles, 5-7 shown in POC)
2. **Customer → Party**: ReBAC pattern (ownership-based access)
3. **Object → Fields**: Field-level security (sensitivity grouping)
4. **Child → Parent**: Hierarchical inheritance (notes inherit party permissions)
5. **Message → Model**: Message types derive permissions from model types

## Permission Flow Examples

### Example 1: BUSINESS_GETTER accessing Party
```
user:alice → role:BUSINESS_GETTER → party:acme-corp
✓ can_read (yes, role allows)
✓ party_public_fields (yes, all can read)
✓ party_standard_fields (yes, BG included)
✗ party_sensitive_fields (no, only SA/SVC)
✗ can_write (no, BG is read-only)
```

### Example 2: Customer accessing own Party
```
user:bob → customer:12345 → party:12345 (owner)
✓ can_read (yes, owner)
✓ can_write (yes, owner)
✓ party_standard_fields (yes, owner included)
✗ party_sensitive_fields (no, only SA/SVC)
```

### Example 3: MARKETPLACE vs BIDS on Bidding Agent
```
MARKETPLACE:
✓ can_read bidding_agent
✓ can_read bidding_agent_id_field
✗ can_write bidding_agent_id_field (read-only!)

BIDS:
✓ can_read bidding_agent
✓ can_read bidding_agent_id_field
✓ can_write bidding_agent_id_field (full access)
```
