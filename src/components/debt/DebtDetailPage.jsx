import React, { Component } from "react";
import { Link } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  Plus,
  Check,
  MessageSquare,
  Pencil,
  Trash2,
  X,
  ArrowLeft,
  RotateCcw,
} from "lucide-react";
import AppShell from "../layout/AppShell";
import DescriptionCell from "../common/TruncatedText";
import PendingButton from "../common/PendingButton";
import PageLoading from "../common/PageLoading";
import {
  getDebt,
  deleteDebt,
  clearDebt,
  reopenDebt,
  previewReminderEmail,
  addRepayment,
  deleteRepayment,
} from "../../services/debtService";
import { formatNGN } from "../../utils/currency";
import {
  getPaid,
  getRemaining,
  isSettled,
  statusLabel,
  directionShort,
  formatShortDate,
  isAggregateDebt,
} from "../../utils/debtHelpers";
import "../../styles/debt-detail.scss";

class DebtDetailPage extends Component {
  state = {
    debt: null,
    loading: true,
    showDelete: false,
    showSettle: false,
    showRepayment: false,
    showReminder: false,
    reminderHtml: "",
    actionError: "",
    marking: false,
    deleting: false,
    reminding: false,
    removingRepayId: null,
    repayment: { amount: "", date: new Date(), note: "" },
    repayError: "",
    savingRepay: false,
  };

  async componentDidMount() {
    await this.load();
  }

  busy = () =>
    this.state.marking ||
    this.state.deleting ||
    this.state.reminding ||
    this.state.savingRepay ||
    Boolean(this.state.removingRepayId);

  load = async () => {
    const { id } = this.props.match.params;
    if (!id || id === "new" || id === "debittotal" || id === "credittotal") {
      toast.error("Record not found");
      this.props.history.replace("/records");
      return;
    }
    try {
      const { data } = await trackPromise(getDebt(id));
      if (!data || isAggregateDebt(data) || !data._id) {
        toast.error("Record not found");
        this.setState({ debt: null, loading: false });
        this.props.history.replace("/records");
        return;
      }
      this.setState({ debt: data, loading: false });
    } catch (ex) {
      this.setState({ debt: null, loading: false });
      toast.error((ex.response && ex.response.data) || "Could not load record");
      this.props.history.replace("/records");
    }
  };

  confirmDelete = async () => {
    if (this.state.deleting) return;
    this.setState({ deleting: true, actionError: "" });
    try {
      await trackPromise(deleteDebt(this.state.debt._id));
      toast.success("Record deleted");
      this.props.history.replace("/records");
    } catch (ex) {
      this.setState({
        deleting: false,
        showDelete: true,
        actionError: (ex.response && ex.response.data) || "Delete failed",
      });
    }
  };

  settle = async () => {
    if (this.state.marking) return;
    this.setState({ marking: true, showSettle: false, actionError: "" });
    try {
      const { data } = await trackPromise(clearDebt(this.state.debt._id));
      toast.success("Marked as settled");
      this.setState({
        debt: data || { ...this.state.debt, clearedAt: new Date() },
        marking: false,
      });
      await this.load();
    } catch (ex) {
      this.setState({
        marking: false,
        showSettle: true,
        actionError: (ex.response && ex.response.data) || "Could not settle",
      });
    }
  };

  reopen = async () => {
    if (this.state.marking) return;
    this.setState({ marking: true, actionError: "" });
    try {
      await trackPromise(reopenDebt(this.state.debt._id));
      toast.success("Reopened");
      this.setState({ marking: false });
      await this.load();
    } catch (ex) {
      this.setState({
        marking: false,
        actionError: (ex.response && ex.response.data) || "Could not reopen",
      });
    }
  };

  openReminder = async () => {
    if (this.state.reminding) return;
    const { debt } = this.state;
    this.setState({ reminding: true, actionError: "" });
    try {
      const { data } = await trackPromise(
        previewReminderEmail({
          name: debt.name,
          description: debt.description,
          amount: getRemaining(debt),
          remaining: getRemaining(debt),
          dateDue: debt.dateDue,
          status: debt.status,
          partyEmail: debt.partyEmail,
        })
      );
      this.setState({
        reminding: false,
        showReminder: true,
        reminderHtml: (data && (data.html || data.preview || data.message)) || JSON.stringify(data),
      });
    } catch (ex) {
      this.setState({
        reminding: false,
        actionError: (ex.response && ex.response.data) || "Preview failed",
      });
    }
  };

