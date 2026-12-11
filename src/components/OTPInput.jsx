import React, { useState, useRef } from 'react';

const OTP_LENGTH = 4;

export default function OTPInput({ onComplete }) {
  const [values, setValues] = useState(Array(OTP_LENGTH).fill(''));
  const refs = useRef([]);

  function complete(next) {
    if (next.every(ch => /^\\d$/.test(ch)) && onComplete) {
      onComplete(next.join(''));
    }
  }

  function handleChange(i, e) {
    const digits = e.target.value.replace(/\\D/g, '');
    if (!digits) {
      const next = [...values];
      next[i] = '';
      setValues(next);
      return;
    }

    const next = [...values];
    const available = OTP_LENGTH - i;
    digits.slice(0, available).split('').forEach((digit, offset) => {
      next[i + offset] = digit;
    });
    setValues(next);

    const nextFocus = Math.min(i + digits.length, OTP_LENGTH - 1);
    refs.current[nextFocus]?.focus();
    complete(next);
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !values[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < OTP_LENGTH - 1) refs.current[i + 1]?.focus();
  }

  function handlePaste(e) {
    const digits = e.clipboardData.getData('text').replace(/\\D/g, '').slice(0, OTP_LENGTH);
    if (!digits) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill('');
    digits.split('').forEach((digit, index) => { next[index] = digit; });
    setValues(next);
    refs.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
    complete(next);
  }

  return (
    <div className="flex justify-center gap-3 mb-4" aria-label="Four-digit verification code">
      {values.map((v, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          pattern="[0-9]*"
          maxLength={OTP_LENGTH}
          value={v}
          aria-label={`OTP digit ${i + 1} of ${OTP_LENGTH}`}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-school focus:outline-none"
        />
      ))}
    </div>
  );
}
