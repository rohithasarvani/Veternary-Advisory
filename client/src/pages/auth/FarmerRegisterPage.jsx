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

export default function FarmerRegisterPage() {
  const { register } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRegister(e) {
    if (e) e.preventDefault();
    setError('');

    if (!mobile.trim() || !password || !confirmPassword) {
      setError(t('fillRequiredFields') || (lang === 'te' ? 'దయచేసి మొబైల్ నంబర్, పాస్‌వర్డ్ మరియు నిర్ధారణ పాస్‌వర్డ్‌లను నమోదు చేయండి.' : 'Please enter mobile number, password, and confirm password.'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('passwordsDoNotMatch') || (lang === 'te' ? 'పాస్‌వర్డ్‌లు సరిపోలడం లేదు. దయచేసి మళ్లీ నమోదు చేయండి.' : 'Passwords do not match. Please re-enter.'));
      return;
    }

    if (password.length < 6) {
      setError(t('passwordMinLength') || (lang === 'te' ? 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.' : 'Password must be at least 6 characters long.'));
      return;
    }

    setLoading(true);
    try {
      await register({
        mobile_number: toE164(mobile),
        name: name.trim() || 'Farmer',
        password,
      });
      navigate('/profile');
    } catch (err) {
      setError(getErrorMessage(err, lang === 'te' ? 'ఖాతాను సృష్టించడం సాధ్యం కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.' : 'Could not create account. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 460, margin: '20px auto 40px', padding: '0 16px' }}>
      <Card style={{ padding: '28px 24px', borderRadius: 14, boxShadow: '0 4px 18px rgba(0,0,0,0.06)' }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: '0 0 6px', color: '#166534', fontSize: 22 }}>
            {t('farmerRegisterTitle') || (lang === 'te' ? 'రైతు నమోదు' : 'Farmer Sign Up')}
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            {t('farmerRegisterSubtitle') || (lang === 'te' ? 'మీ దాణా ప్రణాళికలను భద్రపరచడానికి మరియు పశువుల ఉత్పాదకతను ట్రాక్ చేయడానికి ఖాతాను సృష్టించండి.' : 'Create an account to save your feed formulations and track your livestock productivity improvements.')}
          </p>
        </div>

        {error && (
          <div style={{ marginBottom: 16 }}>
            <NotificationBanner type="error">{error}</NotificationBanner>
          </div>
        )}

        <form onSubmit={handleRegister}>
          <InputField
            label={t('mobileNumber') || (lang === 'te' ? 'మొబైల్ నంబర్' : 'Mobile Number')}
            type="tel"
            placeholder={lang === 'te' ? 'ఉదా. 9876543210' : 'e.g. 9876543210'}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
          />

          <InputField
            label={`${t('farmerNameLabel') || (lang === 'te' ? 'రైతు పేరు' : 'Farmer Name')} (${t('optional') || (lang === 'te' ? 'ఐచ్ఛికం' : 'Optional')})`}
            type="text"
            placeholder={lang === 'te' ? 'ఉదా. రమేష్' : 'e.g. Ramesh'}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <InputField
            label={t('password') || (lang === 'te' ? 'పాస్‌వర్డ్' : 'Password')}
            type="password"
            placeholder={lang === 'te' ? 'కనీసం 6 అక్షరాలు' : 'At least 6 characters'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <InputField
            label={t('confirmPassword') || (lang === 'te' ? 'పాస్‌వర్డ్‌ను నిర్ధారించండి' : 'Confirm Password')}
            type="password"
            placeholder={lang === 'te' ? 'పాస్‌వర్డ్‌ను మళ్లీ నమోదు చేయండి' : 'Re-enter password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <div style={{ marginTop: 20 }}>
            <PrimaryButton type="submit" loading={loading} style={{ width: '100%', padding: '12px', fontSize: 15, fontWeight: 700 }}>
              {t('signUpBtn') || (lang === 'te' ? 'నమోదు చేసుకుని కొనసాగించండి' : 'Sign Up & Continue')}
            </PrimaryButton>
          </div>
        </form>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)', textAlign: 'center', fontSize: 13 }}>
          <p style={{ margin: '0 0 10px', color: '#475569' }}>
            {t('haveAccountPrompt') || (lang === 'te' ? 'ఇప్పటికే నమోదు చేసుకున్నారా?' : 'Already registered?')}{' '}
            <Link to="/login" style={{ fontWeight: 600, color: '#166534' }}>
              {t('login') || (lang === 'te' ? 'లాగిన్' : 'Log In')}
            </Link>
          </p>

          <div style={{ marginTop: 12 }}>
            <Link to="/dashboard">
              <SecondaryButton style={{ width: '100%', fontSize: 13 }}>
                {t('useWithoutLogin') || (lang === 'te' ? 'నమోదు లేకుండా కొనసాగించండి (అతిథి)' : 'Continue without Sign Up (Guest)')}
              </SecondaryButton>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
