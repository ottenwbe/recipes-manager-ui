# Feature: Account Deletion (Frontend Implementation)

## Overview

This document describes the frontend implementation for the account deletion feature, which allows authenticated users to permanently delete their account and all associated recipes.

## Dependencies

This frontend feature depends on the backend implementation described in:
- `recipes-manager/design/FEATURE_ACCOUNT_DELETION.md`

The backend must provide the `DELETE /api/v1/accounts/me` endpoint before this frontend feature will work.

## User Experience

### User Flow

1. **Access Account Page**
   - User navigates to `/account`
   - Sees their account information (authentication status, account ID, recipe statistics)

2. **Initiate Deletion**
   - User clicks "Delete Account" button
   - Confirmation dialog appears

3. **Confirm Deletion**
   - User must type "DELETE" in a confirmation field
   - User clicks "Delete Account" button in the dialog

4. **Processing**
   - Loading indicator shown
   - API call to `DELETE /api/v1/accounts/me` is made

5. **Completion**
   - On success: User is automatically logged out and redirected to login page
   - On error: Error message is displayed, user can retry or cancel

### Visual Design

**Delete Button:**
- Location: Bottom of the Account card, after "View your recipes" link
- Style: Red color (error), outlined variant
- Text: "Delete Account"
- Icon: Optional delete icon (e.g., DeleteForever from @mui/icons-material)

**Confirmation Dialog:**
- Title: "Delete Account"
- Content:
  - Warning message: "This will permanently delete your account and all your recipes. This action cannot be undone."
  - Text field: "Type 'DELETE' to confirm"
- Actions:
  - Cancel button (primary color)
  - Delete Account button (red/error color, disabled until "DELETE" is typed)

**Loading State:**
- Replace button text with CircularProgress
- Disable all buttons during loading

**Success State:**
- Redirect to `/login`
- Show success notification (optional): "Account deleted successfully"

**Error State:**
- Show error message from backend
- Keep dialog open
- Allow user to retry or cancel

## Implementation

### 1. API Layer

**File:** `src/api/auth.ts`

Add new function:

```typescript
/**
 * Delete the authenticated user's account and all their recipes.
 * This is a permanent action that cannot be undone.
 * 
 * DELETE /api/v1/accounts/me
 * Requires authentication.
 */
export async function deleteAccount(): Promise<void> {
  const response = await authenticatedFetch('/api/v1/accounts/me', {
    method: 'DELETE',
  });
  
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`Failed to delete account: HTTP ${response.status}: ${errorText}`);
  }
}
```

**Note:** Uses `authenticatedFetch` to ensure cookies are sent with the request.

### 2. UI Components

#### Confirmation Dialog Component

**File:** `src/common/components/DeleteAccountDialog.tsx` (new)

```typescript
import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';

interface DeleteAccountDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  error?: string;
}

export function DeleteAccountDialog({
  open,
  onClose,
  onConfirm,
  loading,
  error,
}: DeleteAccountDialogProps) {
  const [confirmationText, setConfirmationText] = useState('');
  
  const handleConfirm = () => {
    if (confirmationText !== 'DELETE') {
      // Error is handled by parent component
      return;
    }
    onConfirm();
  };
  
  const isConfirmDisabled = confirmationText !== 'DELETE' || loading;
  
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle color="error">Delete Account</DialogTitle>
      <DialogContent>
        <Typography variant="body1" paragraph>
          This will permanently delete your account and all your recipes.
        </Typography>
        <Typography variant="body1" paragraph color="error">
          This action cannot be undone.
        </Typography>
        <TextField
          label="Type 'DELETE' to confirm"
          value={confirmationText}
          onChange={(e) => {
            setConfirmationText(e.target.value);
          }}
          fullWidth
          sx={{ mt: 2 }}
          disabled={loading}
          error={!!error}
          helperText={error}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          color="error"
          disabled={isConfirmDisabled}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Deleting...' : 'Delete Account'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

#### Account Component Updates

**File:** `src/common/components/Account.tsx`

Changes:
1. Add state for delete dialog
2. Add delete button
3. Add delete account function
4. Handle deletion flow

```typescript
import { useState } from 'react';
import { Button, Card, CardContent, Container, Typography, Link as MuiLink, Chip, Box } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { getAuthStatus, redirectToLogin, deleteAccount } from '../../api/auth';
import { getMyRecipes, getRecipeCount } from '../../api/recipes';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import type { AuthStatus } from '../../api/auth';

// ... existing code ...

  // New state for delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const navigate = useNavigate();

  // ... existing code ...

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError('');
    
    try {
      await deleteAccount();
      // After successful deletion, redirect to login
      navigate('/login');
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete account');
      setDeleteLoading(false);
    }
  };

  const handleOpenDeleteDialog = () => {
    setDeleteDialogOpen(true);
    setDeleteError('');
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteLoading(false);
    setDeleteError('');
  };

// ... in the return statement, add DeleteAccountDialog ...

<DeleteAccountDialog
  open={deleteDialogOpen}
  onClose={handleCloseDeleteDialog}
  onConfirm={handleDeleteAccount}
  loading={deleteLoading}
  error={deleteError}
/>

// ... in the authenticated section, add delete button ...

