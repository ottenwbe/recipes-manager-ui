# Implementation Roadmap: UI Adaptations for Backend Changes

## Overview

This document provides a comprehensive roadmap for implementing the UI adaptations required by the backend's recipe ownership and account-specific sources features.

**Backend Changes**:
1. **Recipe Ownership**: Every recipe now belongs to an authenticated account
2. **Account-Specific Sources**: External sources (Google Drive, etc.) now belong to individual accounts

**UI Impact**: The UI needs to be updated to:
- Handle authentication requirements for recipe mutations
- Display ownership information
- Manage per-account source connections
- Provide appropriate user feedback

---

## Design Documents

This folder contains four comprehensive design documents:

### 1. 📄 [ADAPTATION_RECIPE_OWNERSHIP.md](./ADAPTATION_RECIPE_OWNERSHIP.md)
**Focus**: Recipe ownership feature adaptations

**Key Topics**:
- Authentication state management (AuthContext)
- Protected routes
- API client updates for recipes
- Type system updates (owner field)
- Recipe Card/Dialog updates
- Error handling improvements
- Account page enhancements

**Files to Create/Modify**:
- `src/context/AuthContext.tsx` (NEW)
- `src/common/components/ProtectedRoute.tsx` (NEW)
- `src/api/recipes.ts` (MODIFY)
- `src/api/types.ts` (MODIFY)
- `src/common/types.ts` (MODIFY)
- `src/features/recipes/RecipeCard.tsx` (MODIFY)
- `src/features/recipes/RecipeForm.tsx` (MODIFY)
- `src/features/recipes/RecipeDialog.tsx` (MODIFY)
- `src/features/recipes/Recipes.tsx` (MODIFY)
- `src/common/components/Account.tsx` (MODIFY)
- `src/common/components/ErrorNotification.tsx` (NEW)
- `src/common/components/AuthButton.tsx` (NEW)
- `src/common/components/AuthMenuItem.tsx` (NEW)
- `src/common/components/AuthStatusIndicator.tsx` (NEW)

### 2. 📄 [ADAPTATION_ACCOUNT_SOURCES.md](./ADAPTATION_ACCOUNT_SOURCES.md)
**Focus**: Account-specific sources feature adaptations

**Key Topics**:
- New type definitions for AccountSource
- API functions for account sources
- Account Sources page (NEW)
- SourceCard component (NEW)
- ConnectSourceDialog component (NEW)
- OAuth callback handling
- Navigation updates
- Source type configurations

**Files to Create/Modify**:
- `src/api/sources.ts` (REWRITE)
- `src/api/types.ts` (MODIFY)
- `src/common/types.ts` (MODIFY)
- `src/common/components/AccountSources.tsx` (NEW)
- `src/common/components/SourceCard.tsx` (NEW)
- `src/common/components/ConnectSourceDialog.tsx` (NEW)
- `src/pages/OAuthCallback.tsx` (NEW)
- `src/common/components/App.tsx` (MODIFY)
- `src/components/AppShell.tsx` (MODIFY)
- `src/common/components/Sources.tsx` (DELETE/DEPRECATE)
- `src/common/components/Source.tsx` (DELETE/DEPRECATE)

### 3. 📄 [AUTHENTICATION_INTEGRATION.md](./AUTHENTICATION_INTEGRATION.md)
**Focus**: Authentication architecture and integration

**Key Topics**:
- AuthContext implementation
- useAuth hook
- ProtectedRoute component
- PublicRoute component
- Login page implementation
- Session management
- Error handling
- API client authentication

**Files to Create/Modify**:
- `src/context/AuthContext.tsx` (NEW)
- `src/common/components/ProtectedRoute.tsx` (NEW)
- `src/common/components/PublicRoute.tsx` (NEW)
- `src/pages/LoginPage.tsx` (NEW)
- `src/common/components/AuthButton.tsx` (NEW)
- `src/common/components/AuthMenuItem.tsx` (NEW)
- `src/common/components/AuthStatusIndicator.tsx` (NEW)
- `src/common/components/ApiErrorBoundary.tsx` (NEW)
- `src/api/recipes.ts` (MODIFY)
- `src/api/sources.ts` (MODIFY)

