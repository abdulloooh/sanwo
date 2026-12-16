import React, { Component } from "react";
import { Link } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import { Plus, Search, Download, ArrowUpDown, X } from "lucide-react";
import queryString from "./queryString";
import AppShell from "../layout/AppShell";
import MissingDetailsBanners from "../common/MissingDetailsBanners";
import PendingButton from "../common/PendingButton";
import PageLoading from "../common/PageLoading";
import DebtCard from "./DebtCard";
import { getDebts } from "../../services/debtService";
import {
  isSettled,
  isOverdue,
  getRemaining,
  sortOverdueFirst,
  exportDebtsCsv,
  filterRealDebts,
} from "../../utils/debtHelpers";
import { sortAndOrder, sortByDate } from "../../utils/sorting";
import "../../styles/records.scss";

const TABS = [
  { id: "all", label: "All" },
  { id: "overdue", label: "Overdue" },
  { id: "cr", label: "Owed to me" },
  { id: "dr", label: "Owed by me" },
  { id: "settled", label: "Settled" },
];

class RecordsPage extends Component {
  state = {
    debts: [],
    loading: true,
    exporting: false,
    showExportConfirm: false,
    tab: "all",
    search: "",
    person: "",
    sortBy: "dateDue",
    orderBy: "asc",
  };

  openExportConfirm = () => {
    if (this.state.exporting || this.state.loading) return;
    this.setState({ showExportConfirm: true });
  };

  closeExportConfirm = () => {
    if (this.state.exporting) return;
    this.setState({ showExportConfirm: false });
  };

  exportCsv = () => {
    if (this.state.exporting) return;
    this.setState({ exporting: true });
    try {
      exportDebtsCsv(this.state.debts);
    } finally {
      setTimeout(
        () => this.setState({ exporting: false, showExportConfirm: false }),
        400
      );
    }
  };

