# CIS Authorization Model - Simple Diagram

Copy this mermaid code and paste into Lucid Charts:

```mermaid
graph TB
    %% Identity Layer
    User([User])
    Role([Role])
    Customer([Customer])

    %% Core Business Objects
    Party[Party]
    PartyAlias[Party Alias]
    Note[Note]
    Phone[Phone]
    BiddingAgent[Bidding Agent]

    %% Field Security Levels
    Public[🟢 Public Fields]
    Standard[🟡 Standard Fields]
    Sensitive[🔴 Sensitive Fields]

    %% Message Types
    Messages[API Request Messages]

    %% Relationships
    User -->|assigned to| Role
    Customer -->|is a| User
    Customer -->|owns| Party

    Role -->|grants access to| Party
    Role -->|grants access to| BiddingAgent

    Party -->|has| Public
    Party -->|has| Standard
    Party -->|has| Sensitive

    Party -->|contains| PartyAlias
    Party -->|contains| Note
    Party -->|contains| Phone
    Party -->|links to| BiddingAgent

    BiddingAgent -->|has| Public
    BiddingAgent -->|has| Standard
    BiddingAgent -->|has| Sensitive

    Messages -.->|derive permissions from| Party
    Messages -.->|derive permissions from| PartyAlias

    %% Styling
    classDef identity fill:#FFE4B5,stroke:#8B4513,stroke-width:3px
    classDef business fill:#E6E6FA,stroke:#4B0082,stroke-width:3px
    classDef security fill:#F0F0F0,stroke:#666,stroke-width:2px
    classDef message fill:#F0E68C,stroke:#8B8B00,stroke-width:2px

    class User,Role,Customer identity
    class Party,PartyAlias,Note,Phone,BiddingAgent business
    class Public,Standard,Sensitive security
    class Messages message
```

---

## Legend

### Entities
- **Tan boxes** = Identity/Subjects (who)
- **Lavender boxes** = Business Objects (what)
- **Gray boxes** = Security Levels (how)
- **Yellow boxes** = Message Types (requests)

### Relationships
- **Solid arrows** = Direct relationships
- **Dotted arrows** = Permission inheritance

### Security Levels
- 🟢 **Public** = All roles can read
- 🟡 **Standard** = Most roles + owners
- 🔴 **Sensitive** = Admin + Service accounts only

### Key Roles (simplified)
- **SUPER_ADMIN** - Full access
- **BUSINESS_GETTER** - Read most data
- **BIDS/MARKETPLACE** - Bidding agent access
- **CLIENT_SERVICES** - Customer support
- **SERVICE_READ_WRITE_ALL** - Service accounts

### Permission Flow
1. **User** gets assigned a **Role**
2. **Role** grants access to **Business Objects**
3. **Business Objects** have **Field Security Levels**
4. **Customers** can own **Parties** (self-access)

---

## Quick Examples

**Example 1: BUSINESS_GETTER user**
```
alice → BUSINESS_GETTER → Party
✓ Read party
✓ Read public fields
✓ Read standard fields
✗ Read sensitive fields
✗ Write party
```

**Example 2: Customer owner**
```
bob → Customer:12345 → Party:12345 (owner)
✓ Read party
✓ Write party
✓ Read standard fields
✗ Read sensitive fields (customers can't see sensitive)
```

**Example 3: SUPER_ADMIN**
```
charlie → SUPER_ADMIN → Everything
✓ Read everything
✓ Write everything
✓ All field levels (including sensitive)
```
