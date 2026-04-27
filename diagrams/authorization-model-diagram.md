# CIS Authorization Model - Visual Diagram

## High-Level Architecture

```mermaid
graph TB
    subgraph "Subject Types"
        User[user]
        Role[role]
        Employee[employee]
        Customer[customer]
    end

    subgraph "Domain Objects"
        Party[party]
        PartyAlias[party_alias]
        Note[note]
        Phone[phone]
        BiddingAgent[bidding_agent]
    end

    subgraph "Field Groups - Party"
        PartyPublic[party_public_fields]
        PartyStandard[party_standard_fields]
        PartySensitive[party_sensitive_fields]
    end

    subgraph "Field Groups - Bidding Agent"
        BAPublic[bidding_agent_public_fields]
        BAStandard[bidding_agent_standard_fields]
        BASensitive[bidding_agent_sensitive_fields]
        BAId[bidding_agent_id_field]
    end

    subgraph "Message Types"
        AddPartyAliasReq[add_party_alias_request]
        GetPartyReq[get_party_request]
    end

    User -->|assignee| Role
    Employee -->|user| User
    Customer -->|user| User
    Customer -->|party| Party

    Party --> PartyPublic
    Party --> PartyStandard
    Party --> PartySensitive

    PartyAlias -->|party| Party
    Note -->|party| Party
    Phone -->|party| Party

    BiddingAgent --> BAPublic
    BiddingAgent --> BAStandard
    BiddingAgent --> BASensitive
    BiddingAgent --> BAId
    BiddingAgent -->|party| Party

    AddPartyAliasReq -->|derives_from| PartyAlias
    GetPartyReq -->|derives_from| Party
```

## Party Object - Detailed Permissions Flow

```mermaid
graph LR
    subgraph "Roles"
        SA[SUPER_ADMIN]
        BG[BUSINESS_GETTER]
        BIDS[BIDS]
        MKT[MARKETPLACE]
        CS[CLIENT_SERVICES]
        SVC[SERVICE_READ_WRITE_ALL]
    end

    subgraph "ReBAC"
        Owner[customer owner]
    end

    subgraph "Party Permissions"
        CanRead[can_read]
        CanWrite[can_write]
        CanReadSens[can_read_sensitive]
    end

    subgraph "Field Groups"
        PubFields[public_fields<br/>Anyone with party access]
        StdFields[standard_fields<br/>SA, BG, SVC, Owner]
        SensFields[sensitive_fields<br/>SA, SVC only]
    end

    SA --> CanRead
    BG --> CanRead
    BIDS --> CanRead
    MKT --> CanRead
    CS --> CanRead
    SVC --> CanRead
    Owner --> CanRead

    SA --> CanWrite
    SVC --> CanWrite
    Owner --> CanWrite

    SA --> CanReadSens
    SVC --> CanReadSens

    PubFields --> CanRead
    StdFields --> CanWrite
    SensFields --> CanReadSens
```

## Role-Based Access Control (RBAC) Matrix

```mermaid
graph TD
    subgraph "5 POC Roles"
        R1[SUPER_ADMIN<br/>Full access to everything]
        R2[BUSINESS_GETTER<br/>Read most data]
        R3[BIDS<br/>Bidding agent management]
        R4[MARKETPLACE<br/>Marketplace operations]
        R5[CLIENT_SERVICES<br/>Customer support]
        R6[SERVICE_READ_WRITE_ALL<br/>Service accounts]
    end

    subgraph "Party Access"
        R1 --> P1[Read ✓ Write ✓ Sensitive ✓]
        R2 --> P2[Read ✓ Write ✗ Sensitive ✗]
        R3 --> P3[Read ✓ Write ✗ Sensitive ✗]
        R4 --> P4[Read ✓ Write ✗ Sensitive ✗]
        R5 --> P5[Read ✓ Write ✗ Sensitive ✗]
        R6 --> P6[Read ✓ Write ✓ Sensitive ✓]
    end

    subgraph "Note Access"
        R1 --> N1[Read ✓ Write ✓]
        R2 --> N2[Read ✓ Write ✗]
        R5 --> N5[Read ✓ Write ✓]
        R6 --> N6[Read ✓ Write ✓]
    end

    subgraph "Bidding Agent Access"
        R1 --> B1[Read ✓ Write ✓]
        R3 --> B3[Read ✓ Write ✓]
        R4 --> B4[Read ✓ Write ✗]
        R6 --> B6[Read ✓ Write ✓]
    end
```

## Field-Level Security - Party Fields

```mermaid
graph TB
    Party[Party Object]

    subgraph "Public Fields - Anyone with party access"
        PF1[party_name]
        PF2[party_type]
        PF3[industry]
    end

    subgraph "Standard Fields - SA, BG, SVC, Owner"
        SF1[address]
        SF2[phone_numbers]
        SF3[email]
        SF4[website]
    end

    subgraph "Sensitive Fields - SA, SVC only"
        SEN1[tax_id]
        SEN2[financial_data]
        SEN3[confidential_notes]
    end

    Party -->|public_fields| PF1
    Party -->|public_fields| PF2
    Party -->|public_fields| PF3

    Party -->|standard_fields| SF1
    Party -->|standard_fields| SF2
    Party -->|standard_fields| SF3
    Party -->|standard_fields| SF4

    Party -->|sensitive_fields| SEN1
    Party -->|sensitive_fields| SEN2
    Party -->|sensitive_fields| SEN3

    style SEN1 fill:#ff9999
    style SEN2 fill:#ff9999
    style SEN3 fill:#ff9999

    style SF1 fill:#ffeb99
    style SF2 fill:#ffeb99
    style SF3 fill:#ffeb99
    style SF4 fill:#ffeb99

    style PF1 fill:#99ff99
    style PF2 fill:#99ff99
    style PF3 fill:#99ff99
```

