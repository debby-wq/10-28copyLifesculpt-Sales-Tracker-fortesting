import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { apiRequest } from '@/lib/queryClient';

const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes in milliseconds

export function useInactivityTimeout(isAuthenticated: boolean) {
  const [, setLocation] = useLocation();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Only set up inactivity timeout if user is authenticated
    if (!isAuthenticated) {
      return;
    }

    // Define logout function inside effect to avoid stale closures
    const logout = async () => {
      try {
        await apiRequest('POST', '/api/auth/logout');
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        // Redirect to login regardless of logout API success
        setLocation('/');
      }
    };

    // Define resetTimer function inside effect to ensure stable reference
    const resetTimer = () => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        logout();
      }, INACTIVITY_TIMEOUT);
    };

    // List of events that indicate user activity
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    // Add event listeners for all activity events
    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    // Initialize the timer
    resetTimer();

    // Cleanup function
    return () => {
      // Remove all event listeners
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });

      // Clear timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isAuthenticated, setLocation]);

  return null;
}
