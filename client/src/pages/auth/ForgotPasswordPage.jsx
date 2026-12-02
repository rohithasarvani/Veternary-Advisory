import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { InputField } from '../../components/ui/InputField';
import { OtpInput } from '../../components/ui/OtpInput';
import { PrimaryButton, TextButton } from '../../components/ui/Button';
import { NotificationBanner } from '../../components/ui/NotificationBanner';
import { authApi } from '../../api/endpoints';
import { getErrorMessage } from '../../utils/constants';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [mobileLocal, setMobileLocal] = useState('');
  const [mobile, setMobile] = useState('');
  const [otpDebug, setOtpDebug] = useState(null);
  const [resetToken, setResetToken] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  async function handleStep1(e) {
    e.preventDefault();
    setError(null);
    if (!/^\d{10}$/.test(mobileLocal)) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      const mobile_number = `+91${mobileLocal}`;
      const { data } = await authApi.forgotPassword({ mobile_number });
      setMobile(mobile_number);
      setOtpDebug(data.otp_debug);
      setCooldown(30);
      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleOtpComplete(otp) {
    setError(null);
    try {
      const { data } = await authApi.forgotPasswordVerify({ mobile_number: mobile, otp });
      setResetToken(data.reset_token);
      setStep(3);
    } catch (err) {
      setError(getErrorMessage(err, 'Incorrect or expired code.'));
    }
  }

  async function handleResend() {
    try {
      const { data } = await authApi.resendOtp({ mobile_number: mobile, purpose: 'RESET' });
      setOtpDebug(data.otp_debug);
      setCooldown(30);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleStep3(e) {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ mobile_number: mobile, reset_token: resetToken, new_password: newPassword });
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Reset your password" subtitle={`Step ${step} of 3`}>
      {error && (
        <NotificationBanner type="error" dismissible>
          {error}
        </NotificationBanner>
      )}

      {step === 1 && (
        <form onSubmit={handleStep1} noValidate>
          <InputField
            label="Mobile number"
            type="tel"
            inputMode="numeric"
            placeholder="9876543210"
            value={mobileLocal}
            onChange={(e) => setMobileLocal(e.target.value.replace(/\D/g, '').slice(0, 10))}
          />
          <PrimaryButton type="submit" loading={loading}>
            Send OTP
          </PrimaryButton>
        </form>
      )}

      {step === 2 && (
        <div>
          {otpDebug && (
            <NotificationBanner type="info">
              Dev mode: OTP is <strong className="mono">{otpDebug}</strong>
            </NotificationBanner>
          )}
          <OtpInput length={6} onChangeComplete={handleOtpComplete} resetKey={step} />
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <TextButton onClick={handleResend} disabled={cooldown > 0}>
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </TextButton>
          </div>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={handleStep3} noValidate>
          <InputField label="New password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <InputField label="Confirm new password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          <PrimaryButton type="submit" loading={loading}>
            Set New Password
          </PrimaryButton>
        </form>
      )}

      <p className="muted" style={{ textAlign: 'center', marginTop: 16 }}>
        <Link to="/login">Back to login</Link>
      </p>
    </AuthLayout>
  );
}
