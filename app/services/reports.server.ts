import { addDays } from "../lib/dates";
import { lastMonths, monthlyPL, summarize, type MonthRow, type Summary } from "../lib/profit";
import type { AppContext } from "./context.server";
import { loadAdSpend, loadCosts, loadFacts, loadFixedCosts, settingsOf } from "./store.server";

export async function plRows(ctx: AppContext, months: number): Promise<MonthRow[]> {
  const list = lastMonths(ctx.today, months);
  const start = `${list[list.length - 1]}-01`;
  const [facts, costs, ads, fixed] = await Promise.all([
    loadFacts(ctx.shop, start, ctx.today),
    loadCosts(ctx.shop),
    loadAdSpend(ctx.shop, start, ctx.today),
    loadFixedCosts(ctx.shop),
  ]);
  return monthlyPL({ orders: facts, costs, settings: settingsOf(ctx.row), adSpend: ads, fixedCosts: fixed, months: list, today: ctx.today });
}

export async function last30(ctx: AppContext): Promise<Summary> {
  const range = { start: addDays(ctx.today, -29), end: ctx.today };
  const [facts, costs, ads, fixed] = await Promise.all([
    loadFacts(ctx.shop, range.start, range.end),
    loadCosts(ctx.shop),
    loadAdSpend(ctx.shop, range.start, range.end),
    loadFixedCosts(ctx.shop),
  ]);
  return summarize({ orders: facts, costs, settings: settingsOf(ctx.row), adSpend: ads, fixedCosts: fixed, range });
}
