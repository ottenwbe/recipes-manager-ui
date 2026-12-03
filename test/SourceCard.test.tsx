/**
 * Unit tests for SourceCard component
 *
 * Tests source card rendering and actions
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SourceCard } from '../src/features/sources/SourceCard';
import type { AccountSource, SourceType, SourceSyncStatus } from '../src/api/types';

// ============================================================================
// Mock Data
// ============================================================================

const createMockSource = (overrides: Partial<AccountSource> = {}): AccountSource => ({
  id: 'source-123',
  accountId: 'acc-456',
  name: 'My Google Drive',
  type: 'google-drive' as SourceType,
  config: { folderId: 'root', enabled: true },
  syncStatus: 'synced' as SourceSyncStatus,
  lastSyncedAt: '2024-01-01T00:00:00Z',
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
  enabled: true,
  needsReauth: false,
  ...overrides,
});

const mockSource = createMockSource();
const mockSourceSyncing = createMockSource({ syncStatus: 'syncing' as SourceSyncStatus });
const mockSourceError = createMockSource({ syncStatus: 'error' as SourceSyncStatus });

// ============================================================================
// Tests
// ============================================================================

describe('SourceCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================================
  // Rendering Tests
  // ============================================================================

  describe('Rendering', () => {
    it('should render source name', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('My Google Drive')).toBeInTheDocument();
    });

    it('should render accountId in Chip when showAccId is true', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} showAccId={true} />
        </MemoryRouter>
      );
      
      // Account ID should be in a chip
      expect(screen.getByText(/Account: acc-456/)).toBeInTheDocument();
    });

    it('should NOT render accountId when showAccId is false', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} showAccId={false} />
        </MemoryRouter>
      );
      
      // Account ID should not appear
      expect(screen.queryByText(/acc-456/)).not.toBeInTheDocument();
    });

    it('should render sync status - synced', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('Synced')).toBeInTheDocument();
    });

    it('should render sync status - syncing', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceSyncing} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('Syncing...')).toBeInTheDocument();
    });

    it('should render sync status - error', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceError} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('Error')).toBeInTheDocument();
    });

    it('should render sync status - unknown', () => {
      const mockSourceUnknown = createMockSource({ syncStatus: 'unknown' as SourceSyncStatus });
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceUnknown} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('Unknown')).toBeInTheDocument();
    });

    it('should render last sync date', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText(/Last synced:/i)).toBeInTheDocument();
    });

    it('should render source type as subheader', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      // Source type is in the subheader
      expect(screen.getByText('google-drive')).toBeInTheDocument();
    });
  });

  // ============================================================================
  // Action Tests
  // ============================================================================

  describe('Actions', () => {
    it('should call onDelete when delete button is clicked', () => {
      const onDelete = jest.fn();
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={onDelete} />
        </MemoryRouter>
      );
      
      const deleteButton = screen.getByLabelText(/delete source/i);
      fireEvent.click(deleteButton);
      
      expect(onDelete).toHaveBeenCalledWith('source-123');
    });

    it('should call onSync when sync button is clicked', () => {
      const onSync = jest.fn();
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={onSync} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      const syncButton = screen.getByLabelText(/sync/i);
      fireEvent.click(syncButton);
      
      expect(onSync).toHaveBeenCalledWith('source-123');
    });

    it('should call onConnect when reconnect button is clicked and needsReauth is true', () => {
      const onConnect = jest.fn();
      const sourceNeedsReauth = createMockSource({ needsReauth: true });
      
      render(
        <MemoryRouter>
          <SourceCard source={sourceNeedsReauth} onSync={jest.fn()} onDelete={jest.fn()} onConnect={onConnect} />
        </MemoryRouter>
      );
      
      const reconnectButton = screen.getByLabelText(/reconnect/i);
      fireEvent.click(reconnectButton);
      
      expect(onConnect).toHaveBeenCalledWith('source-123');
    });

    it('should not show reconnect button when needsReauth is false', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} onConnect={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.queryByLabelText(/reconnect/i)).not.toBeInTheDocument();
    });

    it('should call onImport when import button is clicked and onImport is provided', () => {
      const onImport = jest.fn();
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} onImport={onImport} />
        </MemoryRouter>
      );
      
      const importButton = screen.getByLabelText(/import recipes/i);
      fireEvent.click(importButton);
      
      expect(onImport).toHaveBeenCalledWith('source-123');
    });

    it('should call onExport when export button is clicked and onExport is provided', () => {
      const onExport = jest.fn();
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} onExport={onExport} />
        </MemoryRouter>
      );
      
      const exportButton = screen.getByLabelText(/export recipes/i);
      fireEvent.click(exportButton);
      
      expect(onExport).toHaveBeenCalledWith('source-123');
    });

    it('should not show import button when onImport is not provided', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.queryByLabelText(/import recipes/i)).not.toBeInTheDocument();
    });

    it('should not show export button when onExport is not provided', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.queryByLabelText(/export recipes/i)).not.toBeInTheDocument();
    });

    it('should disable import button when syncing', () => {
      const onImport = jest.fn();
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceSyncing} onSync={jest.fn()} onDelete={jest.fn()} onImport={onImport} />
        </MemoryRouter>
      );
      
      const importButton = screen.getByLabelText(/import recipes/i);
      expect(importButton).toBeDisabled();
    });

    it('should disable export button when syncing', () => {
      const onExport = jest.fn();
      
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceSyncing} onSync={jest.fn()} onDelete={jest.fn()} onExport={onExport} />
        </MemoryRouter>
      );
      
      const exportButton = screen.getByLabelText(/export recipes/i);
      expect(exportButton).toBeDisabled();
    });
  });

  // ============================================================================
  // Disabled State Tests
  // ============================================================================

  describe('Disabled State', () => {
    it('should disable sync button when syncing', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceSyncing} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      const syncButton = screen.getByLabelText(/sync/i);
      expect(syncButton).toBeDisabled();
    });

    it('should not disable delete button when syncing', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSourceSyncing} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      const deleteButton = screen.getByLabelText(/delete source/i);
      expect(deleteButton).not.toBeDisabled();
    });
  });

  // ============================================================================
  // Config Tests
  // ============================================================================

  describe('Config Display', () => {
    it('should show enabled status when config.enabled is true', () => {
      render(
        <MemoryRouter>
          <SourceCard source={mockSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('Enabled')).toBeInTheDocument();
    });

    it('should show disabled status when config.enabled is false', () => {
      const sourceDisabled = createMockSource({ 
        config: { folderId: 'root', enabled: false },
      });
      
      render(
        <MemoryRouter>
          <SourceCard source={sourceDisabled} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.getByText('Disabled')).toBeInTheDocument();
    });

    it('should not show config status when config is undefined', () => {
      const sourceNoConfig: AccountSource = {
        ...createMockSource(),
        config: undefined as unknown as AccountSource['config'],
      };
      
      render(
        <MemoryRouter>
          <SourceCard source={sourceNoConfig} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      expect(screen.queryByText('Enabled')).not.toBeInTheDocument();
      expect(screen.queryByText('Disabled')).not.toBeInTheDocument();
    });
  });

  // ============================================================================
  // Source Type Icons
  // ============================================================================

  describe('Source Type Icons', () => {
    it('should render different icons for different source types', () => {
      const googleDriveSource = createMockSource({ type: 'google-drive' as SourceType });
      const dropboxSource = createMockSource({ type: 'dropbox' as SourceType });
      const localSource = createMockSource({ type: 'local' as SourceType });
      
      // Just verify they render without errors
      render(
        <MemoryRouter>
          <SourceCard source={googleDriveSource} onSync={jest.fn()} onDelete={jest.fn()} />
          <SourceCard source={dropboxSource} onSync={jest.fn()} onDelete={jest.fn()} />
          <SourceCard source={localSource} onSync={jest.fn()} onDelete={jest.fn()} />
        </MemoryRouter>
      );
      
      // All should render
      expect(screen.getAllByRole('button')).toHaveLength(6); // 2 buttons per card * 3 cards
    });
  });
});
