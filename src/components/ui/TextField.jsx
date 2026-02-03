import React from "react";
import styles from "./TextField.module.css";

/**
 * Minimalist, reusable input component (H&M-ish vibe):
 * - label + helper text
 * - error state
 * - optional left/right slots (icons)
 * - supports input or textarea
 */
export default function TextField({
  label,
  name,
  type = "text",
  value,
  defaultValue,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  disabled = false,
  required = false,
  error,
  helperText,
  hint,
  inputMode,
  maxLength,
  minLength,
  left,
  right,
  as = "input", // "input" | "textarea"
  rows = 3,
  className = "",
  ...rest
}) {
  const describedByIds = [];
  const helperId = helperText ? `${name || "field"}-help` : null;
  const errorId = error ? `${name || "field"}-error` : null;
  const hintId = hint ? `${name || "field"}-hint` : null;

  if (hintId) describedByIds.push(hintId);
  if (helperId) describedByIds.push(helperId);
  if (errorId) describedByIds.push(errorId);

  const InputTag = as === "textarea" ? "textarea" : "input";

  return (
    <div className={`${styles.root} ${className}`}>
      {label ? (
        <label className={styles.label} htmlFor={name}>
          {label}
          {required ? <span className={styles.required}> *</span> : null}
        </label>
      ) : null}

      {hint ? (
        <div id={hintId || undefined} className={styles.hint}>
          {hint}
        </div>
      ) : null}

      <div
        className={[
          styles.control,
          disabled ? styles.isDisabled : "",
          error ? styles.hasError : "",
        ].join(" ")}
      >
        {left ? <div className={styles.slot}>{left}</div> : null}

        <InputTag
          id={name}
          name={name}
          type={as === "textarea" ? undefined : type}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          inputMode={inputMode}
          maxLength={maxLength}
          minLength={minLength}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedByIds.length ? describedByIds.join(" ") : undefined}
          className={styles.input}
          rows={as === "textarea" ? rows : undefined}
          {...rest}
        />

        {right ? <div className={styles.slot}>{right}</div> : null}
      </div>

      {helperText ? (
        <div id={helperId || undefined} className={styles.helper}>
          {helperText}
        </div>
      ) : null}

      {error ? (
        <div id={errorId || undefined} className={styles.error} role="alert">
          {error}
        </div>
      ) : null}
    </div>
  );
}