  saveRepayment = async (e) => {
    e.preventDefault();
    if (this.state.savingRepay) return;
    const { repayment, debt } = this.state;
    const amount = Number(repayment.amount);
    const remaining = getRemaining(debt);
    if (!amount || amount <= 0) {
      this.setState({ repayError: "Enter a valid amount" });
      return;
    }
    if (amount > remaining) {
      this.setState({ repayError: `Cannot exceed remaining (${formatNGN(remaining)})` });
      return;
    }
    this.setState({ savingRepay: true, repayError: "" });
    try {
      const { data } = await trackPromise(
        addRepayment(debt._id, {
          amount,
          date: repayment.date,
          note: repayment.note || undefined,
        })
      );
      toast.success("Payment recorded");
      this.setState({
        debt: data,
        showRepayment: false,
        savingRepay: false,
        repayment: { amount: "", date: new Date(), note: "" },
      });
    } catch (ex) {
      this.setState({
        savingRepay: false,
        repayError: (ex.response && ex.response.data) || "Could not save payment",
      });
    }
  };

  removeRepayment = async (repaymentId) => {
    if (this.state.removingRepayId || this.busy()) return;
    if (!window.confirm("Delete this payment?")) return;
    this.setState({ removingRepayId: repaymentId, actionError: "" });
    try {
      const { data } = await trackPromise(
        deleteRepayment(this.state.debt._id, repaymentId)
      );
      toast.success("Payment removed");
      this.setState({ debt: data, removingRepayId: null });
    } catch (ex) {
      this.setState({
        removingRepayId: null,
        actionError: (ex.response && ex.response.data) || "Could not delete payment",
      });
    }
  };

