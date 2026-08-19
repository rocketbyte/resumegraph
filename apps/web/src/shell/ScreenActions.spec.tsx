import { render, screen } from '@testing-library/react';
import { ScreenActions, ScreenActionSlotProvider } from './ScreenActions.js';

/**
 * A screen's actions, in the bar the shell already draws.
 *
 * Two behaviours, and the second is the one worth defending: outside a shell
 * the actions are rendered IN PLACE rather than dropped. A component that
 * silently discards its own buttons when mounted somewhere unexpected is a
 * component whose tests pass while the buttons are gone — which is exactly the
 * failure this indirection could have introduced.
 */
describe('ScreenActions', () => {
  it('renders into the shell’s slot when there is one', () => {
    function Harness() {
      const slot = document.createElement('div');
      slot.id = 'slot';
      document.body.append(slot);
      return (
        <ScreenActionSlotProvider value={slot}>
          <div id="screen">
            <ScreenActions>
              <button type="button">Save</button>
            </ScreenActions>
          </div>
        </ScreenActionSlotProvider>
      );
    }
    render(<Harness />);

    const save = screen.getByRole('button', { name: 'Save' });
    expect(save.closest('#slot')).toBeTruthy();
    expect(save.closest('#screen')).toBeNull();
  });

  it('renders in place when there is no shell, rather than dropping them', () => {
    render(
      <div id="screen">
        <ScreenActions>
          <button type="button">Save</button>
        </ScreenActions>
      </div>,
    );

    const save = screen.getByRole('button', { name: 'Save' });
    expect(save.closest('#screen')).toBeTruthy();
  });
});
