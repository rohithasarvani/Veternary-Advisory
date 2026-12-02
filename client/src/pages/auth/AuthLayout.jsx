import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../context/LanguageContext';

export function AuthLayout({ title, subtitle, children }) {
  const { lang, t } = useLanguage();
  return (
    <div className="auth-shell">
      <div className="auth-card-wrap">
        <div style={{ textAlign: 'center', marginBottom: 18, color: '#fff' }}>
          <div className="logo-mark" style={{ margin: '0 auto 10px', background: '#fff', color: 'var(--primary)' }}>
            VD
          </div>
          <h1 style={{ color: '#fff', fontSize: 22, marginBottom: 4 }}>
            {t('appName') || (lang === 'te' ? 'వెట్ దర్పణ్' : 'Vet Darpan')}
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0 }}>
            {t('appSubtitle') || (lang === 'te' ? 'సమతుల్య పశు దాణా ప్రణాళిక' : 'Livestock Feed Formulation')}
          </p>
        </div>
        <Card>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
          {children}
        </Card>
      </div>
    </div>
  );
}
