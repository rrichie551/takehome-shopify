import type { MetaFunction } from "react-router";
import { NavLink, Outlet } from "react-router";

export const meta: MetaFunction = () => [{ title: "Costs - Takehome" }];

export default function CostsLayout() {
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Costs</h1>
          <p className="page-lede">Tell Takehome what you pay, once. Every number on the overview uses these.</p>
        </div>
      </div>
      <nav className="tabs" aria-label="Cost types">
        <NavLink to="/app/costs" end>Products</NavLink>
        <NavLink to="/app/costs/shipping">Shipping and fees</NavLink>
        <NavLink to="/app/costs/monthly">Monthly costs</NavLink>
      </nav>
      <Outlet />
    </main>
  );
}
