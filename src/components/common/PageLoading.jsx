import React from "react";
import Loader from "react-loader-spinner";

export default function PageLoading({ label = "Loading…" }) {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      <Loader type="TailSpin" color="var(--sanwo-green)" height={40} width={40} />
      {label ? <p className="page-loading__label">{label}</p> : null}
    </div>
  );
}
