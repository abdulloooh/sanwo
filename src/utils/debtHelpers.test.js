import {
  isAggregateDebt,
  filterRealDebts,
  isRealPersonSummary,
  getRemaining,
} from "./debtHelpers";

describe("filterRealDebts / aggregates from GET /debts", () => {
  const phantomTotals = [
    {
      _id: "debittotal",
      name: "Total",
      amount: 0,
      paid: 0,
      remaining: 0,
      common: "total",
      status: "dr",
    },
    {
      _id: "credittotal",
      name: "Total",
      amount: 0,
      paid: 0,
      remaining: 0,
      common: "total",
      status: "cr",
    },
  ];

  const real = {
    _id: "abc123",
    name: "Adaobi",
    amount: 1000,
    remaining: 1000,
    status: "cr",
    dateIncurred: "2026-01-01",
    dateDue: "2026-02-01",
  };

  it("treats API synthetic total rows as aggregates", () => {
    expect(isAggregateDebt(phantomTotals[0])).toBe(true);
    expect(isAggregateDebt(phantomTotals[1])).toBe(true);
    expect(isAggregateDebt(real)).toBe(false);
    expect(isAggregateDebt(null)).toBe(true);
  });

  it("returns empty list when API only returns phantom totals (post clear-all)", () => {
    expect(filterRealDebts(phantomTotals)).toEqual([]);
  });

  it("keeps real debts and drops aggregates", () => {
    expect(filterRealDebts([...phantomTotals, real])).toEqual([real]);
  });

  it("filters Total Balance summary row", () => {
    expect(isRealPersonSummary({ name: "Total Balance", balance: 0, common: "total" })).toBe(
      false
    );
    expect(isRealPersonSummary({ name: "Adaobi", tome: 100, byme: 0, balance: 100 })).toBe(
      true
    );
  });

  it("degrades remaining when paid/remaining absent", () => {
    expect(getRemaining({ amount: 500 })).toBe(500);
    expect(getRemaining({ amount: 500, remaining: 200 })).toBe(200);
  });
});