{status?.authenticated && (
  <>
    {/* ... existing account info ... */}
    
    <Typography variant="body2" sx={{ mt: 2 }}>
      <MuiLink component={RouterLink} to="/account/sources" underline="hover">
        Manage your connected recipe sources
      </MuiLink>
    </Typography>
    <Typography variant="body2" sx={{ mt: 1 }}>
      <MuiLink component={RouterLink} to="/my-recipes" underline="hover">
        View your recipes
      </MuiLink>
    </Typography>
    
    {/* NEW: Delete Account Button */}
    <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
      <Button
        variant="outlined"
        color="error"
        onClick={handleOpenDeleteDialog}
        fullWidth
      >
        Delete Account
      </Button>
    </Box>
  </>
)}
```

### 3. Type Definitions

No new types required. The existing `AuthStatus` type is sufficient.

## Testing

### Unit Tests

**File:** `src/api/auth.test.ts`

```typescript
describe('deleteAccount', () => {
  it('should call DELETE /api/v1/accounts/me with credentials', async () => {
    // Mock fetch
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
    });
    
    await deleteAccount();
    
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me', {
      method: 'DELETE',
      credentials: 'include',
    });
  });
  
  it('should throw error on non-200 response', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve('Unauthorized'),
    });
    
    await expect(deleteAccount()).rejects.toThrow('Failed to delete account: HTTP 401: Unauthorized');
  });
});
```

**File:** `src/common/components/Account.test.tsx`

```typescript
describe('Account Component - Delete Functionality', () => {
  it('should show delete button when authenticated', () => {
    // Render component with authenticated status
    // Assert delete button is visible
  });
  
  it('should not show delete button when not authenticated', () => {
    // Render component with unauthenticated status
    // Assert delete button is not visible
  });
  
  it('should open confirmation dialog when delete button is clicked', () => {
    // Render component
    // Click delete button
    // Assert dialog is open
  });
  
  it('should call deleteAccount API when confirmation is correct', async () => {
    // Mock deleteAccount
    // Render component
    // Open dialog
    // Type "DELETE"
    // Click confirm
    // Assert deleteAccount was called
  });
  
  it('should not call deleteAccount API when confirmation is incorrect', async () => {
    // Mock deleteAccount
    // Render component
    // Open dialog
    // Type "wrong"
    // Click confirm
    // Assert deleteAccount was not called
  });
  
  it('should redirect to login after successful deletion', async () => {
    // Mock deleteAccount to resolve successfully
    // Mock navigate
    // Render component
    // Complete deletion flow
    // Assert navigate was called with '/login'
  });
  
  it('should show error message on deletion failure', async () => {
    // Mock deleteAccount to reject
    // Render component
    // Complete deletion flow
    // Assert error message is displayed
  });
});
```

### Integration Tests

**Manual Testing Steps:**

1. **Setup:**
   - Deploy backend with `DELETE /api/v1/accounts/me` endpoint
   - Deploy frontend with delete account feature
   - Create test user with some recipes

2. **Test Flow:**
   - Login as test user
   - Navigate to `/account`
   - Verify account information is displayed
   - Click "Delete Account" button
   - Verify confirmation dialog appears
   - Try to confirm without typing "DELETE" - should fail
   - Type "DELETE" and click confirm
   - Verify loading indicator
   - Verify success (redirected to login)
   - Try to login again - should fail (account deleted)
   - Check database - verify account and recipes are deleted

3. **Edge Cases:**
   - Delete account with no recipes
   - Delete account with many recipes
   - Try to delete from different browser (should fail - not authenticated)
   - Try to delete without being owner (should fail - 401/403)

## Security Considerations

### CSRF Protection
- The endpoint uses DELETE method
- Requires valid authentication cookie
- No additional CSRF token needed (same-site cookies)

### Rate Limiting
- Consider adding client-side rate limiting to prevent accidental multiple clicks
- Backend should also implement rate limiting

### User Confirmation
- Requires explicit typing of "DELETE" to prevent accidental deletion
- Two-step confirmation (button click + text input)

## Accessibility

- Delete button has appropriate color contrast (error color)
- Confirmation dialog is a modal with focus trap
- All interactive elements are keyboard accessible
- Error messages are announced to screen readers

## Performance

- Delete operation may take time for users with many recipes
- Loading indicator provides feedback
- No blocking operations on the UI thread

## Error Messages

**Backend Errors:**
- "authentication required" - User not logged in
- "authentication is disabled" - Keycloak disabled
- "invalid or unverified token" - Token issues
- "account not found" - Account doesn't exist
- "failed to delete account" - Database error

**Frontend Errors:**
- "Failed to delete account: HTTP {status}: {message}" - Generic error from backend
- "Please type 'DELETE' to confirm" - User didn't type confirmation correctly

## Rollback Plan

If issues arise with this feature:
1. The backend endpoint can be disabled by not registering the route
2. The frontend button can be hidden via feature flag
3. No database changes require rollback

## Future Enhancements

1. **Soft Delete:** Add option to soft-delete account (mark as deleted, recoverable)
2. **Data Export:** Allow users to export their data before deletion
3. **Confirmation Email:** Send email to user before deletion
4. **Grace Period:** Wait X days before permanent deletion
5. **Admin Override:** Allow admins to delete any account
6. **Delete Specific Data:** Allow users to delete specific data (recipes, sources) without deleting account

## References

- Backend Design: `recipes-manager/design/FEATURE_ACCOUNT_DELETION.md`
- Material-UI Dialog: https://mui.com/material-ui/react-dialog/
- Material-UI Buttons: https://mui.com/material-ui/react-button/
- Material-UI TextField: https://mui.com/material-ui/react-text-field/

## Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-12-04 | Vibe | Initial design |
