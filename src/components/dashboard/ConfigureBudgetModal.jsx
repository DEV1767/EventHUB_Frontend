import React, { useState, useEffect } from 'react';
import {
  X,
  IndianRupee,
  SlidersHorizontal,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  PieChart,
  TrendingUp,
  Save,
  Layers,
  Calendar
} from 'lucide-react';
import { updateEventApi } from '../../api/events';

const DEFAULT_CATEGORIES = [
  { name: 'Food', allocated: 40000, spent: 0 },
  { name: 'Printing', allocated: 20000, spent: 0 },
  { name: 'Decoration', allocated: 25000, spent: 0 },
  { name: 'Logistics', allocated: 10000, spent: 0 },
  { name: 'Equipment', allocated: 15000, spent: 0 },
  { name: 'Prizes', allocated: 10000, spent: 0 },
];

export default function ConfigureBudgetModal({
  isOpen,
  onClose,
  events = [],
  selectedEventId = '',
  onSelectEventId = null,
  event = null,
  currentAllocations = null,
  totalFestBudget = 0,
  onSaveBudget = () => {},
}) {
  const resolveInitialEventId = () =>
    selectedEventId || event?._id || event?.id || events[0]?._id || events[0]?.id || '';

  const [activeEventId, setActiveEventId] = useState(resolveInitialEventId);

  const activeEvent =
    events.find((ev) => (ev._id || ev.id) === activeEventId) ||
    event ||
    (events.length > 0 ? events[0] : null);

  const buildMergedCategories = (budgetObj) => {
    const rawCats =
      Array.isArray(budgetObj?.categories) && budgetObj.categories.length > 0
        ? budgetObj.categories
        : currentAllocations && currentAllocations.length > 0
          ? currentAllocations
          : [];

    const byName = new Map();
    rawCats.forEach((c) => {
      if (c?.name) {
        byName.set(c.name, {
          name: c.name,
          allocated: Number(c.allocatedAmount ?? c.allocated ?? 0),
          spent: Number(c.spentAmount ?? c.spent ?? 0),
        });
      }
    });

    const merged = DEFAULT_CATEGORIES.map((def) => {
      const existing = byName.get(def.name);
      if (existing) {
        byName.delete(def.name);
        return existing;
      }
      return {
        name: def.name,
        allocated: 0,
        spent: 0,
      };
    });

    // Preserve any non-default categories that already exist on the event
    byName.forEach((extra) => merged.push(extra));
    return merged;
  };

  const [totalCap, setTotalCap] = useState(() => {
    return Number(activeEvent?.budget?.totalAllocated ?? totalFestBudget ?? 0);
  });

  const [categories, setCategories] = useState(() => buildMergedCategories(activeEvent?.budget));

  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setFeedbackMsg(null);
    const nextId =
      selectedEventId || event?._id || event?.id || events[0]?._id || events[0]?.id || '';
    if (nextId && nextId !== activeEventId) {
      setActiveEventId(nextId);
    }
  }, [isOpen, selectedEventId, event, events]);

  useEffect(() => {
    if (!isOpen || !activeEvent) return;
    const budgetObj = activeEvent.budget || {};
    setTotalCap(Number(budgetObj.totalAllocated ?? totalFestBudget ?? 0));
    setCategories(buildMergedCategories(budgetObj));
  }, [isOpen, activeEventId, activeEvent]);

  if (!isOpen) return null;

  const handleCategoryChange = (index, value) => {
    const num = Math.max(0, Number(value) || 0);
    setCategories((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], allocated: num };
      return copy;
    });
  };

  const totalAllocatedSum = categories.reduce((sum, c) => sum + (c.allocated || 0), 0);
  const totalSpentSum = categories.reduce((sum, c) => sum + (c.spent || 0), 0);
  const isOverAllocated = totalAllocatedSum > totalCap;

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedbackMsg(null);

    if (totalCap <= 0) {
      setFeedbackMsg({ type: 'error', message: 'Total fest budget cap must be greater than ₹0.' });
      return;
    }

    setIsSaving(true);

    try {
      const targetId = activeEvent?._id || activeEvent?.id || activeEventId;
      if (!targetId) {
        setIsSaving(false);
        setFeedbackMsg({ type: 'error', message: 'No target event selected. Please publish or select an event first.' });
        return;
      }

      const budgetPayload = {
        budgetDirty: true,
        budget: {
          totalAllocated: Number(totalCap) || 0,
          totalSpent: Number(totalSpentSum) || 0,
          categories: categories.map((c) => ({
            name: c.name,
            allocatedAmount: Math.max(0, Number(c.allocated) || 0),
            spentAmount: Math.max(0, Number(c.spent) || 0),
          })),
        },
      };

      const res = await updateEventApi(targetId, budgetPayload);
      const savedEvent = res?.data || res;
      const savedBudget = savedEvent?.budget || budgetPayload.budget;

      setIsSaving(false);

      if (onSaveBudget) {
        try {
          onSaveBudget(targetId, {
            totalAllocated: Number(savedBudget.totalAllocated ?? totalCap) || 0,
            totalSpent: Number(savedBudget.totalSpent ?? totalSpentSum) || 0,
            categories: (savedBudget.categories || budgetPayload.budget.categories).map((c) => {
              const alloc = Number(c.allocatedAmount ?? c.allocated ?? 0);
              const spent = Number(c.spentAmount ?? c.spent ?? 0);
              return {
                name: c.name,
                allocatedAmount: alloc,
                spentAmount: spent,
                allocated: alloc,
                spent,
                utilization: alloc > 0 ? Math.round((spent / alloc) * 100) : 0,
              };
            }),
          });
        } catch (cbErr) {
          console.warn('onSaveBudget callback error:', cbErr.message);
        }
      }

      onClose();
    } catch (saveErr) {
      setIsSaving(false);
      setFeedbackMsg({ type: 'error', message: saveErr.message || 'Failed to update budget allocations. Please try again.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Event Budget & Category Limits
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="p-5 sm:p-6 overflow-y-auto space-y-5 no-scrollbar">
          {/* Target Event Selection */}
          {events && events.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 text-xs text-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#FF6B00] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Select Target Event
                </span>
                <span className="text-[10px] font-mono text-orange-700 font-semibold uppercase">
                  {activeEvent?.category || 'Campus Event'}
                </span>
              </div>
              <select
                value={activeEventId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setActiveEventId(newId);
                  if (onSelectEventId) onSelectEventId(newId);
                }}
                className="w-full text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#FF6B00] shadow-2xs cursor-pointer"
              >
                {events.map((ev) => (
                  <option key={ev._id || ev.id} value={ev._id || ev.id}>
                    {ev.title} ({ev.department || 'Campus Wide'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Budget Limit Alerts Banner */}
          <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 text-xs text-slate-700 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[#FF6B00]">
              <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
              <span>Budget Limit Alerts</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              When claims reach <strong>≥90%</strong> of a category cap, a warning banner is displayed. At <strong>100%</strong>, new claims for that category are locked until caps are adjusted.
            </p>
          </div>

          {feedbackMsg && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                feedbackMsg.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{feedbackMsg.message}</span>
            </div>
          )}

          {/* Total Fest Budget Cap Input */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="block text-xs font-semibold text-slate-800">
              Total Fest Budget Cap (₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
              <input
                type="number"
                min="1000"
                step="500"
                value={totalCap}
                onChange={(e) => setTotalCap(Math.max(0, Number(e.target.value) || 0))}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-extrabold text-slate-900 focus:outline-none focus:border-[#FF6B00] bg-white shadow-2xs"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Category Allocations: ₹{totalAllocatedSum.toLocaleString()}</span>
              <span className={isOverAllocated ? 'text-red-600 font-bold' : 'text-emerald-700 font-semibold'}>
                {isOverAllocated
                  ? `Over-allocated by ₹${(totalAllocatedSum - totalCap).toLocaleString()} ⚠`
                  : `Buffer: ₹${(totalCap - totalAllocatedSum).toLocaleString()} available`}
              </span>
            </div>
          </div>

          {/* Categorical Budget Allocations Inputs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                Category Spending Limits
              </h4>
              <span className="text-xs text-slate-500">
                Category caps
              </span>
            </div>

            <div className="space-y-2.5">
              {categories.map((cat, idx) => {
                const util = cat.allocated > 0 ? Math.round((cat.spent / cat.allocated) * 100) : 0;
                const isNearCap = util >= 90;

                return (
                  <div
                    key={cat.name}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isNearCap
                        ? 'bg-amber-50/50 border-amber-300'
                        : 'bg-white border-slate-200 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <div>
                        <span className="text-xs font-bold text-slate-900">{cat.name}</span>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Spent: ₹{cat.spent.toLocaleString()} ({util}% burn)
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 w-36 sm:w-44">
                        <span className="text-xs text-slate-400 font-bold">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="500"
                          value={cat.allocated}
                          onChange={(e) => handleCategoryChange(idx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold font-mono text-slate-900 focus:outline-none focus:border-[#FF6B00] bg-white text-right shadow-2xs"
                        />
                      </div>
                    </div>

                    {/* Utilization Bar */}
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden mt-2">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isNearCap
                            ? 'bg-gradient-to-r from-amber-500 to-[#FF6B00]'
                            : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        }`}
                        style={{ width: `${Math.min(100, util)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] text-white shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving Budget...' : 'Save Budget Allocations'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
