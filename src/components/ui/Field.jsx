import { cx } from '../../lib/cx';

/** Label + pesan error/hint. Hubungkan input dengan `id` yang sama dengan `htmlFor`. */
export function Field({ label, htmlFor, error, hint, required, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Props aksesibilitas standar untuk input yang punya error. */
export function invalidProps(id, error) {
  return error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};
}

// Batas bawaan isian teks: semua field dibatasi 255 karakter kecuali diberi `maxLength` sendiri (yang lebih kecil).
export const MAX_TEXT_LENGTH = 255;

export function Input({ className, maxLength = MAX_TEXT_LENGTH, ...rest }) {
  return <input className={cx('input', className)} maxLength={maxLength} {...rest} />;
}

export function Select({ className, children, ...rest }) {
  return (
    <select className={cx('input pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className, maxLength = MAX_TEXT_LENGTH, ...rest }) {
  return <textarea className={cx('input min-h-20', className)} maxLength={maxLength} {...rest} />;
}
