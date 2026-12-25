import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { m } from '../../i18n/index.js';
import { useGoogleCalendar } from './googleCalendar.js';
import { takeGoogleReturn } from './returnAddress.js';

/**
 * Where Google sends the owner back: finishes the connection with their own
 * sign-in, then shows the Calendar, which says how it went.
 */
export function GoogleCalendarReturn() {
  const { finish } = useGoogleCalendar();
  const navigate = useNavigate();
  /* The code works once, and StrictMode runs an effect twice. */
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void finish(takeGoogleReturn()).then(() =>
      navigate('/calendar', { replace: true }),
    );
  }, [finish, navigate]);
  return <LoadingState label={m.gcal_connecting()} />;
}
