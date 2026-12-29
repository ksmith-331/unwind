import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { ProfileLibraryShell } from '@/components/profile-library-shell';

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    push: pushMock,
    navigate: vi.fn(),
  },
  Stack: Object.assign(
    ({ children }: { children: ReactNode }) => <div>{children}</div>,
    {
      Screen: () => null,
    },
  ),
  useFocusEffect: (callback: () => (() => void) | void) => {
    callback();
  },
}));

vi.mock('@/hooks/use-reduced-motion', () => ({
  useReducedMotion: () => true,
}));

vi.mock('@/hooks/use-active-subtab', () => ({
  useActiveSubTab: () => 'Inventory',
}));

vi.mock('@/hooks/use-subtab-swipe', () => ({
  useSubTabSwipe: () => ({ panHandlers: {} }),
}));

vi.mock('@/components/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/sub-tabs', () => ({
  SubTabs: () => null,
}));

vi.mock('@/components/floating-action-tray', () => ({
  FloatingActionTray: ({
    actions,
    isOpen,
    onToggle,
    onActionPress,
    trayTitle,
  }: {
    actions: string[];
    isOpen: boolean;
    onToggle: () => void;
    onActionPress?: (action: string) => void;
    trayTitle?: string;
  }) => (
    <div>
      <button onClick={onToggle} type="button">
        Toggle FAB
      </button>
      {trayTitle ? <span>{trayTitle}</span> : null}
      {isOpen
        ? actions.map((action) => (
            <button key={action} onClick={() => onActionPress?.(action)} type="button">
              {action}
            </button>
          ))
        : null}
    </div>
  ),
}));

describe('ProfileLibraryShell Inventory FAB behavior', () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it('shows only Create inventory action and no coming-soon heading for Inventory', () => {
    render(<ProfileLibraryShell />);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle FAB' }));

    expect(screen.getByRole('button', { name: 'Create an inventory item' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add an inventory item' })).toBeNull();
    expect(screen.queryByText('Coming soon')).toBeNull();
  });

  it('navigates to create inventory and closes menu when action is selected', async () => {
    render(<ProfileLibraryShell />);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle FAB' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create an inventory item' }));

    expect(pushMock).toHaveBeenCalledWith('/inventory/create');
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Create an inventory item' })).toBeNull();
    });
  });
});