### 4. 📄 [API_ADAPTATION_PLAN.md](./API_ADAPTATION_PLAN.md)
**Focus**: API client code updates

**Key Topics**:
- Type system updates
- Recipe API updates
- Sources API updates
- API index updates
- Common types updates
- Migration guide
- Testing plan

**Files to Create/Modify**:
- `src/api/types.ts` (MODIFY)
- `src/api/recipes.ts` (MODIFY)
- `src/api/sources.ts` (REWRITE)
- `src/api/index.ts` (MODIFY)
- `src/common/types.ts` (MODIFY)

---

## Implementation Priority Matrix

### 🔴 Phase 1: Authentication Foundation (HIGHEST PRIORITY)
**Duration**: 2-3 days
**Dependencies**: None

These changes are foundational and required for all other work.

| Task | File | Type | Status |
|------|------|------|--------|
| Create AuthContext and Provider | `src/context/AuthContext.tsx` | NEW | ⬜ |
| Create useAuth hook | `src/context/AuthContext.tsx` | NEW | ⬜ |
| Create useRequireAuth hook | `src/context/AuthContext.tsx` | NEW | ⬜ |
| Wrap App with AuthProvider | `src/common/components/App.tsx` | MODIFY | ⬜ |
| Update API functions to use authenticatedFetch | `src/api/recipes.ts`, `src/api/sources.ts` | MODIFY | ⬜ |
| Add proper error handling for 401/403 | `src/api/*.ts` | MODIFY | ⬜ |
| Create ProtectedRoute component | `src/common/components/ProtectedRoute.tsx` | NEW | ⬜ |
| Create PublicRoute component | `src/common/components/ProtectedRoute.tsx` | NEW | ⬜ |
| Update route configuration | `src/common/components/App.tsx` | MODIFY | ⬜ |
| Create LoginPage component | `src/pages/LoginPage.tsx` | NEW | ⬜ |

**Acceptance Criteria**:
- [ ] Authentication state available via useAuth()
- [ ] Protected routes redirect to login when not authenticated
- [ ] Public routes accessible without authentication
- [ ] API errors handled consistently
- [ ] Dev mode works correctly

---

### 🟡 Phase 2: Type System Updates (HIGH PRIORITY)
**Duration**: 1-2 days
**Dependencies**: Phase 1

Type safety is critical for catching issues early.

| Task | File | Type | Status |
|------|------|------|--------|
| Add owner field to Recipe types | `src/api/types.ts`, `src/common/types.ts` | MODIFY | ⬜ |
| Add AccID type | `src/api/types.ts` | MODIFY | ⬜ |
| Add AccountSource types | `src/api/types.ts` | MODIFY | ⬜ |
| Add SourceType enum | `src/api/types.ts` | MODIFY | ⬜ |
| Add SourceSyncStatus enum | `src/api/types.ts` | MODIFY | ⬜ |
| Update Recipe type in common/types | `src/common/types.ts` | MODIFY | ⬜ |
| Add AccountSourceUi type | `src/common/types.ts` | MODIFY | ⬜ |
| Update RecipeSearchParams with owner filter | `src/api/types.ts` | MODIFY | ⬜ |

**Acceptance Criteria**:
- [ ] All type definitions updated
- [ ] Type safety maintained across codebase
- [ ] All imports work correctly
- [ ] No TypeScript errors

---

### 🟡 Phase 3: API Client Updates (HIGH PRIORITY)
**Duration**: 2-3 days
**Dependencies**: Phase 2

API functions need to support the new backend behavior.