  render() {
    const {
      debt,
      loading,
      showDelete,
      showSettle,
      showRepayment,
      showReminder,
      reminderHtml,
      repayment,
      repayError,
      savingRepay,
      marking,
      deleting,
      reminding,
      removingRepayId,
      actionError,
    } = this.state;

    if (loading || !debt) {
      return (
        <AppShell>
          <div className="sanwo-page">
            <PageLoading label="Loading record…" />
          </div>
        </AppShell>
      );
    }

    const paid = getPaid(debt);
    const remaining = getRemaining(debt);
    const amount = Number(debt.amount) || 0;
    const pct = amount > 0 ? Math.min(100, Math.round((paid / amount) * 100)) : 0;
    const settled = isSettled(debt);
    const status = statusLabel(debt);
    const badgeClass =
      status === "Overdue"
        ? "sanwo-badge--overdue"
        : status === "Settled"
        ? "sanwo-badge--settled"
        : "sanwo-badge--pending";
    const repayments = debt.repayments || [];
    const busy = this.busy();

    return (
      <AppShell>
        <div className="sanwo-page debt-detail">
          <button
            type="button"
            className="sanwo-btn sanwo-btn--ghost"
            style={{ marginBottom: "0.75rem", paddingLeft: 0 }}
            onClick={() => this.props.history.push("/records")}
            disabled={busy}
          >
            <ArrowLeft size={16} /> Back to records
          </button>

          <div className="debt-detail__header">
            <h1>{debt.name}</h1>
            <div className="sub">
              {directionShort(debt)}
              {debt.description && String(debt.description).trim()
                ? ` · ${debt.description}`
                : ""}
            </div>
          </div>

          <div className="debt-detail__balance">
            <div>
              <div className="label">Remaining balance</div>
              <div className="amount">{formatNGN(remaining)}</div>
            </div>
            <span className={`sanwo-badge ${badgeClass}`}>• {status}</span>
          </div>

          <div className="debt-progress">
            <div className="bar">
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="meta">
              <span>
                Paid {formatNGN(paid)} ({pct}%)
              </span>
              <span>Remaining {formatNGN(remaining)}</span>
            </div>
          </div>

          <div className="debt-grid">
            <div>
              <div className="label">Original amount</div>
              <div className="value">{formatNGN(amount)}</div>
            </div>
            <div>
              <div className="label">Total repaid</div>
              <div className="value">{formatNGN(paid)}</div>
            </div>
            <div>
              <div className="label">Date borrowed</div>
              <div className="value">{formatShortDate(debt.dateIncurred)}</div>
            </div>
            <div>
              <div className="label">Due date</div>
              <div className="value">{formatShortDate(debt.dateDue)}</div>
            </div>
            {debt.partyEmail && (
              <div className="full">
                <div className="label">Their email</div>
                <div className="value">{debt.partyEmail}</div>
              </div>
            )}
            {debt.description && String(debt.description).trim() && (
              <div className="full">
                <div className="label">Description</div>
                <div className="value">
                  <DescriptionCell text={debt.description} />
                </div>
              </div>
            )}
          </div>

          <h3 style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>
            Payment history ({repayments.length})
          </h3>
          {repayments.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              No repayments recorded yet.
            </p>
          ) : (
            <div className="repayment-list">
              {repayments.map((r) => (
                <div key={r._id} className="repayment-item">
                  <div className="icon">
                    <Check size={16} />
                  </div>
                  <div className="meta">
                    <p className="note">{r.note || "Payment"}</p>
                    <p className="date">{formatShortDate(r.date)}</p>
                  </div>
                  <div className="amt">{formatNGN(r.amount)}</div>
                  <button
                    type="button"
                    className="sanwo-icon-btn"
                    aria-label="Delete payment"
                    disabled={busy}
                    onClick={() => this.removeRepayment(r._id)}
                  >
                    {removingRepayId === r._id ? (
                      <span className="btn-spinner" aria-hidden="true" />
                    ) : (
                      <Trash2 size={16} color="var(--danger)" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}

          {actionError && !showDelete && !showSettle && !showRepayment && (
            <div className="sanwo-error" style={{ marginTop: "0.75rem" }}>
              {actionError}
            </div>
          )}

          <div className="debt-actions">
            {!settled && (
              <button
                type="button"
                className="sanwo-btn sanwo-btn--primary"
                disabled={busy}
                onClick={() =>
                  this.setState({
                    showRepayment: true,
                    repayment: { amount: "", date: new Date(), note: "" },
                    repayError: "",
                  })
                }
              >
                <Plus size={16} /> Record payment
              </button>
            )}
            {!settled ? (
              <PendingButton
                className="sanwo-btn sanwo-btn--secondary"
                pending={marking}
                disabled={busy && !marking}
                idleLabel={
                  <>
                    <Check size={16} /> Mark settled
                  </>
                }
                pendingLabel="Marking settled…"
                onClick={() => this.setState({ showSettle: true, actionError: "" })}
              />
            ) : (
              <PendingButton
                className="sanwo-btn sanwo-btn--secondary span-2"
                pending={marking}
                disabled={busy && !marking}
                idleLabel={
                  <>
                    <RotateCcw size={16} /> Reopen
                  </>
                }
                pendingLabel="Reopening…"
                onClick={this.reopen}
              />
            )}
            {debt.partyEmail && !settled && (
              <PendingButton
                className="sanwo-btn sanwo-btn--secondary span-2"
                pending={reminding}
                disabled={busy && !reminding}
                idleLabel={
                  <>
                    <MessageSquare size={16} /> Preview reminder
                  </>
                }
                pendingLabel="Loading preview…"
                onClick={this.openReminder}
              />
            )}
          </div>

          <div className="debt-footer-actions">
            <Link
              to={`/debts/${debt._id}/edit`}
              className={`sanwo-btn sanwo-btn--ghost${busy ? " is-disabled" : ""}`}
              onClick={(e) => busy && e.preventDefault()}
              aria-disabled={busy ? "true" : "false"}
            >
              <Pencil size={16} /> Edit record
            </Link>
            <button
              type="button"
              className="sanwo-icon-btn"
              aria-label="Delete"
              disabled={busy}
              onClick={() => this.setState({ showDelete: true, actionError: "" })}
            >
              <Trash2 size={18} color="var(--danger)" />
            </button>
          </div>
        </div>

        {showRepayment && (
          <div
            className="sanwo-modal-backdrop"
            onClick={() => !savingRepay && this.setState({ showRepayment: false })}
          >
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="sanwo-icon-btn sanwo-modal__close"
                onClick={() => !savingRepay && this.setState({ showRepayment: false })}
                aria-label="Close"
                disabled={savingRepay}
              >
                <X size={18} />
              </button>
              <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>{debt.name}</h2>
              <p style={{ color: "var(--text-secondary)", marginTop: 0 }}>
                {directionShort(debt)}
                {debt.description && String(debt.description).trim()
                  ? ` · ${debt.description}`
                  : ""}
              </p>
              <div className="debt-detail__balance">
                <div>
                  <div className="label">Remaining balance</div>
                  <div className="amount">{formatNGN(remaining)}</div>
                </div>
              </div>
              <form onSubmit={this.saveRepayment}>
                <h3 style={{ fontSize: "1rem" }}>Record a payment</h3>
                <div className="sanwo-field">
                  <label className="sanwo-label">Amount (₦)</label>
                  <input
                    className="sanwo-input"
                    type="number"
                    min="1"
                    step="1"
                    value={repayment.amount}
                    disabled={savingRepay}
                    onChange={(e) =>
                      this.setState({
                        repayment: { ...repayment, amount: e.target.value },
                      })
                    }
                    required
                  />
                </div>
                <div className="sanwo-field">
                  <label className="sanwo-label">Payment date</label>
                  <DatePicker
                    selected={repayment.date}
                    onChange={(date) =>
                      !savingRepay &&
                      this.setState({ repayment: { ...repayment, date } })
                    }
                    dateFormat="dd MMM yyyy"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                    className="sanwo-input"
                    disabled={savingRepay}
                  />
                </div>
                <div className="sanwo-field">
                  <label className="sanwo-label">Note</label>
                  <input
                    className="sanwo-input"
                    placeholder="e.g. Bank transfer"
                    value={repayment.note}
                    disabled={savingRepay}
                    onChange={(e) =>
                      this.setState({
                        repayment: { ...repayment, note: e.target.value },
                      })
                    }
                  />
                </div>
                {repayError && <div className="sanwo-error">{repayError}</div>}
                <div style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
                    disabled={savingRepay}
                    onClick={() => this.setState({ showRepayment: false })}
                  >
                    Back
                  </button>
                  <PendingButton
                    type="submit"
                    className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                    pending={savingRepay}
                    idleLabel="Save payment"
                    pendingLabel="Saving payment…"
                  />
                </div>
              </form>
            </div>
          </div>
        )}

        {showSettle && (
          <div
            className="sanwo-modal-backdrop"
            onClick={() => !marking && this.setState({ showSettle: false })}
          >
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <h3 style={{ marginTop: 0 }}>Mark as settled?</h3>
              <p style={{ color: "var(--text-secondary)" }}>
                This sets the remaining balance to settled. You can reopen later if needed.
              </p>
              {actionError && <div className="sanwo-error">{actionError}</div>}
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
                  disabled={marking}
                  onClick={() => this.setState({ showSettle: false })}
                >
                  Cancel
                </button>
                <PendingButton
                  className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                  pending={marking}
                  idleLabel="Mark settled"
                  pendingLabel="Marking settled…"
                  onClick={this.settle}
                />
              </div>
            </div>
          </div>
        )}

        {showDelete && (
          <div
            className="sanwo-modal-backdrop"
            onClick={() => !deleting && this.setState({ showDelete: false })}
          >
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <h3 style={{ marginTop: 0 }}>Delete this record?</h3>
              <p style={{ color: "var(--text-secondary)" }}>This cannot be undone.</p>
              {actionError && <div className="sanwo-error">{actionError}</div>}
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <PendingButton
                  className="sanwo-btn sanwo-btn--danger sanwo-btn--block"
                  pending={deleting}
                  idleLabel="Delete"
                  pendingLabel="Deleting…"
                  onClick={this.confirmDelete}
                />
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                  disabled={deleting}
                  onClick={() => this.setState({ showDelete: false })}
                >
                  Keep
                </button>
              </div>
            </div>
          </div>
        )}

        {showReminder && (
          <div
            className="sanwo-modal-backdrop"
            onClick={() => this.setState({ showReminder: false })}
          >
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="sanwo-icon-btn sanwo-modal__close"
                onClick={() => this.setState({ showReminder: false })}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <h3 style={{ marginTop: 0 }}>Reminder preview</h3>
              <div
                style={{
                  background: "var(--bg-page)",
                  padding: "1rem",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "0.9rem",
                  maxHeight: "50vh",
                  overflow: "auto",
                }}
                dangerouslySetInnerHTML={
                  typeof reminderHtml === "string" && reminderHtml.includes("<")
                    ? { __html: reminderHtml }
                    : undefined
                }
              >
                {typeof reminderHtml === "string" && !reminderHtml.includes("<")
                  ? reminderHtml
                  : null}
              </div>
            </div>
          </div>
        )}
      </AppShell>
    );
  }
}

export default DebtDetailPage;
