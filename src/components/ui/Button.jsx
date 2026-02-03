import React from "react";
import styles from "./Button.module.css";

/**
 * Reusable Button (minimalist)
 *
 * Props:
 * - variant: "default" | "primary" | "ghost" | "danger"
 * - size: "sm" | "md" | "lg"
 * - fullWidth: boolean
 * - disabled: boolean
 * - ariaDisabled: boolean (to allow "disabled" visual state on links)
 * - as: "button" | "a" | React component (e.g. Link)
 */
export default function Button({
  children,
  variant = "default",
  size = "md",
  fullWidth = false,
  disabled = false,
  ariaDisabled = false,
  as: Comp = "button",
  className = "",
  type,
  ...rest
}) {
  const classes = [
    styles.button,
    variant === "primary" ? styles.primary : "",
    variant === "ghost" ? styles.ghost : "",
    variant === "danger" ? styles.danger : "",
    size === "sm" ? styles.sm : "",
    size === "lg" ? styles.lg : "",
    fullWidth ? styles.fullWidth : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const isButton = Comp === "button";

  // For <button>, set `disabled`. For non-button, set aria-disabled.
  const props = {
    className: classes,
    ...(isButton ? { type: type || "button", disabled } : {}),
    ...(!isButton ? { "aria-disabled": ariaDisabled || disabled } : {}),
    ...rest,
  };

  return <Comp {...props}>{children}</Comp>;
}
