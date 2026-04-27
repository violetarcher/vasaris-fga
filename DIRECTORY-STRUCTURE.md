# CIS Permissions POC - Directory Structure

```
vasaris-fga/
├── README.md                          # Main documentation
├── authorization-model.fga            # Authorization model (OpenFGA DSL)
├── store.fga.yaml                     # Complete store definition (model + tuples + tests)
├── .env                               # Credentials (gitignored)
├── .env.example                       # Credentials template
├── .gitignore                         # Git ignore rules
│
├── diagrams/                          # Visual model representations
│   ├── MODEL-DIAGRAM-LUCID.md         # Single diagram (CURRENT - use this!)
│   └── authorization-model-diagram.md # Multiple diagrams (legacy)
│
├── docs/                              # Design documentation
│   ├── POC-SCOPE.md                   # Proof of concept scope
│   ├── model-design-decisions.md      # Model design rationale
│   └── yaml-to-fga-mapping.md         # YAML to FGA DSL mapping guide
│
├── tuples/                            # Tuple data (YAML format)
│   ├── users.yaml                     # User and role assignments
│   ├── roles.yaml                     # Role definitions
│   ├── parties.yaml                   # Party tuple data
│   ├── ownership.yaml                 # Customer ownership relationships
│   └── field-permissions.yaml         # Field-level access tuples
│
├── demo-app/                          # Demo web application
│   ├── README.md                      # Demo app documentation
│   ├── src/                           # Application source code
│   └── seed-data/                     # Demo data for testing
│
└── archive/                           # Outdated documentation (historical)
    ├── DEPLOY-GUIDE.md
    ├── DEPLOYMENT-STATUS.md
    ├── IMPLEMENTATION-SUMMARY.md
    └── ... (other archived files)
```

## Quick Reference

### Working with the Model
- **View model**: `authorization-model.fga`
- **Visualize**: `diagrams/MODEL-DIAGRAM-LUCID.md`
- **Deploy**: `fga store import --file store.fga.yaml`

### Understanding Design
- **POC scope**: `docs/POC-SCOPE.md`
- **Design decisions**: `docs/model-design-decisions.md`

### Test Data
- **All tuples**: `tuples/*.yaml`
- **Complete store**: `store.fga.yaml` (includes model + tuples + tests)
