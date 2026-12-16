import React from "react";

export default function PendingButton({
  pending,
  idleLabel,
  pendingLabel,
  className = "sanwo-btn sanwo-btn--primary",
  type = "button",
  onClick,
  disabled = false,
  children,
}) {
  const isPending = Boolean(pending);
  const label = isPending ? pendingLabel || idleLabel : idleLabel;

  return (
    <button
      type={type}
      className={`${className}${isPending ? " is-pending" : ""}`}
      disabled={isPending || disabled}
      onClick={onClick}
      aria-busy={isPending ? "true" : "false"}
    >
      {isPending && <span className="btn-spinner" aria-hidden="true" />}
      {label != null ? label : children}
    </button>
  );
}
