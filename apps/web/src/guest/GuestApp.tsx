import { useLayoutEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { EditResume, SavedResume } from '../routes/documentRoutes.js';
import { TailorWorkspace } from '../features/tailor/TailorWorkspace.js';
import { themeController } from '../ui/theme.js';
import { LaunchPage } from './LaunchPage.js';
import { GuestLayout } from './GuestLayout.js';

/**
 * The guest pages (`guest-try-before-signup`, #117), standalone and outside the
 * app's shell, for a visitor without an account.
 *
 * Every screen is the app's own, at the app's own address — tailoring (upload
 * only), the preview and the editor — so their links to one another work unchanged and
 * signing up keeps the visitor exactly where they are. `/try` and
 * `/try/tailor` are the entries from the landing page; any other address
 * reopens the visitor's newest resume.
 */
export default function GuestApp() {
  // Always light: the guest pages continue the (light) landing page.
  useLayoutEffect(() => themeController.pin('light'), []);
  return (
    <Routes>
      <Route path="/try" element={<LaunchPage intent="new" />} />
      <Route path="/try/tailor" element={<LaunchPage intent="tailor" />} />
      <Route element={<GuestLayout />}>
        <Route
          path="/resumes/new"
          element={<TailorWorkspace allowCreate={false} />}
        />
        <Route
          path="/resumes/:id/interview"
          element={<TailorWorkspace allowCreate={false} />}
        />
        <Route path="/resumes/:id" element={<SavedResume />} />
        <Route path="/resumes/:id/editor" element={<EditResume />} />
      </Route>
      <Route path="*" element={<LaunchPage intent="resume" />} />
    </Routes>
  );
}
