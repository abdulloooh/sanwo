import React, { Component } from "react";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { ArrowLeft, MessageSquare, X } from "lucide-react";
import Joi from "joi-browser";
import AppShell from "../layout/AppShell";
import PendingButton from "../common/PendingButton";
import PageLoading from "../common/PageLoading";
import {
  getDebt,
  saveDebt,
  updateDebt,
  previewReminderEmail,
} from "../../services/debtService";
import "../../styles/debt-detail.scss";

class DebtFormPage extends Component {
  state = {
    data: {
      name: "",
      description: "",
      amount: "",
      dateIncurred: new Date(),
      dateDue: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: "cr",
      partyEmail: "",
    },
    errors: {},
    formError: "",
    loading: false,
    saving: false,
    isEdit: false,
    reminding: false,
    showReminder: false,
    reminderSubject: "",
    reminderBody: "",
    previewError: "",
  };

  schema = {
    _id: Joi.string().alphanum().optional(),
    name: Joi.string().min(1).max(128).required().label("Name"),
    description: Joi.string().allow("").optional().label("Description"),
    amount: Joi.number().integer().min(1).required().label("Amount"),
    dateIncurred: Joi.date().required().label("Date incurred"),
    dateDue: Joi.date().required().label("Date due"),
    status: Joi.string().valid("cr", "dr").required(),
    partyEmail: Joi.string().email().allow("").optional().label("Their email"),
    repayments: Joi.any().optional(),
    paid: Joi.any().optional(),
    remaining: Joi.any().optional(),
    clearedAt: Joi.any().optional(),
    common: Joi.any().optional(),
    user: Joi.any().optional(),
    __v: Joi.any().optional(),
    dueAlertSent: Joi.any().optional(),
  };

  async componentDidMount() {
    const { id } = this.props.match.params;
    const isEdit = Boolean(id && id !== "new");
    this.setState({ isEdit, loading: isEdit });

    if (isEdit) {
      try {
        const { data } = await trackPromise(getDebt(id));
        this.setState({
          data: {
            ...data,
            amount: data.amount,
            dateIncurred: data.dateIncurred ? new Date(data.dateIncurred) : new Date(),
            dateDue: data.dateDue ? new Date(data.dateDue) : new Date(),
            partyEmail: data.partyEmail || "",
            description: data.description || "",
          },
          loading: false,
        });
      } catch (ex) {
        toast.error("Could not load record");
        this.props.history.replace("/records");
      }
    }

    const datePickers = document.getElementsByClassName("react-datepicker__input-container");
    for (let i = 0; i < datePickers.length; i++) {
      if (datePickers[i].childNodes[0]) {
        datePickers[i].childNodes[0].setAttribute("readonly", true);
      }
    }
  }

  validate = () => {
    const options = { abortEarly: false };
    const { error } = Joi.validate(this.state.data, this.schema, options);
    if (!error) return null;
    const errors = {};
    error.details.forEach((item) => {
      errors[item.path[0]] = item.message;
    });
    return errors;
  };

  handleChange = ({ currentTarget: input }) => {
    if (this.state.saving || this.state.reminding) return;
    const data = { ...this.state.data };
    data[input.name] = input.value;
    this.setState({ data, previewError: "" });
  };

  openReminder = async () => {
    if (this.state.reminding || this.state.saving) return;
    const { data } = this.state;
    const partyEmail = (data.partyEmail || "").trim();
    if (!partyEmail) return;

    this.setState({ reminding: true, previewError: "", formError: "" });
    try {
      const amount = Number(data.amount) || 0;
      const { data: preview } = await trackPromise(
        previewReminderEmail({
          name: data.name,
          description: (data.description || "").trim(),
          amount,
          remaining: amount,
          dateDue: data.dateDue,
          status: data.status,
          partyEmail,
        })
      );
      const subject =
        (preview && (preview.subject || preview.title)) || "Reminder preview";
      const body =
        (preview &&
          (preview.body || preview.html || preview.preview || preview.message || preview.text)) ||
        "";
      this.setState({
        reminding: false,
        showReminder: true,
        reminderSubject: subject,
        reminderBody: typeof body === "string" ? body : JSON.stringify(body),
      });
    } catch (ex) {
      this.setState({
        reminding: false,
        previewError: (ex.response && ex.response.data) || "Preview failed",
      });
    }
  };

  handleSubmit = async (e) => {
    e.preventDefault();
    if (this.state.saving || this.state.reminding) return;

    const errors = this.validate();
    this.setState({ errors: errors || {}, formError: "" });
    if (errors) return;

    const { data, isEdit } = this.state;
    if (new Date(data.dateDue) < new Date(data.dateIncurred)) {
      this.setState({
        errors: { dateDue: "Due date must be on or after date incurred" },
      });
      return;
    }

    const payload = {
      _id: data._id,
      name: data.name,
      description: (data.description || "").trim(),
      amount: Number(data.amount),
      dateIncurred: data.dateIncurred,
      dateDue: data.dateDue,
      status: data.status,
      partyEmail: data.partyEmail || undefined,
    };

    this.setState({ saving: true, formError: "" });
    try {
      if (isEdit) await trackPromise(updateDebt(payload));
      else await trackPromise(saveDebt(payload));
      toast.success(isEdit ? "Record updated" : "Record added");
      this.props.history.push("/records");
    } catch (ex) {
      this.setState({
        saving: false,
        formError: (ex.response && ex.response.data) || "Save failed",
      });
    }
  };

