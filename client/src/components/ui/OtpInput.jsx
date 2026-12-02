import { useEffect, useRef, useState } from 'react';

export function OtpInput({ length = 6, onChangeComplete, resetKey, error }) {
  const [digits, setDigits] = useState(Array(length).fill(''));
  const refs = useRef([]);

  useEffect(() => {
    setDigits(Array(length).fill(''));
    refs.current[0]?.focus();
  }, [resetKey, length]);

  function setDigit(i, val) {
    const next = [...digits];
    next[i] = val;
    setDigits(next);
    if (next.every((d) => d !== '')) onChangeComplete(next.join(''));
  }

  function handleChange(i, e) {
    const val = e.target.value.replace(/\D/g, '');
    if (!val) {
      setDigit(i, '');
      return;
    }
    setDigit(i, val[val.length - 1]);
    if (i < length - 1) refs.current[i + 1]?.focus();
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!text) return;
    e.preventDefault();
    const next = Array(length).fill('');
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setDigits(next);
    refs.current[Math.min(text.length, length - 1)]?.focus();
    if (text.length === length) onChangeComplete(text);
  }

  return (
    <div>
      <div className="otp-boxes" onPaste={handlePaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => (refs.current[i] = el)}
            value={d}
            inputMode="numeric"
            maxLength={1}
            aria-label={`Digit ${i + 1}`}
            aria-invalid={!!error}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
          />
        ))}
      </div>
      {error && (
        <p className="field-error" style={{ textAlign: 'center' }} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
