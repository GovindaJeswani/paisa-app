"use client";

import { useState, useMemo, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X, ChevronLeft, ChevronRight, Download, Share2 } from "lucide-react";
import { db, getCategoryEmoji, getCategoryName, normalizeCategoryForChart, type Expense } from "@/lib/db";
import { cn, formatMoney, toDateStr } from "@/lib/utils";

interface WrappedProps {
  onClose: () => void;
  monthDate: Date;
}

export function PaisaWrapped({ onClose, monthDate }: WrappedProps) {
  const [card, setCard] = useState(0);

  const y = monthDate.getFullYear(), m = monthDate.getMonth();
  const ms = `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const me = `${y}-${String(m + 1).padStart(2, "0")}-31`;
  const monthName = monthDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const expenses = useLiveQuery(() => db.expenses.where("date").between(ms, me, true, true).toArray(), [ms]) ?? [];
  const expOnly = expenses.filter((e) => e.type === "expense");
  const totalSpent = expOnly.reduce((s, e) => s + e.amount, 0);
  const totalIncome = expenses.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const txnCount = expOnly.length;

  // Top merchant
  const topMerchant = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const e of expOnly) {
      const name = e.description || "Unknown";
      const ex = map.get(name) || { count: 0, total: 0 };
      ex.count++; ex.total += e.amount;
      map.set(name, ex);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count)[0];
  }, [expOnly]);

  // Top category
  const topCat = useMemo(() => {
    const map = new Map<string, { amount: number; emoji: string }>();
    for (const e of expOnly) {
      const name = normalizeCategoryForChart(e.category);
      const ex = map.get(name) || { amount: 0, emoji: getCategoryEmoji(e.category) };
      ex.amount += e.amount;
      map.set(name, ex);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].amount - a[1].amount)[0];
  }, [expOnly]);

  // Biggest splurge
  const biggestSplurge = useMemo(() =>
    [...expOnly].sort((a, b) => b.amount - a.amount)[0]
  , [expOnly]);

  // No-spend days
  const noSpendDays = useMemo(() => {
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const spendDays = new Set(expOnly.map((e) => e.date));
    let count = 0;
    const today = new Date();
    const maxDay = y === today.getFullYear() && m === today.getMonth() ? today.getDate() : daysInMonth;
    for (let d = 1; d <= maxDay; d++) {
      const ds = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      if (!spendDays.has(ds)) count++;
    }
    return count;
  }, [expOnly, y, m]);

  // Personality
  const personality = useMemo(() => {
    if (txnCount === 0) return { emoji: "🤷", name: "The Ghost", desc: "No expenses tracked. Living off the grid?" };
    const avgPerTxn = totalSpent / txnCount;
    if (noSpendDays >= 10) return { emoji: "🧘", name: "The Monk", desc: `${noSpendDays} no-spend days! True minimalist.` };
    if (avgPerTxn > 500) return { emoji: "👑", name: "The Spender", desc: "Big purchases, big energy." };
    if (txnCount > 60) return { emoji: "📱", name: "The Micro-Spender", desc: "Death by a thousand small purchases." };
    if (totalSpent < totalIncome * 0.5) return { emoji: "🏦", name: "The Saver", desc: "Spent less than half of income. Impressive." };
    return { emoji: "⚖️", name: "The Balanced One", desc: "Steady spending, nothing extreme." };
  }, [txnCount, totalSpent, totalIncome, noSpendDays]);

  const cards = [
    // Card 1: Overview
    () => (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <p className="text-sm text-white/50 uppercase tracking-wider font-bold">Paisa Wrapped</p>
        <h1 className="text-3xl font-extrabold text-white mt-2">{monthName}</h1>
        <p className="text-5xl font-extrabold text-white mt-6 tabular-nums">{formatMoney(totalSpent)}</p>
        <p className="text-sm text-white/60 mt-2">spent across {txnCount} transactions</p>
        {totalIncome > 0 && <p className="text-sm text-green mt-4">Earned: {formatMoney(totalIncome)}</p>}
      </div>
    ),
    // Card 2: Top merchant
    () => (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <p className="text-sm text-white/50 uppercase tracking-wider font-bold">Most visited</p>
        <p className="text-6xl mt-6">🏪</p>
        <h2 className="text-2xl font-extrabold text-white mt-4">{topMerchant?.[0] || "—"}</h2>
        <p className="text-lg text-white/70 mt-2">{topMerchant?.[1].count || 0} times · {formatMoney(topMerchant?.[1].total || 0)}</p>
      </div>
    ),
    // Card 3: Top category
    () => (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <p className="text-sm text-white/50 uppercase tracking-wider font-bold">Money went to</p>
        <p className="text-6xl mt-6">{topCat?.[1].emoji || "📦"}</p>
        <h2 className="text-2xl font-extrabold text-white mt-4">{topCat?.[0] || "—"}</h2>
        <p className="text-lg text-white/70 mt-2">{formatMoney(topCat?.[1].amount || 0)}</p>
        <p className="text-sm text-white/50 mt-1">{totalSpent > 0 ? Math.round(((topCat?.[1].amount || 0) / totalSpent) * 100) : 0}% of total spending</p>
      </div>
    ),
    // Card 4: Biggest splurge + no-spend days
    () => (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <p className="text-sm text-white/50 uppercase tracking-wider font-bold">Highlights</p>
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-4xl">💸</p>
            <p className="text-lg font-extrabold text-white mt-2">Biggest splurge</p>
            <p className="text-white/70">{biggestSplurge?.description || "—"}</p>
            <p className="text-xl font-extrabold text-white">{formatMoney(biggestSplurge?.amount || 0)}</p>
          </div>
          <div>
            <p className="text-4xl">✨</p>
            <p className="text-lg font-extrabold text-white mt-2">{noSpendDays} no-spend days</p>
            <p className="text-white/70">{noSpendDays > 5 ? "Impressive discipline!" : "Room to improve"}</p>
          </div>
        </div>
      </div>
    ),
    // Card 5: Personality
    () => (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <p className="text-sm text-white/50 uppercase tracking-wider font-bold">Your money personality</p>
        <p className="text-7xl mt-6">{personality.emoji}</p>
        <h2 className="text-3xl font-extrabold text-white mt-4">{personality.name}</h2>
        <p className="text-sm text-white/60 mt-2 max-w-[250px]">{personality.desc}</p>
        <p className="text-xs text-white/30 mt-8">Share your Paisa Wrapped! 📲</p>
      </div>
    ),
  ];

  const GRADIENTS = [
    "from-indigo-600 to-purple-700",
    "from-emerald-600 to-teal-700",
    "from-orange-500 to-red-600",
    "from-blue-600 to-cyan-700",
    "from-pink-600 to-purple-700",
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Card */}
      <div className={cn("h-full w-full bg-gradient-to-br flex flex-col", GRADIENTS[card % GRADIENTS.length])}>
        {/* Top bar */}
        <div className="flex items-center justify-between p-4 pt-[env(safe-area-inset-top,16px)]">
          <div className="flex gap-1">
            {cards.map((_, i) => (
              <div key={i} className={cn("h-1 rounded-full transition-all", i === card ? "w-6 bg-white" : "w-2 bg-white/30")} />
            ))}
          </div>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center rounded-full bg-white/10">
            <X size={16} className="text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1">{cards[card]()}</div>

        {/* Nav */}
        <div className="flex items-center justify-between p-6 pb-[env(safe-area-inset-bottom,24px)]">
          <button onClick={() => setCard(Math.max(0, card - 1))} disabled={card === 0}
            className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center disabled:opacity-20">
            <ChevronLeft size={20} className="text-white" />
          </button>
          <p className="text-xs text-white/40">{card + 1} / {cards.length}</p>
          {card < cards.length - 1 ? (
            <button onClick={() => setCard(card + 1)}
              className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center">
              <ChevronRight size={20} className="text-white" />
            </button>
          ) : (
            <button onClick={onClose} className="rounded-full bg-white/20 px-4 py-2 text-sm font-bold text-white">
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
