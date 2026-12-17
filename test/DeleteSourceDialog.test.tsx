/**
 * Unit tests for DeleteSourceDialog component
 *
 * Tests the confirmation dialog for deleting account sources: plain confirm
 * for Google Drive, type-to-confirm (DELETE) with a destructive warning for
 * local sources.
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { DeleteSourceDialog } from '../src/features/sources/DeleteSourceDialog';
import { TextContext } from '../src/common/context/TextContext';
import strings from '@public/strings.json';
import type { AccountSource, SourceType, SourceSyncStatus } from '../src/api/types';

// ============================================================================
// Mock Data
// ============================================================================

const createMockSource = (overrides: Partial<AccountSource> = {}): AccountSource => ({
  id: 'mapping-123',
  sourceId: 'ext-source-456',
  accountId: 'acc-456',
  name: 'My Sources',
  type: 'local' as SourceType,
  config: { enabled: true },
  syncStatus: 'synced' as SourceSyncStatus,
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
  needsReauth: false,
  ...overrides,
});

const renderDialog = (props: Partial<React.ComponentProps<typeof DeleteSourceDialog>> = {}) => {
  const source = createMockSource();
  const onConfirm = jest.fn();
  const onClose = jest.fn();
  render(
    <DeleteSourceDialog
      open={true}
      source={source}
      loading={false}
      onConfirm={onConfirm}
      onClose={onClose}
      {...props}
    />,
  );
  return { source, onConfirm, onClose };
};

// ============================================================================
// Tests
// ============================================================================

describe('DeleteSourceDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('local sources (destructive)', () => {
    it('warns that the folder and its contents are deleted permanently', () => {
      renderDialog({ source: createMockSource({ name: 'My Files', type: 'local' as SourceType }) });

      expect(screen.getByTestId('local-delete-warning')).toBeInTheDocument();
      expect(screen.getByText(/permanently delete its folder on the server/i)).toBeInTheDocument();
      expect(screen.getByText(/Delete Local Source/i)).toBeInTheDocument();
    });

    it('keeps the confirm button disabled until DELETE is typed', () => {
      renderDialog();

      const confirmButton = screen.getByRole('button', { name: /delete source/i });
      expect(confirmButton).toBeDisabled();

      fireEvent.change(screen.getByLabelText(/type 'DELETE' to confirm/i), {
        target: { value: 'delete' },
      });
      expect(confirmButton).toBeDisabled();

      fireEvent.change(screen.getByLabelText(/type 'DELETE' to confirm/i), {
        target: { value: 'DELETE' },
      });
      expect(confirmButton).not.toBeDisabled();
    });

    it('calls onConfirm after DELETE was typed', () => {
      const { onConfirm } = renderDialog();

      fireEvent.change(screen.getByLabelText(/type 'DELETE' to confirm/i), {
        target: { value: 'DELETE' },
      });
      fireEvent.click(screen.getByRole('button', { name: /delete source/i }));

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });

  describe('google-drive sources (non-destructive)', () => {
    it('asks for a plain confirmation without the folder warning', () => {
      renderDialog({ source: createMockSource({ name: 'My Drive', type: 'google-drive' as SourceType }) });

      expect(screen.queryByTestId('local-delete-warning')).not.toBeInTheDocument();
      expect(screen.getByText(/re-authenticate/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /disconnect/i })).not.toBeDisabled();
    });

    it('confirms without typing anything', () => {
      const { onConfirm } = renderDialog({
        source: createMockSource({ name: 'My Drive', type: 'google-drive' as SourceType }),
      });

      fireEvent.click(screen.getByRole('button', { name: /disconnect/i }));

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });

  describe('common behavior', () => {
    it('calls onClose on cancel', () => {
      const { onClose } = renderDialog();

      fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('renders nothing without a source', () => {
      renderDialog({ source: null });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('disables actions while loading', () => {
      renderDialog({ loading: true });

      expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
      // local source: confirm shows the loading label and stays disabled
      expect(screen.getByRole('button', { name: /deleting/i })).toBeDisabled();
    });

    it('resets the confirmation text when reopened', () => {
      const { rerender } = render(
        <DeleteSourceDialog
          open={true}
          source={createMockSource()}
          loading={false}
          onConfirm={jest.fn()}
          onClose={jest.fn()}
        />,
      );

      fireEvent.change(screen.getByLabelText(/type 'DELETE' to confirm/i), {
        target: { value: 'DELETE' },
      });
      expect(screen.getByRole('button', { name: /delete source/i })).not.toBeDisabled();

      // close and reopen — the input must be empty again
      rerender(
        <DeleteSourceDialog
          open={false}
          source={createMockSource()}
          loading={false}
          onConfirm={jest.fn()}
          onClose={jest.fn()}
        />,
      );
      rerender(
        <DeleteSourceDialog
          open={true}
          source={createMockSource()}
          loading={false}
          onConfirm={jest.fn()}
          onClose={jest.fn()}
        />,
      );

      expect(screen.getByLabelText(/type 'DELETE' to confirm/i)).toHaveValue('');
      expect(screen.getByRole('button', { name: /delete source/i })).toBeDisabled();
    });
  });

  describe('translation support', () => {
    it('renders strings from an overridden TextContext', () => {
      render(
        <TextContext.Provider
          value={{
            ...strings,
            deleteSourceTitleLocal: 'Lokale Quelle löschen',
            deleteSourceWarning: 'Der Ordner von „{name}“ wird endgültig gelöscht.',
          }}
        >
          <DeleteSourceDialog
            open={true}
            source={createMockSource()}
            loading={false}
            onConfirm={jest.fn()}
            onClose={jest.fn()}
          />
        </TextContext.Provider>
      );

      expect(screen.getByText('Lokale Quelle löschen')).toBeInTheDocument();
      expect(screen.getByText('Der Ordner von „My Sources“ wird endgültig gelöscht.')).toBeInTheDocument();
    });
  });
});
