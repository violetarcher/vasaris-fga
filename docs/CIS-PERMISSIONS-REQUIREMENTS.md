# CIS Permissions: Overview for Okta FGA Modelling

**Audience**: Okta FGA Solutions Engineer
**Purpose**: Provide enough context on the current CIS (Client Information Service) permissions model for an Okta Solutions Engineer to draft an example use case for adopting Okta FGA.

## 1. System Context

CIS is Vasari's Client Information Service, implemented as a Go gRPC service. The service exposes CRUD-style RPCs over protobuf messages describing clients ("parties") and related entities (aliases, addresses, phones, notes, agreements, bidding agents, employees, and so on).

Permissions are not enforced inside business logic; they are enforced by a generic gRPC UnaryInterceptor that sits in front of every handler and inspects both requests and responses.

The interceptor is registered in the server bootstrap:
```go
UnaryInterceptors: []gogrpc.UnaryServerInterceptor{
    server.LoggingUnaryServerInterceptor,
    handler.CheckPermissionsUnaryServerInterceptor, // permission entry point
    handler.AuditUnaryServerInterceptor,
}
```

Because enforcement is generic and reflection-driven over proto types, the authorization model is expressed largely in data (YAML configuration plus Go "permission checker constructors"), not in per-endpoint code.

## 2. Consuming Applications

Two internal web applications drive the majority of calls into CIS:

- **Client Canvas** is the centralized hub for client-facing employees. It provides a comprehensive view of client information and is essential to the work of personas such as Business Getters and Relationship Managers, who sit on Client Teams and rely on Client Canvas to understand a client's interactions with Vasari's.

- **Vasari's Admin (ADM)** is an internal web application that supports several functions related to managing Vasari's online auctions. Its interaction with CIS leans more heavily on the write paths (creating and updating parties, aliases, agreements, and so on) than Client Canvas does.

Both applications authenticate users through Okta and pass a User value (with roles) to CIS over gRPC; the permissions interceptor described above does the rest.

## 3. Request Lifecycle

For every inbound RPC the interceptor performs roughly the following:

1. Extract the User value from the request. Every request type is expected to carry a User field.
2. If no User is present, or `User.IsUnrestricted == true`, skip all checks and return the handler result (full access).
3. Otherwise, run read checkers against the request, then write checkers against the request.
4. Invoke the underlying handler.
5. Walk the entire response proto tree and clean it: fields the caller cannot read are set to nil.
6. **If the cleaned response collapses to nil at the top level, return gRPC NotFound instead of PermissionDenied**. This deliberate "access denied becomes not found" behaviour is a known source of confusion internally, particularly around delete operations and confidential clients, and the FGA model should preserve that semantics at the edge.
7. Otherwise return the cleaned response.

## 4. Subjects, Objects, Actions

### Subjects (Users and Roles)

A User carries a list of roles. Users may be employees or customers. Notable subject shapes:

- **Unrestricted user**: bypasses all checks. Used for internal or service-to-service traffic.
- **Employee user**: identified by employee_attributes (e.g. email) plus one or more named roles.
- **Customer user**: identified by a party_id that points at their own CIS party, plus the CUSTOMER role (and potentially others). Customer self-access is handled separately (see Section 5).

A user may in principle hold multiple roles; in practice this is rare. **Effective permissions are additive across the user's roles**: the union of what any single role grants.

Representative role names include, non-exhaustively: BUSINESS_GETTER, CUSTOMER_TRANSACTIONAL, SERVICE_READ_WRITE_ALL, SUPER_ADMIN, BIDS, BIDS_SUPER_ADMIN, MARKETPLACE, BUSINESS_MANAGERS, CLIENT_SERVICES, SERVICE_OPS, POST_SALE, ANONYMOUS, DEBUG, CUSTOMER, and the wildcard ANY_ROLE. **There are roughly 41 roles in total.**

SUPER_ADMIN is conventionally "access to everything" but there is no special-case code for it; it is just another named role and can be (and occasionally is) denied on specific requests.

### Objects

Objects are protobuf types, grouped into two broad categories:

- **Models** (github.com/vasaris/ws-monorepo/src/protobuf/client-information/models): domain entities such as Party, PartyAlias, Note, Phone, BiddingAgent, Employee, Country.

