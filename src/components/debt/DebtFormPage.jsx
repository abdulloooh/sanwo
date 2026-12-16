import React, { Component } from "react";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { ArrowLeft } from "lucide-react";
import Joi from "joi-browser";
import AppShell from "../layout/AppShell";
import { getDebt, saveDebt, updateDebt } from "../../services/debtService";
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
    loading: false,
    saving: false,
    isEdit: false,
  };

  schema = {
    _id: Joi.string().alphanum().optional(),
    name: Joi.string().min(1).max(128).required().label("Name"),
    description: Joi.string().min(3).max(1024).allow("").label("Description"),
    amount: Joi.number().integer().min(1).required().label("Amount"),
    dateIncurred: Joi.date().required().label("Date incurred"),
    dateDue: Joi.date().required().label("Date due"),
    status: Joi.string().valid("cr", "dr").required(),
    partyEmail: Joi.string().email().allow("").optional().label("Party email"),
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
    const data = { ...this.state.data };
    data[input.name] = input.value;
    this.setState({ data });
  };

  handleSubmit = async (e) => {
    e.preventDefault();
    const errors = this.validate();
    this.setState({ errors: errors || {} });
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
      description: data.description,
      amount: Number(data.amount),
      dateIncurred: data.dateIncurred,
      dateDue: data.dateDue,
      status: data.status,
      partyEmail: data.partyEmail || undefined,
    };

    this.setState({ saving: true });
    try {
      if (isEdit) await trackPromise(updateDebt(payload));
      else await trackPromise(saveDebt(payload));
      toast.success(isEdit ? "Record updated" : "Record added");
      this.props.history.push("/records");
    } catch (ex) {
      this.setState({ saving: false });
      toast.error((ex.response && ex.response.data) || "Save failed");
    }
  };

  render() {
    const { data, errors, isEdit, loading, saving } = this.state;

    return (
      <AppShell>
        <div className="sanwo-page debt-form-page">
          <button
            type="button"
            className="sanwo-btn sanwo-btn--ghost"
            style={{ marginBottom: "0.75rem", paddingLeft: 0 }}
            onClick={() => this.props.history.goBack()}
          >
            <ArrowLeft size={16} /> Back
          </button>

          <div className="sanwo-eyebrow">{isEdit ? "Update" : "New"}</div>
          <h1 className="sanwo-page-title">
            {isEdit ? "Edit record" : "Add record"}
            <span className="dot">.</span>
          </h1>
          <p className="sanwo-page-sub">Amounts are in Nigerian Naira (₦).</p>

          {loading ? (
            <p>Loading…</p>
          ) : (
            <form onSubmit={this.handleSubmit}>
              <div className="direction-toggle">
                <button
                  type="button"
                  className={data.status === "cr" ? "active" : ""}
                  onClick={() => this.setState({ data: { ...data, status: "cr" } })}
                >
                  Owed to me
                </button>
                <button
                  type="button"
                  className={data.status === "dr" ? "active" : ""}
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
                />
                {errors.amount && <div className="sanwo-error">{errors.amount}</div>}
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Description</label>
                <textarea
                  className="sanwo-textarea"
                  name="description"
                  rows={3}
                  value={data.description}
                  onChange={this.handleChange}
                  placeholder="What was it for?"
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
                    this.setState({ data: { ...data, dateIncurred: date } })
                  }
                  dateFormat="dd MMM yyyy"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  className="sanwo-input"
                />
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Date due</label>
                <DatePicker
                  selected={data.dateDue}
                  onChange={(date) => this.setState({ data: { ...data, dateDue: date } })}
                  dateFormat="dd MMM yyyy"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  className="sanwo-input"
                />
                {errors.dateDue && <div className="sanwo-error">{errors.dateDue}</div>}
              </div>

              <div className="sanwo-field">
                <label className="sanwo-label">Party email (for reminders)</label>
                <input
                  className="sanwo-input"
                  name="partyEmail"
                  type="email"
                  value={data.partyEmail}
                  onChange={this.handleChange}
                  placeholder="optional@email.com"
                />
                {errors.partyEmail && (
                  <div className="sanwo-error">{errors.partyEmail}</div>
                )}
              </div>

              <button
                type="submit"
                className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                disabled={saving}
              >
                {saving ? "Saving…" : isEdit ? "Save changes" : "Add record"}
              </button>
            </form>
          )}
        </div>
      </AppShell>
    );
  }
}

export default DebtFormPage;