  render() {
    const {
      data,
      errors,
      formError,
      isEdit,
      loading,
      saving,
      reminding,
      showReminder,
      reminderSubject,
      reminderBody,
      previewError,
    } = this.state;
    const busy = saving || reminding;
    const hasPartyEmail = Boolean((data.partyEmail || "").trim());

    return (
      <AppShell>
        <div className="sanwo-page debt-form-page">
          <button
            type="button"
            className="sanwo-btn sanwo-btn--ghost"
            style={{ marginBottom: "0.75rem", paddingLeft: 0 }}
            onClick={() => this.props.history.goBack()}
            disabled={busy}
          >
            <ArrowLeft size={16} /> Back
          </button>

          <div className="sanwo-eyebrow">{isEdit ? "Update" : "New"}</div>
          <h1 className="sanwo-page-title">
            {isEdit ? "Edit record" : "Add record"}
          </h1>
          <p className="sanwo-page-sub">Amounts are in Nigerian Naira (₦).</p>

          {loading ? (
            <PageLoading label="Loading record…" />
          ) : (
            <form onSubmit={this.handleSubmit}>
              <div className="direction-toggle" role="group" aria-label="Debt direction">
                <button
                  type="button"
                  className={data.status === "cr" ? "active" : ""}
                  aria-pressed={data.status === "cr"}
                  disabled={busy}
                  onClick={() => this.setState({ data: { ...data, status: "cr" } })}
                >
                  Owed to me
                </button>
                <button
                  type="button"
                  className={data.status === "dr" ? "active" : ""}
                  aria-pressed={data.status === "dr"}
                  disabled={busy}
                  onClick={() => this.setState({ data: { ...data, status: "dr" } })}
                >
                  Owed by me
                </button>
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Name</label>
                <input
                  className="sanwo-input"
                  name="name"
                  value={data.name}
                  onChange={this.handleChange}
                  placeholder="Who is this with?"
                  disabled={busy}
                />
                {errors.name && <div className="sanwo-error">{errors.name}</div>}
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Amount (₦)</label>
                <input
                  className="sanwo-input"
                  name="amount"
                  type="number"
                  min="1"
                  value={data.amount}
                  onChange={this.handleChange}
                  placeholder="0"
                  disabled={busy}
                />
                {errors.amount && <div className="sanwo-error">{errors.amount}</div>}
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Description (optional)</label>
                <textarea
                  className="sanwo-textarea"
                  name="description"
                  rows={3}
                  value={data.description}
                  onChange={this.handleChange}
                  placeholder="What was it for? (optional)"
                  disabled={busy}
                />
                {errors.description && (
                  <div className="sanwo-error">{errors.description}</div>
                )}
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Date incurred</label>
                <DatePicker
                  selected={data.dateIncurred}
                  onChange={(date) =>
                    !busy && this.setState({ data: { ...data, dateIncurred: date } })
                  }
                  dateFormat="dd MMM yyyy"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  className="sanwo-input"
                  disabled={busy}
                />
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Date due</label>
                <DatePicker
                  selected={data.dateDue}
                  onChange={(date) =>
                    !busy && this.setState({ data: { ...data, dateDue: date } })
                  }
                  dateFormat="dd MMM yyyy"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  className="sanwo-input"
                  disabled={busy}
                />
                {errors.dateDue && <div className="sanwo-error">{errors.dateDue}</div>}
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Their email (optional)</label>
                <input
                  className="sanwo-input"
                  name="partyEmail"
                  type="email"
                  value={data.partyEmail}
                  onChange={this.handleChange}
                  placeholder="name@email.com"
                  disabled={busy}
                />
                <p className="sanwo-hint">
                  We&apos;ll email them one reminder on the due date. Leave blank to keep this
                  record private to you.
                </p>
                {hasPartyEmail && (
                  <PendingButton
                    type="button"
                    className="sanwo-btn sanwo-btn--secondary"
                    style={{ marginTop: "0.5rem" }}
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
                {errors.partyEmail && (
                  <div className="sanwo-error">{errors.partyEmail}</div>
                )}
                {previewError && <div className="sanwo-error">{previewError}</div>}
              </div>

              {formError && <div className="sanwo-error">{formError}</div>}
              <PendingButton
                type="submit"
                className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                pending={saving}
                disabled={busy && !saving}
                idleLabel={isEdit ? "Save changes" : "Add record"}
                pendingLabel={isEdit ? "Saving changes…" : "Adding record…"}
              />
            </form>
          )}
        </div>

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
              <p
                style={{
                  margin: "0 0 0.75rem",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {reminderSubject}
              </p>
              <div
                style={{
                  background: "var(--bg-page)",
                  padding: "1rem",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "0.9rem",
                  maxHeight: "50vh",
                  overflow: "auto",
                  whiteSpace: reminderBody.includes("<") ? "normal" : "pre-wrap",
                }}
                dangerouslySetInnerHTML={
                  reminderBody.includes("<") ? { __html: reminderBody } : undefined
                }
              >
                {!reminderBody.includes("<") ? reminderBody : null}
              </div>
            </div>
          </div>
        )}
      </AppShell>
    );
  }
}

export default DebtFormPage;