| Task | File | Type | Status |
|------|------|------|--------|
| Add authenticatedFetch wrapper | `src/api/recipes.ts` | MODIFY | ⬜ |
| Update getRecipeById | `src/api/recipes.ts` | MODIFY | ⬜ |
| Update createRecipe (add auth) | `src/api/recipes.ts` | MODIFY | ⬜ |
| Update updateRecipe (add auth) | `src/api/recipes.ts` | MODIFY | ⬜ |
| Update deleteRecipe (add auth) | `src/api/recipes.ts` | MODIFY | ⬜ |
| Add getMyRecipes function | `src/api/recipes.ts` | NEW | ⬜ |
| Add getRecipesByOwner function | `src/api/recipes.ts` | NEW | ⬜ |
| Add isRecipeOwner function | `src/api/recipes.ts` | NEW | ⬜ |
| Rewrite sources.ts for account sources | `src/api/sources.ts` | REWRITE | ⬜ |
| Add all account source functions | `src/api/sources.ts` | NEW | ⬜ |
| Add source configuration constants | `src/api/sources.ts` | NEW | ⬜ |
| Update API index exports | `src/api/index.ts` | MODIFY | ⬜ |

**Acceptance Criteria**:
- [ ] All API functions include proper credentials for mutations
- [ ] All API functions handle 401/403 errors consistently
- [ ] New account source functions implemented
- [ ] Old global source functions removed
- [ ] Type safety maintained

---

### 🟡 Phase 4: Account Sources UI (HIGH PRIORITY)
**Duration**: 2-3 days
**Dependencies**: Phase 2, Phase 3

Users need to be able to manage their connected sources.

| Task | File | Type | Status |
|------|------|------|--------|
| Create AccountSources page | `src/common/components/AccountSources.tsx` | NEW | ⬜ |
| Create SourceCard component | `src/common/components/SourceCard.tsx` | NEW | ⬜ |
| Create ConnectSourceDialog component | `src/common/components/ConnectSourceDialog.tsx` | NEW | ⬜ |
| Update App routes for /sources | `src/common/components/App.tsx` | MODIFY | ⬜ |
| Update AppShell navigation | `src/components/AppShell.tsx` | MODIFY | ⬜ |
| Create OAuthCallback page | `src/pages/OAuthCallback.tsx` | NEW | ⬜ |
| Update route configuration | `src/common/components/App.tsx` | MODIFY | ⬜ |
| Delete old Sources component | `src/common/components/Sources.tsx` | DELETE | ⬜ |
| Delete old Source component | `src/common/components/Source.tsx` | DELETE | ⬜ |

**Acceptance Criteria**:
- [ ] Users can view connected sources
- [ ] Users can connect new sources via OAuth
- [ ] Users can disconnect sources
- [ ] Users can trigger sync for sources
- [ ] OAuth flow works correctly
- [ ] Error messages clear and actionable

---

### 🟡 Phase 5: Recipe Ownership UI (MEDIUM PRIORITY)
**Duration**: 2-3 days
**Dependencies**: Phase 1, Phase 2, Phase 3

Users need to see and interact with recipe ownership.

| Task | File | Type | Status |
|------|------|------|--------|
| Update RecipeCard to show owner | `src/features/recipes/RecipeCard.tsx` | MODIFY | ⬜ |
| Update RecipeCard with auth checks | `src/features/recipes/RecipeCard.tsx` | MODIFY | ⬜ |
| Update RecipeMenu with canEdit/canDelete | `src/features/recipes/RecipeMenu.tsx` | MODIFY | ⬜ |
| Update RecipeForm with auth check | `src/features/recipes/RecipeForm.tsx` | MODIFY | ⬜ |
| Update RecipeDialog with auth check | `src/features/recipes/RecipeDialog.tsx` | MODIFY | ⬜ |
| Update Recipes list with view toggle | `src/features/recipes/Recipes.tsx` | MODIFY | ⬜ |
| Add "My Recipes" filter | `src/features/recipes/Recipes.tsx` | MODIFY | ⬜ |
| Update Account page with recipe info | `src/common/components/Account.tsx` | MODIFY | ⬜ |
| Update Account page with sources info | `src/common/components/Account.tsx` | MODIFY | ⬜ |

**Acceptance Criteria**:
- [ ] Users cannot create recipes without authentication (when Keycloak enabled)
- [ ] Users cannot edit/delete recipes they don't own
- [ ] Users can view all recipes (public read)
- [ ] Users can view their own recipes specifically
- [ ] UI shows ownership information
- [ ] Edit/Delete buttons hidden/disabled when user lacks permission

---

### 🟡 Phase 6: Auth-Aware Components (MEDIUM PRIORITY)
**Duration**: 1-2 days
**Dependencies**: Phase 1

