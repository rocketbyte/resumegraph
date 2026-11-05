import { lazy, Suspense, useLayoutEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { EditResume, SavedResume } from '../routes/documentRoutes.js';
import { LaunchPage } from './LaunchPage.js';
import { StartPage } from './StartPage.js';
import { GuestLayout } from './GuestLayout.js';
import { themeController } from '@/lib/theme';

/* Tailoring is the full-screen wizard (#139), loaded when it opens. */
const TailorWizard = lazy(
  () => import('../features/tailor-wizard/TailorWizard.js'),
);
const wizard = (
  <Suspense fallback={null}>
    <TailorWizard guest allowCreate={false} />
  </Suspense>
);

/**
 * The guest pages (`guest-try-before-signup`, #117), standalone and outside the
 * app's shell, for a visitor without an account.
 *
 * Every screen is the app's own, at the app's own address — tailoring (upload
 * only), the preview and the editor — so their links to one another work unchanged and
 * signing up keeps the visitor exactly where they are. `/try/start` (the
 * choice between the two), `/try` and `/try/tailor` are the entries from the
 * landing page; any other address
 * reopens the visitor's newest resume.
 */
export default function GuestApp() {
  // Always light: the guest pages continue the (light) landing page.
  useLayoutEffect(() => themeController.pin('light'), []);
  return (
    <Routes>
      {/* "Build a resume with AI": choose tailored or blank, then go on. */}
      <Route path="/try/start" element={<StartPage />} />
      <Route path="/try" element={<LaunchPage intent="new" />} />
      <Route path="/try/tailor" element={<LaunchPage intent="tailor" />} />
      {/* Full screen, outside the guest layout: the wizard is the whole page. */}
      <Route path="/resumes/new" element={wizard} />
      <Route path="/resumes/:id/interview" element={wizard} />
      <Route element={<GuestLayout />}>
        <Route path="/resumes/:id" element={<SavedResume />} />
        <Route path="/resumes/:id/editor" element={<EditResume />} />
      </Route>
      <Route path="*" element={<LaunchPage intent="resume" />} />
    </Routes>
  );
}