## ReBAC - Customer Self-Access Flow

```mermaid
sequenceDiagram
    participant Alice as User: alice
    participant Customer as Customer: 12345
    participant Party as Party: 12345
    participant Note as Note: note-001

    Alice->>Customer: user relation
    Customer->>Party: owner relation
    Customer->>Note: owner from party

    Note->>Alice: ✓ can_read<br/>(through customer ownership)
    Party->>Alice: ✓ can_write<br/>(through customer ownership)
```

## Message Type Inheritance

```mermaid
graph LR
    subgraph "Request Messages"
        AddReq[add_party_alias_request]
        GetReq[get_party_request]
    end

    subgraph "Model Types"
        PartyAlias[party_alias]
        Party[party]
    end

    subgraph "Inherited Permissions"
        CanWrite[can_write permission]
        CanRead[can_read permission]
    end

    AddReq -->|derives_from| PartyAlias
    PartyAlias -->|can_write| CanWrite
    AddReq -->|inherits| CanWrite

    GetReq -->|derives_from| Party
    Party -->|can_read| CanRead
    GetReq -->|inherits| CanRead
```

## Bidding Agent - Special Field Access

```mermaid
graph TB
    BA[Bidding Agent]

    subgraph "MARKETPLACE Role"
        MKT[MARKETPLACE<br/>Can read ID field<br/>Cannot write ID field]
    end

    subgraph "BIDS Role"
        BIDS[BIDS<br/>Can read ID field<br/>Can write ID field]
    end

    subgraph "Field Groups"
        ID[bidding_agent_id_field<br/>Special permissions]
        Pub[public_fields<br/>All with access]
        Std[standard_fields<br/>SA, BIDS, SVC]
        Sen[sensitive_fields<br/>SA, SVC only]
    end

    BA --> ID
    BA --> Pub
    BA --> Std
    BA --> Sen

    MKT -->|can_read| ID
    MKT -.->|cannot write| ID

    BIDS -->|can_read| ID
    BIDS -->|can_write| ID

    style ID fill:#99ccff
    style MKT fill:#ffeb99
    style BIDS fill:#99ff99
```

## Complete Authorization Check Flow

```mermaid
flowchart TD
    Start[Authorization Check Request]

    Start --> Q1{Subject Type?}

    Q1 -->|User with Role| RBAC[Check Role-Based Access]
    Q1 -->|Customer| ReBAC[Check Relationship Access]
    Q1 -->|Service Account| Service[Check Service Permissions]

    RBAC --> Q2{Object Type?}
    ReBAC --> Q2
    Service --> Q2

    Q2 -->|Party| PartyCheck[Check Party Permissions]
    Q2 -->|Note| NoteCheck[Check Note Permissions]
    Q2 -->|Bidding Agent| BACheck[Check Bidding Agent Permissions]
    Q2 -->|Message Type| MsgCheck[Check via derives_from]

    PartyCheck --> Q3{Field Access?}

    Q3 -->|Public| AllowPublic[✓ Allow if can_read party]
    Q3 -->|Standard| CheckStd{Role or Owner?}
    Q3 -->|Sensitive| CheckSens{SUPER_ADMIN or SVC?}

    CheckStd -->|Yes| Allow[✓ Allow]
    CheckStd -->|No| Deny[✗ Deny]

    CheckSens -->|Yes| Allow
    CheckSens -->|No| Deny

    AllowPublic --> Allow
    NoteCheck --> Allow
    BACheck --> Allow
    MsgCheck --> Allow

    style Allow fill:#99ff99
    style Deny fill:#ff9999
```

## Key Authorization Patterns

### 1. **RBAC Pattern**
- Users assigned to roles
- Roles grant access to resources
- Example: `user:alice` → `role:BUSINESS_GETTER` → `can_read party:acme-corp`

### 2. **ReBAC Pattern**
- Relationships determine access
- Example: `customer:12345` → `owner of party:12345` → `can_write party:12345`

### 3. **Hierarchical Permissions**
- Child objects inherit from parent
- Example: `note` → `party` → `customer owner` → access granted

### 4. **Field-Level Security**
- Sensitivity-based grouping (public/standard/sensitive)
- Different roles have different field access
- Example: BUSINESS_GETTER can read standard fields but not sensitive

### 5. **Message Type Inheritance**
- Request messages derive permissions from model types
- Example: `add_party_alias_request` derives `can_write` from `party_alias`

## Permission Summary Table

| Role | Party Read | Party Write | Sensitive Fields | Notes | Bidding Agent |
|------|------------|-------------|------------------|-------|---------------|
| **SUPER_ADMIN** | ✓ | ✓ | ✓ | R/W | R/W |
| **BUSINESS_GETTER** | ✓ | ✗ | ✗ | R | ✗ |
| **BIDS** | ✓ | ✗ | ✗ | ✗ | R/W |
| **MARKETPLACE** | ✓ | ✗ | ✗ | ✗ | R |
| **CLIENT_SERVICES** | ✓ | ✗ | ✗ | R/W | ✗ |
| **SERVICE_READ_WRITE_ALL** | ✓ | ✓ | ✓ | R/W | R/W |
| **Customer (owner)** | ✓ | ✓ | ✗ | R | ✗ |

**Legend**: R = Read, W = Write, ✓ = Yes, ✗ = No
