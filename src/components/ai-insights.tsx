"use client";

import { useMemo, useState } from "react";
import { X, Flame, Heart } from "lucide-react";
import { cn, formatMoney } from "@/lib/utils";
import { getCategoryName, getCategoryEmoji, normalizeCategoryForChart, type Expense } from "@/lib/db";

interface AIInsightsProps {
  expenses: Expense[];
  todayStr: string;
}

interface Insight {
  id: string;
  roast: string;
  coach: string;
  emoji: string;
  severity: "fun" | "warning" | "good";
}

export function AIInsights({ expenses, todayStr }: AIInsightsProps) {
  const [mode, setMode] = useState<"roast" | "coach">("roast");
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const insights = useMemo(() => {
    const results: Insight[] = [];
    if (expenses.length < 3) return results;

    const expOnly = expenses.filter((e) => e.type === "expense");
    const now = new Date();
    const hour = now.getHours();

    // 1. Late night food orders (after 10:30 PM)
    const lateNightFood = expOnly.filter((e) => {
      const h = parseInt(e.time?.split(":")[0] || "0");
      return h >= 22 && (getCategoryName(e.category).includes("Food") || getCategoryName(e.category).includes("Snack"));
    });
    if (lateNightFood.length >= 2) {
      const total = lateNightFood.reduce((s, e) => s + e.amount, 0);
      results.push({
        id: "late_night", emoji: "🌙",
        roast: `${lateNightFood.length} late-night food orders this month (₹${total}). Your Swiggy rider knows your address better than your friends.`,
        coach: `${lateNightFood.length} late-night food orders totaling ₹${total}. Try prepping snacks at home — could save ₹${Math.round(total * 0.6)}/month.`,
        severity: "fun",
      });
    }

    // 2. Category spike — any category > 2x daily average
    const catTotals = new Map<string, { amount: number; count: number; emoji: string }>();
    for (const e of expOnly) {
      const name = normalizeCategoryForChart(e.category);
      const ex = catTotals.get(name) || { amount: 0, count: 0, emoji: getCategoryEmoji(e.category) };
      ex.amount += e.amount; ex.count++;
      catTotals.set(name, ex);
    }
    const totalSpent = expOnly.reduce((s, e) => s + e.amount, 0);
    for (const [name, { amount, count, emoji }] of catTotals) {
      const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
      if (pct >= 40 && count >= 3) {
        results.push({
          id: `spike_${name}`, emoji,
          roast: `${pct}% of your money goes to ${name}. At this rate, ${name} should put you on their payroll.`,
          coach: `${name} is ${pct}% of your spending (₹${formatMoney(amount)}). Consider if there's room to optimize here.`,
          severity: "warning",
        });
        break; // Only one spike insight
      }
    }

    // 3. No-spend streak detection
    let noSpendDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getTime() - i * 86400000);
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (!expOnly.some((e) => e.date === ds)) noSpendDays++;
      else break;
    }
    if (noSpendDays >= 2) {
      results.push({
        id: "no_spend", emoji: "✨",
        roast: `${noSpendDays} days without spending! Who are you and what did you do with the real you?`,
        coach: `Amazing ${noSpendDays}-day no-spend streak! That's real discipline. Keep it going!`,
        severity: "good",
      });
    }

    // 4. Spending velocity — if today's spend is unusually high
    const todaySpent = expOnly.filter((e) => e.date === todayStr).reduce((s, e) => s + e.amount, 0);
    const uniqueDays = new Set(expOnly.map((e) => e.date)).size;
    const dailyAvg = uniqueDays > 0 ? totalSpent / uniqueDays : 0;
    if (todaySpent > dailyAvg * 2.5 && todaySpent > 500) {
      results.push({
        id: "today_high", emoji: "🔥",
        roast: `₹${formatMoney(todaySpent)} today?! That's ${Math.round(todaySpent / dailyAvg)}x your daily average. Your wallet is filing for divorce.`,
        coach: `Today's spend (₹${formatMoney(todaySpent)}) is ${Math.round(todaySpent / dailyAvg)}x your daily average of ₹${formatMoney(Math.round(dailyAvg))}. Consider if all purchases were necessary.`,
        severity: "warning",
      });
    }

    // 5. Weekend warrior
    const weekendSpend = expOnly.filter((e) => { const d = new Date(e.date + "T00:00:00").getDay(); return d === 0 || d === 6; }).reduce((s, e) => s + e.amount, 0);
    const weekendPct = totalSpent > 0 ? Math.round((weekendSpend / totalSpent) * 100) : 0;
    if (weekendPct >= 45 && weekendSpend > 1000) {
      results.push({
        id: "weekend", emoji: "🎉",
        roast: `${weekendPct}% of your money disappears on weekends. Your weekday self is funding your weekend self's lifestyle.`,
        coach: `Weekends account for ${weekendPct}% of spending. Try planning free weekend activities to bring this down.`,
        severity: "fun",
      });
    }

    return results;
  }, [expenses, todayStr]);

  const visible = insights.filter((i) => !dismissed.has(i.id)).slice(0, 1); // Show one at a time

  if (visible.length === 0) return null;

  const insight = visible[0];

  return (
    <div className={cn("mt-3 rounded-xl p-3 flex items-start gap-2.5 border",
      insight.severity === "good" ? "border-green/20 bg-green-bg" :
      insight.severity === "warning" ? "border-orange/20 bg-orange-bg" :
      "border-accent/20 bg-accent-bg"
    )}>
      <span className="text-lg mt-0.5">{insight.emoji}</span>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <button onClick={() => setMode(mode === "roast" ? "coach" : "roast")}
            className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold transition-all",
              mode === "roast" ? "bg-orange/20 text-orange" : "bg-green/20 text-green")}>
            {mode === "roast" ? <><Flame size={9} /> Roast</> : <><Heart size={9} /> Coach</>}
          </button>
        </div>
        <p className="text-[12px] text-text2 leading-relaxed">
          {mode === "roast" ? insight.roast : insight.coach}
        </p>
      </div>
      <button onClick={() => setDismissed((s) => new Set([...s, insight.id]))} className="text-text3 hover:text-text2 mt-1">
        <X size={14} />
      </button>
    </div>
  );
}
