import { Suspense, lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import useHashRoute from './hooks/useHashRoute';
import useTeslaLaunchRestore from './hooks/useTeslaLaunchRestore';
import Landing from './pages/Landing';
import LandingEntry from './pages/LandingEntry';
import BootScreen from './components/BootScreen';
import Logo from './components/Logo';

const PreDeliveryMode = lazy(() => import('./pages/PreDeliveryMode'));
const RescuePage = lazy(() => import('./pages/RescuePage'));
const Login = lazy(() => import('./components/Auth/Login'));
const Signup = lazy(() => import('./components/Auth/Signup'));
const OnboardingPanel = lazy(() => import('./panels/OnboardingPanel'));
const AboutMonument = lazy(() => import('./components/landing/AboutMonument'));
const LegalMonument = lazy(() => import('./components/landing/LegalMonument'));
const HowItWorksPage = lazy(() => import('./panels/LandingPage').then((mod) => ({ default: mod.HowItWorksPage })));
const AgentChatPage = lazy(() => import('./panels/LandingPage').then((mod) => ({ default: mod.AgentChatPage })));

function EmailSignupFlow({ onNavigate }) {
  return (
    <div className="min-h-screen bg-[#08090B] text-white flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-[440px]">
        <button
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2 text-white/70 hover:text-white mb-12 transition text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>

        <div className="flex items-center mb-12">
          <Logo className="h-10" onClick={() => onNavigate('landing')} />
        </div>

        <h1 className="text-5xl font-semibold tracking-[-2px] mb-4">Email sign-up is coming soon</h1>
        <p className="text-2xl text-white/70 mb-10">
          During beta, accounts are created with your Tesla account. It's the fastest and most secure way to connect your fleet.
        </p>

        <button
          onClick={() => onNavigate('signup')}
          className="w-full bg-white text-black py-5 rounded-2xl text-lg font-semibold hover:bg-white/90 active:scale-[0.985] transition"
        >
          Continue with Tesla Account
        </button>
      </div>
    </div>
  );
}

export default function PublicApp() {
  const [route, navigate] = useHashRoute();
  useTeslaLaunchRestore(route, navigate);

  if (route === 'landing') {
    return <Landing onNavigate={navigate} />;
  }

  if (route === 'landing-entry') {
    return <LandingEntry onNavigate={navigate} />;
  }

  let page = <Landing onNavigate={navigate} />;
  if (route === 'preview') page = <PreDeliveryMode onNavigate={navigate} />;
  else if (route === 'rescue') page = <RescuePage />;
  else if (route === 'login') page = <Login onNavigate={navigate} />;
  else if (route === 'signup') page = <Signup onNavigate={navigate} />;
  else if (route === 'signup-email') page = <EmailSignupFlow onNavigate={navigate} />;
  else if (route === 'onboarding') page = <OnboardingPanel onNavigate={navigate} />;
  else if (route === 'about') page = <AboutMonument onNavigate={navigate} />;
  else if (route === 'how-it-works') page = <HowItWorksPage onNavigate={navigate} />;
  else if (route === 'privacy' || route === 'terms') page = <LegalMonument type={route} onNavigate={navigate} />;
  else if (route === 'agent') {
    page = (
      <div className="robo-minimal">
        <AgentChatPage onNavigate={navigate} />
      </div>
    );
  }

  return (
    <Suspense fallback={<BootScreen />}>
      {page}
    </Suspense>
  );
}