Helper components for consistent auth handling.

| Task | File | Type | Status |
|------|------|------|--------|
| Create AuthButton component | `src/common/components/AuthButton.tsx` | NEW | ⬜ |
| Create AuthMenuItem component | `src/common/components/AuthMenuItem.tsx` | NEW | ⬜ |
| Create AuthStatusIndicator component | `src/common/components/AuthStatusIndicator.tsx` | NEW | ⬜ |
| Create ApiErrorBoundary component | `src/common/components/ApiErrorBoundary.tsx` | NEW | ⬜ |
| Create ErrorNotification system | `src/common/components/ErrorNotification.tsx` | NEW | ⬜ |
| Wrap App with ErrorNotificationProvider | `src/common/components/App.tsx` | MODIFY | ⬜ |

**Acceptance Criteria**:
- [ ] Auth-aware components adapt to authentication state
- [ ] Error notifications shown consistently
- [ ] API errors handled gracefully
- [ ] Loading states shown appropriately

---

### 🟢 Phase 7: Recipe Form Enhancements (LOW PRIORITY)
**Duration**: 1 day
**Dependencies**: Phase 3, Phase 4

Optional: Allow exporting recipes to connected sources.

| Task | File | Type | Status |
|------|------|------|--------|
| Add export option to RecipeForm | `src/features/recipes/RecipeForm.tsx` | MODIFY | ⬜ |
| Add source selection to RecipeForm | `src/features/recipes/RecipeForm.tsx` | MODIFY | ⬜ |
| Update RecipeUpdateDialog for export | `src/features/recipes/RecipeUpdateDialog.tsx` | MODIFY | ⬜ |

**Acceptance Criteria**:
- [ ] Users can optionally export to connected source after creating recipe
- [ ] Export only works for writable sources

---

### 🟢 Phase 8: Polish & Testing (LOW PRIORITY)
**Duration**: 2-3 days
**Dependencies**: All previous phases

Final polish and comprehensive testing.

| Task | Description | Status |
|------|-------------|--------|
| Test authentication flows | Login, logout, session timeout | ⬜ |
| Test protected routes | Redirect to login, dev mode | ⬜ |
| Test recipe ownership | Create, edit, delete with ownership | ⬜ |
| Test account sources | Connect, disconnect, sync | ⬜ |
| Test OAuth flow | Full OAuth flow with Google Drive | ⬜ |
| Test error scenarios | 401, 403, network errors | ⬜ |
| Test dev mode | Keycloak disabled | ⬜ |
| Add loading states | Spinners, skeleton screens | ⬜ |
| Add tooltips | Help text, hover info | ⬜ |
| Polish UI/UX | Visual consistency, accessibility | ⬜ |

**Acceptance Criteria**:
- [ ] All authentication flows work correctly
- [ ] All recipe operations work with ownership
- [ ] All source operations work correctly
- [ ] Error handling is comprehensive
- [ ] UI is polished and consistent
- [ ] All tests pass

---

## Detailed Timeline

### Week 1: Foundation
**Days 1-3**: Phase 1 (Authentication Foundation)
- Set up AuthContext
- Create ProtectedRoute/PublicRoute
- Update API functions with credentials
- Create LoginPage
- Test basic auth flows

**Days 4-5**: Phase 2 (Type System Updates)
- Update all type definitions
- Fix type errors across codebase
- Ensure type safety

### Week 2: Core Features
**Days 6-8**: Phase 3 (API Client Updates)
- Rewrite sources.ts
- Update recipes.ts
- Update API index
- Test API functions

**Days 9-11**: Phase 4 (Account Sources UI)
- Create AccountSources page
- Create helper components
- Update navigation
- Test OAuth flow

**Days 12-14**: Phase 5 (Recipe Ownership UI)
- Update RecipeCard and related components
- Add "My Recipes" view
- Update Account page
- Test ownership flows

### Week 3: Polish & Testing
**Days 15-16**: Phase 6 (Auth-Aware Components)
- Create helper components
- Add error notifications
- Add auth status indicators

**Days 17-18**: Phase 7 (Recipe Form Enhancements)
- Add export option
- Test full create/export flow