  componentDidMount() {
    this.readQuery();
    this.load();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.location.search !== this.props.location.search) {
      this.readQuery();
    }
  }

  readQuery() {
    const q = queryString(this.props.location.search);
    this.setState({
      tab: q.tab || "all",
      search: q.q || "",
      person: q.person || "",
    });
  }

  async load() {
    try {
      const { data: debts } = await trackPromise(getDebts(true));
      this.setState({ debts: filterRealDebts(debts), loading: false });
    } catch (ex) {
      this.setState({ debts: [], loading: false });
      if (ex.response && [400, 401, 403].includes(ex.response.status)) {
        toast.error(ex.response.data || "Please log in again");
        setTimeout(() => {
          window.location = "/login";
        }, 300);
      }
    }
  }

  setTab = (tab) => {
    const params = new URLSearchParams(this.props.location.search);
    params.set("tab", tab);
    if (tab !== "all") params.delete("person");
    this.props.history.push(`/records?${params.toString()}`);
  };

  onSearch = (e) => {
    const search = e.target.value;
    this.setState({ search });
    const params = new URLSearchParams(this.props.location.search);
    if (search) params.set("q", search);
    else params.delete("q");
    this.props.history.replace(`/records?${params.toString()}`);
  };

  toggleOrder = () => {
    this.setState((prev) => ({
      orderBy: prev.orderBy === "asc" ? "desc" : "asc",
    }));
  };

  counts(debts) {
    const active = debts.filter((d) => !isSettled(d));
    return {
      all: debts.length,
      cr: active.filter((d) => d.status === "cr").length,
      dr: active.filter((d) => d.status === "dr").length,
      overdue: active.filter(isOverdue).length,
      settled: debts.filter(isSettled).length,
    };
  }

  filtered() {
    const { debts, tab, search, person, sortBy, orderBy } = this.state;
    let list = [...debts];

    if (person) {
      list = list.filter(
        (d) => String(d.name).toLowerCase() === String(person).toLowerCase()
      );
    }

    if (tab === "cr") list = list.filter((d) => d.status === "cr" && !isSettled(d));
    else if (tab === "dr") list = list.filter((d) => d.status === "dr" && !isSettled(d));
    else if (tab === "overdue") list = list.filter(isOverdue);
    else if (tab === "settled") list = list.filter(isSettled);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (d) =>
          String(d.name || "")
            .toLowerCase()
            .includes(q) ||
          String(d.description || "")
            .toLowerCase()
            .includes(q)
      );
    }

    if (sortBy === "dateDue") list = sortOverdueFirst(list, orderBy);
    else if (sortBy === "dateIncurred") list = sortByDate(list, sortBy, orderBy, "desc");
    else if (sortBy === "amount") {
      list = [...list].sort((a, b) => {
        const diff = getRemaining(a) - getRemaining(b);
        return orderBy === "desc" ? -diff : diff;
      });
    } else list = sortAndOrder(list, sortBy, orderBy, "desc");

    return list;
  }

  emptyCopy(tab) {
    const map = {
      all: {
        title: "No records yet",
        body: "Add your first debt to start tracking.",
      },
      cr: {
        title: "Nothing owed to you",
        body: "When someone owes you, it will show up here.",
      },
      dr: {
        title: "You don't owe anyone",
        body: "Records you owe will appear in this tab.",
      },
      overdue: {
        title: "No overdue records",
        body: "You're caught up — nice work.",
      },
      settled: {
        title: "No settled records",
        body: "Settled debts will live here for your history.",
      },
    };
    return map[tab] || map.all;
  }

  render() {
    const {
      loading,
      exporting,
      showExportConfirm,
      tab,
      search,
      person,
      sortBy,
      orderBy,
      debts,
    } = this.state;
    const counts = this.counts(debts);
    const list = this.filtered();
    const empty = this.emptyCopy(tab);

    return (
      <AppShell>
        <div className="sanwo-page">
          <MissingDetailsBanners />
          <div className="overview-hero">
            <div>
              <div className="sanwo-eyebrow">Every naira counted</div>
              <h1 className="sanwo-page-title">
                Your records
              </h1>
              <p className="sanwo-page-sub">
                Every loan, every repayment. All in one place.
              </p>
            </div>
            <Link to="/debts/new" className="sanwo-btn sanwo-btn--primary">
              <Plus size={18} /> Add record
            </Link>
          </div>

          {person && (
            <div
              style={{
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <span className="sanwo-badge sanwo-badge--settled">Person: {person}</span>
              <button
                type="button"
                className="sanwo-btn sanwo-btn--ghost"
                onClick={() => {
                  const params = new URLSearchParams(this.props.location.search);
                  params.delete("person");
                  this.props.history.push(`/records?${params.toString()}`);
                }}
              >
                Clear
              </button>
            </div>
          )}

          <div className="records-tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`records-tab ${tab === t.id ? "active" : ""}`}
                onClick={() => this.setTab(t.id)}
              >
                {t.label}
                <span className="count">{counts[t.id]}</span>
              </button>
            ))}
          </div>

          <div className="records-toolbar">
            <div className="records-search">
              <Search size={16} />
              <input
                className="sanwo-input"
                type="search"
                placeholder="Search by name or description..."
                value={search}
                onChange={this.onSearch}
                aria-label="Search records by name or description"
              />
            </div>
            <div className="records-meta">
              <span>
                {list.length} record{list.length === 1 ? "" : "s"}
              </span>
              <select
                className="sanwo-select"
                style={{ width: "auto" }}
                value={sortBy}
                onChange={(e) => this.setState({ sortBy: e.target.value })}
              >
                <option value="dateDue">Date due</option>
                <option value="dateIncurred">Date added</option>
                <option value="amount">Amount</option>
              </select>
              <button
                type="button"
                className="sanwo-btn sanwo-btn--secondary"
                onClick={this.toggleOrder}
                aria-label={
                  orderBy === "asc" ? "Sort ascending; click for descending" : "Sort descending; click for ascending"
                }
                title={orderBy === "asc" ? "Ascending" : "Descending"}
              >
                <ArrowUpDown size={16} />
                {orderBy === "asc" ? "Asc" : "Desc"}
              </button>
              <PendingButton
                className="sanwo-btn sanwo-btn--secondary"
                pending={exporting}
                disabled={loading}
                idleLabel={
                  <>
                    <Download size={16} /> Export
                  </>
                }
                pendingLabel="Exporting…"
                onClick={this.openExportConfirm}
              />
            </div>
          </div>

          {loading ? (
            <PageLoading label="Loading records…" />
          ) : list.length === 0 ? (
            <div className="sanwo-card sanwo-empty">
              <h3>{search ? "No matches" : empty.title}</h3>
              <p>
                {search
                  ? "Try a different name or description."
                  : empty.body}
              </p>
              {!search && tab === "all" && (
                <Link to="/debts/new" className="sanwo-btn sanwo-btn--primary">
                  <Plus size={16} /> Add record
                </Link>
              )}
            </div>
          ) : (
            <div className="records-list">
              {list.map((d) => (
                <DebtCard key={d._id} debt={d} />
              ))}
            </div>
          )}
        </div>

        {showExportConfirm && (
          <div className="sanwo-modal-backdrop" onClick={this.closeExportConfirm}>
            <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="sanwo-icon-btn sanwo-modal__close"
                onClick={this.closeExportConfirm}
                aria-label="Close"
                disabled={exporting}
              >
                <X size={18} />
              </button>
              <h3 style={{ marginTop: 0 }}>Export CSV</h3>
              <p style={{ color: "var(--text-secondary)", marginTop: 0 }}>
                Download all your records as a spreadsheet?
              </p>
              <PendingButton
                className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                pending={exporting}
                idleLabel={
                  <>
                    <Download size={16} /> Export
                  </>
                }
                pendingLabel="Exporting…"
                onClick={this.exportCsv}
              />
            </div>
          </div>
        )}
      </AppShell>
    );
  }
}

export default RecordsPage;