- **Messages** (.../service/messages): the request and response wrappers, e.g. GetNoteByIDRequest, GetNoteByIDResponse, AddPartyAliasesRequest, GetPartiesUpdatedByFieldsRequest.

Permissions can be attached to whole types and to individual fields. **Field-level rules are the most common form of exception in practice.**

### Actions

**Only two action tokens exist:**
- **r** (read)
- **rw** (read plus write, where "write" covers insert, update, and delete)

The empty string (no access) and `r` and `rw` are the only legal values. **A standalone `w` is not permitted; write without read is not expressible.** Read checks run before write checks.

## 5. How Permissions Are Resolved

The configuration model is best described as "CSS-like": a tree of defaults with overrides at each level. The lookup order for a given (role, type, field) is conceptually:

1. `default.default.default.<role>` (global default per role).
2. `<type>.default.<role>` (per-type default).
3. `<type>.<field>.<role>` (per-field explicit rule).

More specific rules override less specific ones. The effective permission for a user is the union over their roles of the value resolved by this cascade.

### The Three Configuration Files

Three files, stored under `src/go/src/client-information/server/permissions/`, carry the vast majority of the rules:

#### default_permissions.yaml
Primary file that holds most field-level rules. Entries look like:
```yaml
default:
  default:
    default:
      BUSINESS_GETTER: r
      CUSTOMER_TRANSACTIONAL: rw
      SUPER_ADMIN: rw

github.com/vasaris/ws-monorepo/src/protobuf/client-information/models:
  BiddingAgent:
    default:
      BIDS: r
    Id:
      BIDS: rw
      MARKETPLACE: r
    Name:
      BIDS: rw
      BUSINESS_MANAGERS: r
```

#### self.yaml
Where "a customer may act on resources that belong to them" is expressed. This is the relationship / ownership layer: can party P access Party(P), Note records owned by P, and so on.

#### alias.yaml
An inheritance mechanism. Lets a Message type derive its field permissions from a Model type rather than repeating all role rules. For example, `AddPartyAliasesRequest.Aliases` can be declared equivalent to `models.PartyAlias.default`, so whoever can write PartyAlias can submit an AddPartyAliasesRequest. A special token `ignore.default.default` marks a field as not subject to checks (typically used on the User field itself, since it carries the caller identity).

Remaining YAML files in the directory carry exceptions for confidential, joint, and managed clients, and other attribute-driven variants.

### Permission Checker Constructors (PCCs)

Importantly, **the YAML is not the system of record**. The Go code that instantiates read and write checkers for each registered proto type is; the YAML is one input to those checkers. Some PCCs consume defaultProvider (the default_permissions.yaml reader), some consume multiple YAML providers, and some bypass YAML altogether and encode logic directly. Examples of in-code logic include ownership lookups via `reflectPartyGetterConstructor`, which fetches the owning PartyId off a request to evaluate self-access.

**The practical implication**: any migration has to reconcile both the declarative YAML and the imperative constructors.

## 6. Characteristics That Matter for an FGA Model

Pulling the above together, the model needs to combine several authorization styles:

- **RBAC at its core**: named roles grant read or write on types and fields.
- **ReBAC / ownership**: customers can act on their "own" party and everything hanging off it (self.yaml).
- **ABAC-ish conditions**: confidentiality, joint ownership, managed status, on-team / off-team, and similar flags gate access via additional YAML layers.
- **Field-level authorization, not just object-level**: different fields on the same Party can be visible to different role sets.
- **Additive composition across a user's roles**.
- **Inheritance from model types to the messages that mutate them** (alias.yaml).
- **Fail-closed with not-found masking at the edge**.

Any FGA model will likely need:
- Object types for each domain model
- Relations for each coarse role
- Computed relations for `can_read` and `can_write`
- A strategy for field-level visibility (either per-field relations on the object, or sub-objects per sensitive field group)

## Key Constraints

1. **Two actions only**: `r` and `rw` (no separate write without read)
2. **41 roles total** in production (POC uses 5-7 representative roles)
3. **Field-level granularity** is the primary use case
4. **Additive role composition** - union of permissions across all user roles
5. **NotFound masking** - access denied appears as not found
6. **Message inheritance** - request types derive permissions from model types
