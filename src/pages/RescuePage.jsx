import RescueCard from '../components/monument/RescueCard';
import { monument } from '../components/monument/monumentTokens';
import { decodeRescueHash } from '../utils/rescueShare';

export default function RescuePage() {
  const card = decodeRescueHash(typeof window !== 'undefined' ? window.location.hash : '');
  return (
    <div className="min-h-[100dvh] px-5 py-10" style={{ backgroundColor: monument.canvas }} data-testid="rescue-page">
      <div className="mx-auto w-full max-w-lg">
        <RescueCard card={card} />
      </div>
    </div>
  );
}
