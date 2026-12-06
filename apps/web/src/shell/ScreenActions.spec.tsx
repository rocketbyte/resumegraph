import { render, screen, within } from '@testing-library/react';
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
      const slot = document.createElement('header');
      document.body.append(slot);
      return (
        <ScreenActionSlotProvider value={slot}>
          <main>
            <ScreenActions>
              <button type="button">Save</button>
            </ScreenActions>
          </main>
        </ScreenActionSlotProvider>
      );
    }
    render(<Harness />);

    const save = { name: 'Save' };
    expect(
      within(screen.getByRole('banner')).getByRole('button', save),
    ).toBeTruthy();
    expect(
      within(screen.getByRole('main')).queryByRole('button', save),
    ).toBeNull();
  });
});