**Days 19-21**: Phase 8 (Polish & Testing)
- Comprehensive testing
- Fix bugs
- Polish UI/UX
- Performance optimization

---

## Resource Requirements

### Team Composition
- **1-2 Frontend Developers**: Primary implementation
- **1 Backend Developer**: API consultation, testing support
- **1 QA Engineer**: Testing, bug reporting
- **1 UX Designer**: UI review, accessibility

### Development Environment
- Node.js v18+
- npm or yarn
- React TypeScript setup
- Backend with Keycloak integration
- Google Drive OAuth credentials (for testing)

### Testing Environment
- Local development with minikube (as per backend deployment)
- Keycloak instance with test realm
- Google Cloud project with OAuth credentials
- Multiple test user accounts

---

## Risk Assessment

### High Risk Items

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| OAuth flow issues | High | Medium | Test early with backend team |
| Type safety breaking | High | Low | Comprehensive type testing |
| Authentication edge cases | High | Medium | Thorough testing of edge cases |

### Medium Risk Items

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Dev mode compatibility | Medium | Medium | Test dev mode explicitly |
| Session timeout handling | Medium | Medium | Implement global error handling |
| Performance issues | Medium | Low | Performance testing |

### Low Risk Items

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Visual inconsistencies | Low | Low | Design review |
| Browser compatibility | Low | Low | Test on modern browsers |
| Accessibility issues | Low | Low | Accessibility review |

---

## Dependencies

### Backend Dependencies
- [x] Recipe ownership implemented (from backend design docs)
- [x] Account-specific sources implemented (from backend design docs)
- [x] Keycloak integration working
- [x] OAuth flows working
- [x] API endpoints deployed

### External Dependencies
- Keycloak server (for authentication)
- Google Drive API (for source testing)
- MongoDB (for data storage)

---

## Success Criteria

### Phase 1 Complete ✅
- [ ] Authentication state management working
- [ ] Protected routes working
- [ ] API client updates working
- [ ] Dev mode working

### Phase 2-3 Complete ✅
- [ ] Type system updated
- [ ] API functions updated
- [ ] Type safety maintained

### Phase 4 Complete ✅
- [ ] Account Sources page working
- [ ] OAuth flow working
- [ ] Source management working

### Phase 5 Complete ✅
- [ ] Recipe ownership visible in UI
- [ ] Ownership checks working
- [ ] "My Recipes" view working

### Phase 6 Complete ✅
- [ ] Auth-aware components working
- [ ] Error handling consistent
- [ ] Loading states appropriate

### Phase 7-8 Complete ✅
- [ ] All features working
- [ ] All tests passing
- [ ] UI polished
- [ ] Performance acceptable

---

## Rollback Plan

If issues are discovered during implementation:

1. **Feature Flags**: Consider adding feature flags to enable/disable new functionality
2. **Branching Strategy**: Keep changes in feature branches until fully tested
3. **Incremental Rollout**: Roll out changes incrementally, starting with lowest-risk
4. **Rollback Steps**:
   - Revert to previous version of affected files
   - Run existing tests to ensure no regressions
   - Deploy with known-good code

---

## Monitoring & Metrics

### Post-Implementation Monitoring
1. **Error Tracking**: Monitor for authentication errors, 401/403 responses
2. **Usage Analytics**: Track usage of new features (Account Sources, My Recipes)
3. **Performance Metrics**: Monitor API response times, UI rendering performance
4. **User Feedback**: Collect feedback on UX, report bugs

### Key Metrics
- Authentication success/failure rate
- Source connection rate and errors
- Recipe creation/update/delete operations
- "My Recipes" vs "All Recipes" view usage
- Error rates by endpoint

---

## Documentation

### Documentation to Update
1. **UI README.md**: Add information about new features
2. **User Guide**: Update with authentication and source management
3. **Developer Guide**: Update with API usage examples
4. **Deployment Guide**: Update with Keycloak configuration

### Documentation to Create
1. **Migration Guide**: How to migrate from old to new UI
2. **Feature Overview**: Description of new features for users
3. **API Reference**: Updated API documentation

---

