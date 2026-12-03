# Quick Start Guide

## What Was Created

I've created a comprehensive **design/ folder** in the recipes-manager-ui repository containing **6 design documents** that plan the UI adaptations required for the backend changes:

### Backend Changes Summary

The backend has implemented two major features:
1. **Recipe Ownership**: Every recipe now belongs to an authenticated account
2. **Account-Specific Sources**: External sources (Google Drive, etc.) now belong to individual accounts, not the entire system

### Design Documents Created

| Document | Purpose | Lines | Size |
|----------|---------|-------|------|
| **README.md** | Overview and navigation | 61 | 2.4 KB |
| **ADAPTATION_RECIPE_OWNERSHIP.md** | Recipe ownership UI changes | 990 | 27 KB |
| **ADAPTATION_ACCOUNT_SOURCES.md** | Account sources UI changes | 1460 | 42 KB |
| **AUTHENTICATION_INTEGRATION.md** | Authentication architecture | 1522 | 46 KB |
| **API_ADAPTATION_PLAN.md** | API client code updates | 1630 | 45 KB |
| **IMPLEMENTATION_ROADMAP.md** | Implementation plan with timeline | 655 | 22 KB |
| **SUMMARY.md** | Summary of all documents | 526 | 17 KB |

**Total**: ~6,850 lines, ~216 KB of documentation

---

## Where to Find the Documents

```
recipes-manager-ui/
├── design/
│   ├── README.md                          # Start here
│   ├── ADAPTATION_RECIPE_OWNERSHIP.md     # Recipe ownership changes
│   ├── ADAPTATION_ACCOUNT_SOURCES.md      # Account sources changes
│   ├── AUTHENTICATION_INTEGRATION.md      # Auth architecture
│   ├── API_ADAPTATION_PLAN.md             # API client changes
│   ├── IMPLEMENTATION_ROADMAP.md          # Implementation timeline
│   └── SUMMARY.md                         # All docs summarized
└── ...
```

---

## Reading Guide

### If You're a Developer Starting Implementation

1. **Start with** `design/README.md` - Overview of all changes
2. **Read** `design/AUTHENTICATION_INTEGRATION.md` - Understand auth architecture first
3. **Read** `design/API_ADAPTATION_PLAN.md` - Understand API changes
4. **Read** `design/ADAPTATION_RECIPE_OWNERSHIP.md` - Recipe-specific changes
5. **Read** `design/ADAPTATION_ACCOUNT_SOURCES.md` - Source-specific changes
6. **Follow** `design/IMPLEMENTATION_ROADMAP.md` - Step-by-step implementation

### If You're a Manager Planning Resources

1. **Read** `design/IMPLEMENTATION_ROADMAP.md` - Timeline, priorities, resources
2. **Read** `design/SUMMARY.md` - Quick overview of all changes
3. **Review** Risk Assessment section in roadmap

### If You Need a Quick Overview

1. **Read** `design/SUMMARY.md` - All documents summarized in one place
2. **Read** `design/README.md` - Brief overview with priorities

### If You're a Tester

1. **Read** `design/IMPLEMENTATION_ROADMAP.md` - Acceptance criteria
2. **Read** `design/ADAPTATION_RECIPE_OWNERSHIP.md` - Recipe ownership testing
3. **Read** `design/ADAPTATION_ACCOUNT_SOURCES.md` - Source management testing

---

## Key Changes at a Glance

### Recipe Ownership Changes

**Backend**:
- Recipe model now has `owner` field (UUID)
- POST/PUT/DELETE recipes require authentication
- Only owner can modify their recipes
- GET recipes remain public

**UI Impact**:
- Add authentication state management (AuthContext)
- Add protected routes
- Update API functions to include credentials
- **Show owner AccID in recipe cards** (raw UUID is acceptable)
- Restrict edit/delete to owners
- Add "My Recipes" view

### Account-Specific Sources Changes

**Backend**:
- Global sources removed (`/api/v1/sources` gone)
- New endpoints: `/api/v1/accounts/me/sources/*`
- Each user connects their own sources
- OAuth flow is per-account
- Tokens stored encrypted per-account

**UI Impact**:
- New AccountSources page
- New OAuth flow for connecting sources
- **Show accountId in source cards** (raw UUID is acceptable)
- Update navigation
- Remove old Sources/Source components
- Add sync status indicators

### Authentication Changes

**Backend**:
- Keycloak OpenID Connect
- JWT tokens as HttpOnly cookies
- Public read access
- Protected mutations

**UI Impact**:
- Add AuthContext for global auth state
- Add ProtectedRoute for auth-required pages
- Add Login page
- Update all mutation API calls with credentials
- Add consistent error handling for 401/403

---

## Implementation Summary

### Phases (6-8 weeks total)

1. **Phase 1: Authentication Foundation** (2-3 days)
   - AuthContext, ProtectedRoute, LoginPage
   - API client updates with credentials

