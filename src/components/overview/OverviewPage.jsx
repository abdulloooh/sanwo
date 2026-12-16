import React, { Component } from "react";
import { Link } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  Clock,
  ChevronRight,
} from "lucide-react";
import AppShell from "../layout/AppShell";
import MissingDetailsBanners from "../common/MissingDetailsBanners";
import PageLoading from "../common/PageLoading";
import { getDebts } from "../../services/debtService";
import { getIndividualSummary } from "../../services/individualService";
import { formatNGN } from "../../utils/currency";
import {
  getRemaining,
  isOverdue,
  isDueSoon,
  isSettled,
  getInitials,
  avatarColor,
  filterRealDebts,
  isRealPersonSummary,
} from "../../utils/debtHelpers";
import "../../styles/overview.scss";

class OverviewPage extends Component {
  state = { debts: [], people: [], loading: true };

  async componentDidMount() {
    await this.load();
  }

  load = async () => {
    try {
      const [{ data: debts }, { data: people }] = await Promise.all([
        trackPromise(getDebts(true)),
        trackPromise(getIndividualSummary()),
      ]);
      this.setState({
        debts: filterRealDebts(debts),
        people: (people || []).filter(isRealPersonSummary),
        loading: false,
      });
    } catch (ex) {
      this.setState({ debts: [], people: [], loading: false });
      if (ex.response && [400, 401, 403].includes(ex.response.status)) {
        localStorage.removeItem("tukrn");
        toast.error(ex.response.data || "Please log in again");
        setTimeout(() => {
          window.location = "/login";
        }, 300);
      }
    }
  };

  computeTotals() {
    const active = (this.state.debts || []).filter((d) => !isSettled(d));
    let owedToMe = 0;
    let owedByMe = 0;
    let countToMe = 0;
    let countByMe = 0;
    active.forEach((d) => {
      const rem = getRemaining(d);
      if (d.status === "cr") {
        owedToMe += rem;
        countToMe += 1;
      } else if (d.status === "dr") {
        owedByMe += rem;
        countByMe += 1;
      }
    });
    const overdue = active.filter(isOverdue);
    const dueSoon = active.filter((d) => isDueSoon(d));
    return {
      owedToMe,
      owedByMe,
      net: owedToMe - owedByMe,
      countToMe,
      countByMe,
      overdue,
      dueSoon,
      active,
    };
  }

  peopleList() {
    return this.state.people || [];
  }

