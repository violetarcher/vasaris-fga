# FGA Concepts: Relations vs Computed Permissions vs Inheritance

```mermaid
flowchart TB
    subgraph Relations["🔗 RELATIONS (Direct Tuples)"]
        direction TB
        R1["Stored as tuples in FGA"]
        R2["user:alice → assignee → party:acme"]
        R3["user:bob → member → role:admin"]
        R4["customer:bob → owner → party:globex"]

        R1 --- R2
        R1 --- R3
        R1 --- R4
    end

    subgraph Computed["⚙️ COMPUTED PERMISSIONS"]
        direction TB
        C1["Defined in model, resolved at check time"]
        C2["can_write: assignee or global_writer or self_access"]
        C3["can_read: can_write or global_reader"]
        C4["No tuple stored - calculated from relations"]

        C1 --- C2
        C2 --- C3
        C3 --- C4
    end

    subgraph Inheritance["📥 INHERITANCE (from parent)"]
        direction TB
        I1["Permission flows from linked object"]
        I2["can_write from party"]
        I3["restricted_writer from party"]
        I4["Follows the 'party' relation to parent"]

        I1 --- I2
        I1 --- I3
        I2 --- I4
        I3 --- I4
    end

    Relations --> Computed
    Relations --> Inheritance
    Computed --> Inheritance

    style Relations fill:#dbeafe,stroke:#3b82f6
    style Computed fill:#fef9c3,stroke:#eab308
    style Inheritance fill:#d1fae5,stroke:#10b981
```

---

## Example: How Alice Gets `can_write` on Standard Fields

```mermaid
flowchart LR
    subgraph Step1["1️⃣ RELATION (Tuple)"]
        T1["user:alice → assignee → party:acme"]
    end

    subgraph Step2["2️⃣ COMPUTED (on Party)"]
        P1["party.can_write =<br/>assignee OR global_writer OR ..."]
        P2["alice has 'assignee' ✅"]
        P3["∴ alice has 'can_write' ✅"]

        P1 --> P2 --> P3
    end

    subgraph Step3["3️⃣ INHERITANCE (to Fields)"]
        F1["party_standard_fields.can_write =<br/>... OR can_write from party"]
        F2["Follow 'party' relation to party:acme"]
        F3["Check can_write on party:acme ✅"]
        F4["∴ alice has can_write on fields ✅"]

        F1 --> F2 --> F3 --> F4
    end

    Step1 --> Step2 --> Step3

    style Step1 fill:#dbeafe,stroke:#3b82f6
    style Step2 fill:#fef9c3,stroke:#eab308
    style Step3 fill:#d1fae5,stroke:#10b981
```

---

## Example: Why Alice CANNOT Access Sensitive Fields

```mermaid
flowchart LR
    subgraph Step1["1️⃣ RELATION (Tuple)"]
        T1["user:alice → assignee → party:acme"]
        T2["user:alice → restricted_writer → party:acme"]
        T2x["❌ This tuple does NOT exist"]

        T1
        T2 -.- T2x
    end

    subgraph Step2["2️⃣ COMPUTED (on Party)"]
        P1["alice has 'can_write' via assignee ✅"]
        P2["alice has 'restricted_writer'? ❌"]
    end

    subgraph Step3["3️⃣ INHERITANCE (to Sensitive)"]
        F1["party_sensitive_fields.can_write =<br/>... OR restricted_writer from party"]
        F2["Checks 'restricted_writer' RELATION"]
        F3["NOT 'can_write' permission!"]
        F4["alice has restricted_writer? ❌"]
        F5["∴ alice DENIED ❌"]

        F1 --> F2 --> F3 --> F4 --> F5
    end

    Step1 --> Step2 --> Step3

    style Step1 fill:#dbeafe,stroke:#3b82f6
    style Step2 fill:#fef9c3,stroke:#eab308
    style Step3 fill:#fee2e2,stroke:#ef4444
    style T2x fill:#fee2e2,stroke:#ef4444
```

---

## Key Differences

| Concept | What It Is | Example | Stored? |
|---------|------------|---------|---------|
| **Relation** | Direct tuple connecting two objects | `user:alice → assignee → party:acme` | ✅ Yes |
| **Computed** | Permission calculated from relations | `can_write: assignee or owner or ...` | ❌ No |
| **Inheritance** | Permission flowing from parent object | `can_write from party` | ❌ No |

---

## The Critical Difference

```mermaid
flowchart TB
    subgraph StandardFields["🟡 Standard Fields"]
        SF["can_write from party"]
        SF1["Checks: Does user have can_write PERMISSION on party?"]
        SF2["Includes: assignee, owner, global_writer, restricted_writer"]

        SF --> SF1 --> SF2
    end

    subgraph SensitiveFields["🔴 Sensitive Fields"]
        SENS["restricted_writer from party"]
        SENS1["Checks: Does user have restricted_writer RELATION on party?"]
        SENS2["Only: explicit restricted_writer tuple"]

        SENS --> SENS1 --> SENS2
    end

    style StandardFields fill:#fef9c3,stroke:#eab308
    style SensitiveFields fill:#fee2e2,stroke:#ef4444
```

**`can_write from party`** = Resolves the **permission** (broad - many ways to satisfy)

**`restricted_writer from party`** = Resolves the **relation** (narrow - only one way)