## Next Steps

1. **Review Design Documents**: Have team review all design documents
2. **Prioritize Tasks**: Confirm priority order with stakeholders
3. **Estimate Effort**: Refine time estimates based on team feedback
4. **Create Sprint Plan**: Break down into sprints
5. **Start Implementation**: Begin with Phase 1

---

## References

- [Backend Recipe Ownership Design](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [Backend Account Sources Design](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
- [Backend Architecture Design](../../recipes-manager/design/ARCHITECTURE.md)
- [Backend Deployment README](../../recipes-manager-deployment/README.md)
- [ADAPTATION_RECIPE_OWNERSHIP.md](./ADAPTATION_RECIPE_OWNERSHIP.md)
- [ADAPTATION_ACCOUNT_SOURCES.md](./ADAPTATION_ACCOUNT_SOURCES.md)
- [AUTHENTICATION_INTEGRATION.md](./AUTHENTICATION_INTEGRATION.md)
- [API_ADAPTATION_PLAN.md](./API_ADAPTATION_PLAN.md)

---

## Appendix: File Changes Summary

### New Files to Create (18)
1. `src/context/AuthContext.tsx`
2. `src/common/components/ProtectedRoute.tsx`
3. `src/common/components/PublicRoute.tsx`
4. `src/pages/LoginPage.tsx`
5. `src/common/components/AccountSources.tsx`
6. `src/common/components/SourceCard.tsx`
7. `src/common/components/ConnectSourceDialog.tsx`
8. `src/pages/OAuthCallback.tsx`
9. `src/common/components/AuthButton.tsx`
10. `src/common/components/AuthMenuItem.tsx`
11. `src/common/components/AuthStatusIndicator.tsx`
12. `src/common/components/ApiErrorBoundary.tsx`
13. `src/common/components/ErrorNotification.tsx`

### Files to Modify (18)
1. `src/common/components/App.tsx`
2. `src/components/AppShell.tsx`
3. `src/api/recipes.ts`
4. `src/api/sources.ts`
5. `src/api/types.ts`
6. `src/api/index.ts`
7. `src/common/types.ts`
8. `src/features/recipes/RecipeCard.tsx`
9. `src/features/recipes/RecipeForm.tsx`
10. `src/features/recipes/RecipeDialog.tsx`
11. `src/features/recipes/Recipes.tsx`
12. `src/features/recipes/RecipeMenu.tsx`
13. `src/common/components/Account.tsx`
14. `src/features/recipes/RecipeUpdateDialog.tsx`

### Files to Delete (2)
1. `src/common/components/Sources.tsx`
2. `src/common/components/Source.tsx`

**Total**: 38 files affected (18 new, 18 modified, 2 deleted)

---

## Appendix: Quick Start for Developers

### Setting Up the Development Environment

```bash
# Clone the repository
git clone <repository-url>
cd recipes-manager-comb/recipes-manager-ui

# Install dependencies
npm install

# Start the development server
npm run dev

# Run tests
npm test
```

### Key Configuration

```yaml
# In backend configuration (for Keycloak)
keycloak:
  enabled: true
  address: "https://auth.example.com"
  clientID: "recipes-manager"
  clientSecret: "<your-secret>"
  host: "auth.example.com/auth/realms/recipes"

# For Google Drive OAuth
drive:
  enabled: true
  connection:
    secret:
      file: "/path/to/google-drive-secret.json"
  tokenEncryptionKey: "<your-encryption-key>"
```

### Testing Authentication Locally

1. Start the backend with Keycloak enabled
2. Start the UI development server
3. Navigate to `/login`
4. Click "Log In with Keycloak"
5. Authenticate with test credentials (from backend deployment README)
6. You should be redirected back to the app and see authenticated state

---

## Conclusion

This implementation roadmap provides a comprehensive plan for adapting the UI to support the backend's recipe ownership and account-specific sources features. By following this plan, the team can systematically implement the required changes while maintaining code quality, type safety, and a positive user experience.

**Estimated Total Duration**: 6-8 weeks (3 sprints)
**Estimated Effort**: 150-200 person-hours
**Risk Level**: Medium (manageable with proper planning)
