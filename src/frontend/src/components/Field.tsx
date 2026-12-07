
'use client';

import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type ReactNode,
} from 'react';
import styles from './Field.module.css';

type CommonFieldProps = {
  label: string;
  error?: string;
  hint?: string;
};

type InputFieldProps = CommonFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className' | 'children'> & {
    children?: never;
  };

type SelectFieldProps = CommonFieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'> & {
    type: 'select';
    children: ReactNode;
  };

export type FieldProps = InputFieldProps | SelectFieldProps;

/**
 * Campo reutilizável de formulário: input ou select.
 */
export const Field = forwardRef<HTMLInputElement | HTMLSelectElement, FieldProps>(
  function Field({ label, error, hint, ...fieldProps }, ref) {
    const id = useId();
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;

    const className = `${styles.input} ${error ? styles.invalid : ''}`.trim();

    return (
      <div className={styles.field}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>

        <div className={styles.control}>
          {'children' in fieldProps ? (
            <select
              {...(fieldProps as SelectHTMLAttributes<HTMLSelectElement>)}
              ref={ref as React.Ref<HTMLSelectElement>}
              id={id}
              className={className}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : hint ? hintId : undefined}
            >
              {(fieldProps as SelectFieldProps).children}
            </select>
          ) : (
            <input
              {...(fieldProps as InputHTMLAttributes<HTMLInputElement>)}
              ref={ref as React.Ref<HTMLInputElement>}
              id={id}
              className={className}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : hint ? hintId : undefined}
            />
          )}
        </div>

        {error ? (
          <p className={styles.error} id={errorId}>
            {error}
          </p>
        ) : hint ? (
          <p className={styles.hint} id={hintId}>
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

/** Campo de senha com alternância de visibilidade. */
export const PasswordField = forwardRef<HTMLInputElement, InputFieldProps>(
  function PasswordField({ label, error, hint, ...inputProps }, ref) {
    const id = useId();
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const [visible, setVisible] = useState(false);

    return (
      <div className={styles.field}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>

        <div className={styles.control}>
          <input
            {...inputProps}
            ref={ref}
            id={id}
            type={visible ? 'text' : 'password'}
            className={`${styles.input} ${styles.hasToggle} ${error ? styles.invalid : ''}`.trim()}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
          />

          <button
            type="button"
            className={styles.toggle}
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={visible}
          >
            <i className={`bi ${visible ? 'bi-eye' : 'bi-eye-slash'}`} aria-hidden="true" />
          </button>
        </div>

        {error ? (
          <p className={styles.error} id={errorId}>
            {error}
          </p>
        ) : hint ? (
          <p className={styles.hint} id={hintId}>
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
