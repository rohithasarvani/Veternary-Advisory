import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { InputField } from '../../components/ui/InputField';
import { NotificationBanner } from '../../components/ui/NotificationBanner';
import { getErrorMessage } from '../../utils/constants';

function toE164(val) {
  if (!val) return '';
  const trimmed = val.trim();
  if (trimmed.startsWith('+')) return trimmed;
  return `+91${trimmed}`;
}

export default function FarmerLoginPage() {
  const { login } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e) {
    if (e) e.preventDefault();
    if (!mobile.trim() || !password) {
      setError(t('fillAllFields') || (lang === 'te' ? 'దయచేసి మీ మొబైల్ నంబర్ మరియు పాస్‌వర్డ్ నమోదు చేయండి.' : 'Please enter your mobile number and password.'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await login(toE164(mobile), password);
      if (data.role === 'ADMIN') {
        navigate('/admin');
      } else if (data.role === 'VET_EXPERT') {
        navigate('/expert-home');
      } else {
        navigate('/profile');
      }
    } catch (err) {
      setError(getErrorMessage(err, lang === 'te' ? 'చెల్లని మొబైల్ నంబర్ లేదా పాస్‌వర్డ్.' : 'Invalid mobile number or password.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 440, margin: '20px auto 40px', padding: '0 16px' }}>
      <Card style={{ padding: '28px 24px', borderRadius: 14, boxShadow: '0 4px 18px rgba(0,0,0,0.06)' }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: '0 0 6px', color: '#166534', fontSize: 22 }}>
            {t('farmerLoginTitle') || (lang === 'te' ? 'రైతు లాగిన్' : 'Farmer Login')}
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            {t('farmerLoginSubtitle') || (lang === 'te' ? 'మీ సేవ్ చేసిన దాణా ప్రణాళికలను చూడటానికి మరియు పాల దిగుబడిని పర్యవేక్షించడానికి లాగిన్ అవ్వండి.' : 'Log in to view your saved feed plans and monitor production improvements.')}
          </p>
        </div>

        {error && (
          <div style={{ marginBottom: 16 }}>
            <NotificationBanner type="error">{error}</NotificationBanner>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <InputField
            label={t('mobileNumber') || (lang === 'te' ? 'మొబైల్ నంబర్' : 'Mobile Number')}
            type="tel"
            placeholder={lang === 'te' ? 'ఉదా. 9876543210' : 'e.g. 9876543210'}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
          />

          <InputField
            label={t('password') || (lang === 'te' ? 'పాస్‌వర్డ్' : 'Password')}
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div style={{ marginTop: 20 }}>
            <PrimaryButton type="submit" loading={loading} style={{ width: '100%', padding: '12px', fontSize: 15, fontWeight: 700 }}>
              {t('login') || (lang === 'te' ? 'లాగిన్' : 'Log In')}
            </PrimaryButton>
          </div>
        </form>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)', textAlign: 'center', fontSize: 13 }}>
          <p style={{ margin: '0 0 10px', color: '#475569' }}>
            {t('noAccountPrompt') || (lang === 'te' ? 'ఖాతా లేదా?' : "Don't have an account?")}{' '}
            <Link to="/register" style={{ fontWeight: 600, color: '#166534' }}>
              {t('signUpNow') || (lang === 'te' ? 'ఇక్కడ నమోదు చేసుకోండి' : 'Sign Up Here')}
            </Link>
          </p>

          <div style={{ marginTop: 12 }}>
            <Link to="/dashboard">
              <SecondaryButton style={{ width: '100%', fontSize: 13 }}>
                {t('useWithoutLogin') || (lang === 'te' ? 'లాగిన్ లేకుండా కొనసాగించండి (అతిథి)' : 'Continue without Login (Guest)')}
              </SecondaryButton>
            </Link>
          </div>

          <div style={{ marginTop: 16, fontSize: 12 }}>
            <Link to="/expert-home" style={{ color: '#64748b', textDecoration: 'underline' }}>
              {t('veterinaryPortalLink') || (lang === 'te' ? 'వెటర్నరీ నిపుణులు / అడ్మిన్ పోర్టల్' : 'Veterinary Expert / Admin Portal')}
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
