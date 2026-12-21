import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function SsoCallbackPage({ onNavigate }) {
  useEffect(() => {
    // Immediate redirect back into the app. No interstitial screen.
    // We want the user to land directly in the authenticated experience after Tesla/Clerk auth.
    const timer = setTimeout(() => {
      if (onNavigate) {
        onNavigate('overview');
      } else {
        window.location.hash = '#overview';
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [onNavigate]);

  // Render nothing (or an extremely minimal loader) so the transition feels automatic.
  // The Clerk AuthenticateWithRedirectCallback above us handles the session establishment.
  return (
    <div className="min-h-screen bg-[#08090B] text-white flex items-center justify-center">
      <div className="flex items-center gap-3 text-white/60 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Returning to app...
      </div>
    </div>
  );
}