  render() {
    const { loading } = this.state;
    const t = this.computeTotals();
    const totalBoth = t.owedToMe + t.owedByMe;
    const recvPct = totalBoth ? Math.round((t.owedToMe / totalBoth) * 100) : 50;
    const people = this.peopleList();

    return (
      <AppShell>
        <div className="sanwo-page">
          <MissingDetailsBanners />
          <div className="overview-hero">
            <div>
              <div className="sanwo-eyebrow">A clearer picture</div>
              <h1 className="sanwo-page-title">
                Your money, accounted for
              </h1>
              <p className="sanwo-page-sub">A little less chasing. A lot more peace of mind.</p>
            </div>
            <div className="overview-hero__actions">
              <Link to="/debts/new" className="sanwo-btn sanwo-btn--primary">
                <Plus size={18} /> Add record
              </Link>
            </div>
          </div>

          {loading ? (
            <PageLoading label="Loading overview…" />
          ) : (
            <>
              <div className="overview-section-label">
                <span>Your balance at a glance</span>
                <span>NGN ₦</span>
              </div>

              <div className="overview-balance-grid">
                <button
                  type="button"
                  className="sanwo-card overview-stat-card overview-stat-card--link"
                  onClick={() => this.props.history.push("/records?tab=cr")}
                >
                  <div
                    className="corner-icon"
                    style={{ background: "var(--sanwo-green-soft)", color: "var(--sanwo-green)" }}
                  >
                    <ArrowDownLeft size={14} />
                  </div>
                  <div className="amount">{formatNGN(t.owedToMe)}</div>
                  <div className="label">Money owed to you</div>
                  <div className="footer">
                    <ArrowDownLeft size={14} color="var(--sanwo-green)" />
                    {t.countToMe} active record{t.countToMe === 1 ? "" : "s"}
                  </div>
                </button>
                <button
                  type="button"
                  className="sanwo-card overview-stat-card overview-stat-card--link"
                  onClick={() => this.props.history.push("/records?tab=dr")}
                >
                  <div
                    className="corner-icon"
                    style={{ background: "var(--purple-soft)", color: "var(--purple)" }}
                  >
                    <ArrowUpRight size={14} />
                  </div>
                  <div className="amount">{formatNGN(t.owedByMe)}</div>
                  <div className="label">Money you owe</div>
                  <div className="footer">
                    <ArrowUpRight size={14} color="var(--purple)" />
                    {t.countByMe} active record{t.countByMe === 1 ? "" : "s"}
                  </div>
                </button>
                <div
                  className="sanwo-card overview-net-card"
                  style={{ gridColumn: "1 / -1" }}
                >
                  <div style={{ fontSize: "0.85rem", opacity: 0.9 }}>Net position</div>
                  <div className="amount">{formatNGN(t.net)}</div>
                  <div className="hint">Total lent minus total borrowed</div>
                  <div className="footer">
                    <span>
                      •{" "}
                      {t.net >= 0
                        ? "You're in a positive position"
                        : "You owe more than you're owed"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="overview-desktop-row">
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "0.75rem",
                    }}
                  >
                    <strong>On your radar</strong>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      Stay one step ahead
                    </span>
                  </div>
                  <div className="overview-radar">
                    <button
                      type="button"
                      className="overview-radar-card overdue"
                      onClick={() => this.props.history.push("/records?tab=overdue")}
                    >
                      <AlertCircle size={16} />
                      <strong>
                        {t.overdue.length} overdue
                      </strong>
                      <span>A friendly nudge could help</span>
                    </button>
                    <button
                      type="button"
                      className="overview-radar-card soon"
                      onClick={() => this.props.history.push("/records?tab=all")}
                    >
                      <Clock size={16} />
                      <strong>
                        {t.dueSoon.length} due soon
                      </strong>
                      <span>Coming up in the next 7 days</span>
                    </button>
                  </div>
                  {totalBoth > 0 && (
                    <>
                      <div className="overview-split-bar">
                        <div className="recv" style={{ width: `${recvPct}%` }} />
                        <div className="pay" style={{ width: `${100 - recvPct}%` }} />
                      </div>
                      <div className="overview-split-legend">
                        <span>
                          <i style={{ background: "var(--sanwo-green)" }} />
                          Receivables {recvPct}%
                        </span>
                        <span>
                          <i style={{ background: "var(--purple)" }} />
                          Payables {100 - recvPct}%
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "0.75rem",
                    }}
                  >
                    <strong>People</strong>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      Tap for their records
                    </span>
                  </div>
                  {people.length === 0 ? (
                    <div className="sanwo-card sanwo-empty">
                      <h3>No people yet</h3>
                      <p>Add a record to see balances by person.</p>
                      <Link to="/debts/new" className="sanwo-btn sanwo-btn--primary">
                        <Plus size={16} /> Add record
                      </Link>
                    </div>
                  ) : (
                    <div className="overview-people">
                      {people.map((p) => {
                        const balance = Number(p.balance) || 0;
                        return (
                          <Link
                            key={p.name}
                            to={`/records?person=${encodeURIComponent(p.name)}`}
                            className="sanwo-card overview-person"
                          >
                            <span
                              className="sanwo-avatar"
                              style={{ background: avatarColor(p.name) }}
                            >
                              {getInitials(p.name)}
                            </span>
                            <div className="meta">
                              <p className="name">{p.name}</p>
                              <p className="sub">
                                To you {formatNGN(p.tome || 0)} · By you {formatNGN(p.byme || 0)}
                              </p>
                            </div>
                            <div className={`bal ${balance >= 0 ? "pos" : "neg"}`}>
                              {formatNGN(balance)}
                              <ChevronRight
                                size={16}
                                style={{ verticalAlign: "middle", opacity: 0.5 }}
                              />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </AppShell>
    );
  }
}

export default OverviewPage;
