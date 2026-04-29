# CIS Permissions FGA Model Architecture

```mermaid
flowchart TB
    %% Users and Identity
    user["👤 user"]

    %% Subject Types
    employee["employee"]
    customer["customer"]

    %% Roles
    role["🎭 role<br/>(super_admin, business_getter,<br/>bids, marketplace, client_services)"]

    %% Global Permission Gateway
    resource_type["🌐 resource_type<br/>(with is_not_restricted condition)"]

    %% Domain Objects
    party["📦 party"]
    note["📝 note"]
    phone["📞 phone"]
    bidding_agent["💰 bidding_agent"]
    party_alias["🏷️ party_alias"]

    %% Field Groups
    party_public_fields["🟢 party_public_fields"]
    party_standard_fields["🟡 party_standard_fields"]
    party_sensitive_fields["🔴 party_sensitive_fields"]

    %% Message Types
    get_party_request["📨 get_party_request"]
    add_party_alias_request["📨 add_party_alias_request"]

    %% Identity Links
    user -->|user| employee
    user -->|user| customer
    user -->|member| role

    %% RBAC: Role → resource_type (conditional)
    role -->|"reader ⚡"| resource_type
    role -->|"writer ⚡"| resource_type

    %% resource_type links to objects
    resource_type -->|resource_type| party
    resource_type -->|resource_type| note
    resource_type -->|resource_type| phone
    resource_type -->|resource_type| bidding_agent
    resource_type -->|resource_type| party_standard_fields
    resource_type -->|resource_type| party_sensitive_fields

    %% ReBAC: Direct user relations to party
    user -->|"assignee"| party
    user -->|"restricted_reader"| party
    user -->|"restricted_writer"| party
    customer -->|"owner"| party

    %% Parent-child: party to children
    party -->|party| note
    party -->|party| phone
    party -->|party| bidding_agent
    party -->|party| party_alias
    party -->|party| party_public_fields
    party -->|party| party_standard_fields
    party -->|party| party_sensitive_fields

    %% Message inheritance
    party -->|party| get_party_request
    party_alias -->|party_alias| add_party_alias_request

    %% Styling
    style resource_type fill:#fef3c7,stroke:#f59e0b
    style party fill:#dbeafe,stroke:#3b82f6
    style party_sensitive_fields fill:#fee2e2,stroke:#ef4444
    style party_standard_fields fill:#fef9c3,stroke:#eab308
    style party_public_fields fill:#d1fae5,stroke:#10b981
    style role fill:#e0e7ff,stroke:#6366f1
```

**Legend:**
- ⚡ = Conditional relation (blocked when `is_restricted=true`)
- 🟢 Public fields = Anyone who can read party
- 🟡 Standard fields = Inherits `can_write` from party
- 🔴 Sensitive fields = Requires `restricted_writer` relation (explicit grant)
