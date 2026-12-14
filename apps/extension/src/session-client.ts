import { createTrackerClient, type TrackerClient } from './api.js';
import { firebaseSession } from './auth.js';
import { config } from './config.js';

/** The API, as the signed-in candidate. */
export const trackerClient = (): TrackerClient =>
  createTrackerClient({
    base: config.apiBase,
    work: config.apiWork,
    idToken: () => firebaseSession.idToken(),
  });
