import React from "react";
import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import DescriptionCell from "../common/TruncatedText";
import { formatNGN } from "../../utils/currency";
import {
  getRemaining,
  getInitials,
  avatarColor,
  formatMonthDay,
  statusLabel,
  isSettled,
} from "../../utils/debtHelpers";

export default function DebtCard({ debt }) {
  if (!debt || !debt._id) return null;

  const remaining = getRemaining(debt);
  const status = statusLabel(debt);
  const badgeClass =
    status === "Overdue"
      ? "sanwo-badge--overdue"
      : status === "Settled"
      ? "sanwo-badge--settled"
      : "sanwo-badge--pending";

  return (
    <Link to={`/debts/${debt._id}`} className="sanwo-card debt-card">
      <span className="sanwo-avatar" style={{ background: avatarColor(debt.name) }}>
        {getInitials(debt.name)}
      </span>
      <div className="debt-card__body">
        <div className="debt-card__top">
          <p className="debt-card__name">{debt.name}</p>
          <span className={`debt-card__dir ${debt.status}`}>
            {debt.status === "dr" ? (
              <>
                <ArrowUpRight size={14} /> Owed by me
              </>
            ) : (
              <>
                <ArrowDownLeft size={14} /> Owed to me
              </>
            )}
          </span>
        </div>
        {debt.description && String(debt.description).trim() && (
          <div className="debt-card__desc">
            <DescriptionCell text={debt.description} />
          </div>
        )}
        <div className="debt-card__bottom">
          <div>
            <span
              className="debt-card__amount"
              style={
                isSettled(debt)
                  ? { textDecoration: "line-through", color: "var(--text-muted)" }
                  : undefined
              }
            >
              {formatNGN(remaining)}
            </span>
            {debt.dateDue && (
              <span className="debt-card__date">{formatMonthDay(debt.dateDue)}</span>
            )}
          </div>
          <span className={`sanwo-badge ${badgeClass}`}>• {status}</span>
        </div>
      </div>
      <ChevronRight size={18} color="var(--text-muted)" />
    </Link>
  );
}
