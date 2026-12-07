import { useState, type FC } from 'react';
import { Navigate, useLocation } from 'react-router';
import { AuthForm } from '../components/AuthForm';
import { HelpModal } from '@/components/layout/HelpModal';
import { useMe } from '../api/auth';

export const AuthPage: FC = () => {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const location = useLocation();
  const me = useMe();
  const fromState = (location.state as { from?: string } | null)?.from;
  const redirectTarget =
    typeof fromState === 'string' &&
    fromState.startsWith('/') &&
    !fromState.startsWith('//') &&
    !fromState.startsWith('/auth')
      ? fromState
      : '/home';

  if (me.data) {
    if (me.data.roles?.includes('admin')) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to={redirectTarget} replace />;
  }

  const handleForgotPassword = () => {
    setIsHelpOpen(true);
  };

  return (
    <div className="auth-page min-h-screen flex flex-col text-slate-800 antialiased selection:bg-blue-100 selection:text-[#002045]">
      <main className="auth-main flex-1 flex items-center justify-center px-4">
        <div className="auth-card w-full">
          <AuthForm onForgotPassword={handleForgotPassword} />
        </div>
      </main>

      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} type="forgot_password" />
    </div>
  );
};
