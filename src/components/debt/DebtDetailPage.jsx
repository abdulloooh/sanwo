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
import Loader from "react-loader-spinner";
import AppShell from "../layout/AppShell";
import DescriptionCell from "../common/TruncatedText";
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
    marking: false,
    repayment: { amount: "", date: new Date(), note: "" },
    repayError: "",
    savingRepay: false,
  };

  async componentDidMount() {
    await this.load();
  }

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
    this.setState({ showDelete: false });
    try {
      await trackPromise(deleteDebt(this.state.debt._id));
      toast.success("Record deleted");
      this.props.history.replace("/records");
    } catch (ex) {
      toast.error((ex.response && ex.response.data) || "Delete failed");
    }
  };

  settle = async () => {
    this.setState({ marking: true, showSettle: false });
    try {
      const { data } = await trackPromise(clearDebt(this.state.debt._id));
      toast.success("Marked as settled");
      this.setState({ debt: data || { ...this.state.debt, clearedAt: new Date() }, marking: false });
      await this.load();
    } catch (ex) {
      this.setState({ marking: false });
      toast.error((ex.response && ex.response.data) || "Could not settle");
    }
  };

  reopen = async () => {
    this.setState({ marking: true });
    try {
      await trackPromise(reopenDebt(this.state.debt._id));
      toast.success("Reopened");
      this.setState({ marking: false });
      await this.load();
    } catch (ex) {
      this.setState({ marking: false });
      toast.error((ex.response && ex.response.data) || "Could not reopen");
    }
  };

  openReminder = async () => {
    const { debt } = this.state;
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
        showReminder: true,
        reminderHtml: (data && (data.html || data.preview || data.message)) || JSON.stringify(data),
      });
    } catch (ex) {
      toast.error((ex.response && ex.response.data) || "Preview failed");
    }
  };

  saveRepayment = async (e) => {
    e.preventDefault();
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
    if (!window.confirm("Delete this payment?")) return;
    try {
      const { data } = await trackPromise(
        deleteRepayment(this.state.debt._id, repaymentId)
      );
      toast.success("Payment removed");
      this.setState({ debt: data });
    } catch (ex) {
      toast.error((ex.response && ex.response.data) || "Could not delete payment");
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
    } = this.state;

    if (loading || !debt) {
      return (
        <AppShell>
          <div className="sanwo-page" style={{ textAlign: "center", paddingTop: "3rem" }}>
            <Loader type="TailSpin" color="var(--sanwo-green)" height={40} width={40} />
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

    return (
      <AppShell>
        <div className="sanwo-page debt-detail">
          <button
            type="button"
            className="sanwo-btn sanwo-btn--ghost"
            style={{ marginBottom: "0.75rem", paddingLeft: 0 }}
            onClick={() => this.props.history.push("/records")}
          >
            <ArrowLeft size={16} /> Back to records
          </button>

          <div className="debt-detail__header">
            <h1>{debt.name}</h1>
            <div className="sub">
              {directionShort(debt)}
              {debt.description ? ` · ${debt.description}` : ""}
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
                <div className="label">Email</div>
                <div className="value">{debt.partyEmail}</div>
              </div>
            )}
            {debt.description && (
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
                    onClick={() => this.removeRepayment(r._id)}
                  >
                    <Trash2 size={16} color="var(--danger)" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="debt-actions">
            {!settled && (
              <button
                type="button"
                className="sanwo-btn sanwo-btn--primary"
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
              <button
                type="button"
                className="sanwo-btn sanwo-btn--secondary"
                disabled={marking}
                onClick={() => this.setState({ showSettle: true })}
              >
                <Check size={16} /> Mark settled
              </button>
            ) : (
              <button
                type="button"
                className="sanwo-btn sanwo-btn--secondary span-2"
                disabled={marking}
                onClick={this.reopen}
              >
                <RotateCcw size={16} /> Reopen
              </button>
            )}
            {debt.partyEmail && !settled && (
              <button
                type="button"
                className="sanwo-btn sanwo-btn--secondary span-2"
                onClick={this.openReminder}
              >
                <MessageSquare size={16} /> Preview reminder
              </button>
            )}
          </div>

          <div className="debt-footer-actions">
            <Link to={`/debts/${debt._id}/edit`} className="sanwo-btn sanwo-btn--ghost">
              <Pencil size={16} /> Edit record
            </Link>
            <button
              type="button"
              className="sanwo-icon-btn"
              aria-label="Delete"
              onClick={() => this.setState({ showDelete: true })}
            >
              <Trash2 size={18} color="var(--danger)" />
            </button>
          </div>
        </div>

        {showRepayment && (
          <div
            className="sanwo-modal-backdrop"
            onClick={() => this.setState({ showRepayment: false })}
          >
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="sanwo-icon-btn sanwo-modal__close"
                onClick={() => this.setState({ showRepayment: false })}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>{debt.name}</h2>
              <p style={{ color: "var(--text-secondary)", marginTop: 0 }}>
                {directionShort(debt)}
                {debt.description ? ` · ${debt.description}` : ""}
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
                      this.setState({ repayment: { ...repayment, date } })
                    }
                    dateFormat="dd MMM yyyy"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                    className="sanwo-input"
                  />
                </div>
                <div className="sanwo-field">
                  <label className="sanwo-label">Note</label>
                  <input
                    className="sanwo-input"
                    placeholder="e.g. Bank transfer"
                    value={repayment.note}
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
                    onClick={() => this.setState({ showRepayment: false })}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                    disabled={savingRepay}
                  >
                    {savingRepay ? "Saving…" : "Save payment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showSettle && (
          <div className="sanwo-modal-backdrop" onClick={() => this.setState({ showSettle: false })}>
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <h3 style={{ marginTop: 0 }}>Mark as settled?</h3>
              <p style={{ color: "var(--text-secondary)" }}>
                This sets the remaining balance to settled. You can reopen later if needed.
              </p>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
                  onClick={() => this.setState({ showSettle: false })}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                  onClick={this.settle}
                >
                  Mark settled
                </button>
              </div>
            </div>
          </div>
        )}

        {showDelete && (
          <div className="sanwo-modal-backdrop" onClick={() => this.setState({ showDelete: false })}>
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <h3 style={{ marginTop: 0 }}>Delete this record?</h3>
              <p style={{ color: "var(--text-secondary)" }}>This cannot be undone.</p>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--danger sanwo-btn--block"
                  onClick={this.confirmDelete}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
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
