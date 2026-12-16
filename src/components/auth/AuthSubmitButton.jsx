import React from "react";
import PendingButton from "../common/PendingButton";

export default function AuthSubmitButton({
  pending,
  idleLabel,
  pendingLabel,
  className = "sanwo-btn sanwo-btn--primary sanwo-btn--block",
  type = "submit",
  onClick,
}) {
  return (
    <PendingButton
      type={type}
      className={className}
      pending={pending}
      idleLabel={idleLabel}
      pendingLabel={pendingLabel}
      onClick={onClick}
    />
  );
}
