import { useId, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export function InputField({ label, error, hint, type = 'text', className = '', ...rest }) {
  const { lang, t } = useLanguage();
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const errorId = error ? `${id}-error` : undefined;

  const showText = t('show') || (lang === 'te' ? 'చూపించు' : 'Show');
  const hideText = t('hide') || (lang === 'te' ? 'దాచు' : 'Hide');

  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <div className={isPassword ? 'input-with-action' : undefined}>
        <input
          id={id}
          type={isPassword ? (show ? 'text' : 'password') : type}
          aria-invalid={!!error}
          aria-describedby={errorId}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className="input-action-btn"
            aria-label={show ? hideText : showText}
            onClick={() => setShow((s) => !s)}
          >
            {show ? hideText : showText}
          </button>
        )}
      </div>
      {error && (
        <div className="field-error" id={errorId} role="alert">
          {error}
        </div>
      )}
      {!error && hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}