2. **Phase 2: Type System Updates** (1-2 days)
   - Update all type definitions
   - Ensure type safety

3. **Phase 3: API Client Updates** (2-3 days)
   - Rewrite sources.ts
   - Update recipes.ts
   - Update API index

4. **Phase 4: Account Sources UI** (2-3 days)
   - AccountSources page
   - OAuth flow
   - Navigation updates

5. **Phase 5: Recipe Ownership UI** (2-3 days)
   - RecipeCard updates
   - "My Recipes" view
   - Account page enhancements

6. **Phase 6: Auth-Aware Components** (1-2 days)
   - AuthButton, AuthMenuItem
   - ErrorNotification system

7. **Phase 7: Recipe Form Enhancements** (1 day)
   - Optional: Export to source

8. **Phase 8: Polish & Testing** (2-3 days)
   - Comprehensive testing
   - Bug fixes
   - UI polish

### Files to Create/Modify

**New Files**: 18 files
- Context providers (AuthContext)
- Components (ProtectedRoute, LoginPage, AccountSources, etc.)
- Pages (OAuthCallback)

**Files to Modify**: 18 files
- API client files (recipes.ts, sources.ts, types.ts)
- Component files (RecipeCard, RecipeForm, RecipeDialog, etc.)
- App configuration (App.tsx, AppShell.tsx)

**Files to Delete**: 2 files
- Old Sources.tsx
- Old Source.tsx

**Total**: 38 files affected

---

## Backend References

The UI design documents reference the backend design documents:

```
recipes-manager/
└── design/
    ├── ARCHITECTURE.md              # Overall architecture
    ├── FEATURE_RECIPE_OWNERSHIP.md  # Recipe ownership backend design
    └── FEATURE_ACCOUNT_SOURCES.md   # Account sources backend design
```

These backend documents provide the technical details that informed the UI design.

---

## Next Steps

### For the Development Team

1. **Review the design documents** thoroughly
2. **Ask clarifying questions** if anything is unclear
3. **Estimate effort** for each phase
4. **Create sprint plan** based on the roadmap
5. **Start with Phase 1** (Authentication Foundation)
6. **Track progress** against acceptance criteria

### For the Project Manager

1. **Review the IMPLEMENTATION_ROADMAP.md**
2. **Allocate resources** based on the plan
3. **Set up tracking** for implementation progress
4. **Schedule reviews** at phase boundaries

### For QA

1. **Review acceptance criteria** in each document
2. **Create test plans** based on user stories
3. **Set up test environment** with Keycloak and OAuth
4. **Test each phase** as it's completed

---

## Common Questions

### Q: Where should I start?
**A**: Start with `design/README.md` for an overview, then read `design/AUTHENTICATION_INTEGRATION.md` to understand the authentication foundation.

### Q: What are the most important changes?
**A**: Authentication state management and protected routes are the foundation. Without these, nothing else works.

### Q: How long will this take?
**A**: Estimated 6-8 weeks for full implementation, depending on team size and experience.

### Q: Do I need to implement everything?
**A**: The documents are comprehensive but modular. You can start with Phase 1 and add features incrementally.

### Q: What if I have questions about the design?
**A**: The design documents are based on the backend design documents. Check those first, then ask the backend team if needed.

### Q: How do I test the changes?
**A**: See the Testing section in `IMPLEMENTATION_ROADMAP.md` for detailed test plans and acceptance criteria.

---

## Quick Commands

```bash
# Navigate to the design folder
cd recipes-manager-ui/design

# List all design documents
ls -lh

# View a document
cat README.md

# Count lines in all documents
wc -l *.md

# Search for a topic (e.g., "AuthContext")
grep -r "AuthContext" *.md

# Open in editor
code .
```

---

## Need More Help?

- **For implementation details**: See the specific design document
- **For overall plan**: See IMPLEMENTATION_ROADMAP.md
- **For quick overview**: See SUMMARY.md
- **For backend questions**: See the backend design documents in recipes-manager/design/

---

## Document Statistics

| Metric | Value |
|--------|-------|
| Total Documents | 7 |
| Total Lines | ~6,850 |
| Total Size | ~216 KB |
| Files to Create | 18 |
| Files to Modify | 18 |
| Files to Delete | 2 |
| Total Files Affected | 38 |
| Estimated Effort | 150-200 person-hours |
| Estimated Duration | 6-8 weeks |

---

## Final Notes

These design documents provide everything you need to implement the UI adaptations for the backend changes. They include:

✅ **Comprehensive coverage** of all required changes
✅ **Detailed code examples** for implementation
✅ **Clear acceptance criteria** for verification
✅ **Phased implementation plan** for manageable work
✅ **Cross-references** between related topics
✅ **Multiple perspectives** (dev, manager, tester)

The documents are designed to be read in order or as standalone references. Start with what's most relevant to your role, then dive deeper as needed.

**Happy coding!** 🚀
