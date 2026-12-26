"use client";

import { useMemo } from "react";
import { cn, formatMoney, toDateStr } from "@/lib/utils";
import type { Expense } from "@/lib/db";

interface HeatmapProps {
  expenses: Expense[];
  month: Date;
  dailyBudget?: number; // optional daily flex budget
}

function getHeatColor(amount: number, avg: number, budget: number): string {
  if (amount === 0) return "bg-green/20 text-green"; // No-spend day 🎉
  if (budget > 0) {
    if (amount <= budget * 0.5) return "bg-green/30 text-green";
    if (amount <= budget) return "bg-accent/20 text-accent";
    if (amount <= budget * 1.5) return "bg-orange/30 text-orange";
    return "bg-red/30 text-red";
  }
  // If no budget, use relative to average
  if (amount <= avg * 0.5) return "bg-green/30 text-green";
  if (amount <= avg) return "bg-accent/20 text-accent";
  if (amount <= avg * 1.5) return "bg-orange/30 text-orange";
  return "bg-red/30 text-red";
}

export function SpendingHeatmap({ expenses, month, dailyBudget = 0 }: HeatmapProps) {
  const y = month.getFullYear(), m = month.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;

  const { dayTotals, avg } = useMemo(() => {
    const totals = new Map<number, number>();
    let totalSpent = 0, daysWithSpend = 0;
    for (const e of expenses) {
      if (e.type !== "expense") continue;
      const day = parseInt(e.date.split("-")[2]);
      totals.set(day, (totals.get(day) || 0) + e.amount);
    }
    for (const [, v] of totals) { totalSpent += v; daysWithSpend++; }
    return { dayTotals: totals, avg: daysWithSpend > 0 ? totalSpent / daysWithSpend : 500 };
  }, [expenses]);

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === y && today.getMonth() === m;
  const todayDate = today.getDate();

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-text3 uppercase tracking-wider">Spending Heatmap</h3>
        <div className="flex items-center gap-2 text-[8px] text-text3">
          <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-sm bg-green/30" /> Low</span>
          <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-sm bg-accent/20" /> Normal</span>
          <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-sm bg-orange/30" /> High</span>
          <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-sm bg-red/30" /> Over</span>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {["M","T","W","T","F","S","S"].map((d, i) => (
          <div key={i} className="text-center text-[8px] font-bold text-text3">{d}</div>
        ))}
        {Array(offset).fill(null).map((_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const amount = dayTotals.get(day) || 0;
          const isFuture = isCurrentMonth && day > todayDate;
          const isToday = isCurrentMonth && day === todayDate;
          const color = isFuture ? "bg-surface2 text-text3" : getHeatColor(amount, avg, dailyBudget);

          return (
            <div key={day}
              className={cn("h-7 rounded-md flex items-center justify-center text-[9px] font-bold transition-all",
                color, isToday && "ring-1 ring-accent", isFuture && "opacity-30"
              )}
              title={amount > 0 ? `₹${amount}` : "No spend"}>
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}
