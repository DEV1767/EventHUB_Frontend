import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  AlertCircle,
  IndianRupee,
  Tag,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { submitPurchaseRequestApi } from '../../api/expenses';

const EXPENSE_CATEGORIES = [
  'Food',
  'Refreshments',
  'Printing',
  'Decoration',
  'Marketing',
  'Logistics',
  'Equipment',
  'Hardware',
  'Transportation',
  'Prizes',
  'Miscellaneous',
  'Other',
];

export default function PurchaseRequestModal({
  isOpen,
  onClose,
  events = [],
  defaultEventId = null,
  onRequestSuccess = () => {},
}) {
  const availableEvents = Array.isArray(events) ? events : [];
  const [selectedEventId, setSelectedEventId] = useState(
    defaultEventId || (availableEvents[0] ? availableEvents[0]._id || availableEvents[0].id : '')
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Printing');
  const [otherDetails, setOtherDetails] = useState('');
  const [estimatedAmount, setEstimatedAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (defaultEventId) {
      setSelectedEventId(defaultEventId);
    } else if (availableEvents[0]) {
      setSelectedEventId(availableEvents[0]._id || availableEvents[0].id);
    }
  }, [defaultEventId, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedEventId) {
      setErrorMsg('Please select an event for this purchase request.');
      return;
    }
    if (!title.trim() || title.trim().length < 2) {
      setErrorMsg('Please enter what you plan to buy.');
      return;
    }
    const numAmount = Number(estimatedAmount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setErrorMsg('Please enter a valid positive estimated amount (₹).');
      return;
    }
    if (category === 'Other' && !otherDetails.trim()) {
      setErrorMsg('Please specify details for the "Other" category.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitPurchaseRequestApi(selectedEventId, {
        title: title.trim(),
        category,
        otherCategoryDetails: category === 'Other' ? otherDetails.trim() : '',
        estimatedAmount: numAmount,
        note: note.trim(),
      });
      const created = res?.data || res;
      if (!created || (!created._id && !created.id)) {
        throw new Error('Server did not return a valid purchase request record.');
      }
      setTitle('');
      setEstimatedAmount('');
      setNote('');
      setOtherDetails('');
      setIsSubmitting(false);
      onRequestSuccess(created);
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg(err?.message || 'Failed to submit purchase request.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Request Purchase Approval
              </h3>
              <p className="text-[11px] text-slate-500">
                Get organiser approval before buying &amp; uploading the bill
              </p>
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

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 no-scrollbar">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200 text-[11px] text-slate-700 leading-relaxed flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FF6B00] flex-shrink-0 mt-0.5" />
            <span>
              Once the organiser approves this request, the <strong>Upload Bill</strong> button will unlock automatically in your Expense Desk.
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Event</label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-[#FF6B00]"
            >
              {availableEvents.map((ev) => (
                <option key={ev._id || ev.id} value={ev._id || ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              What are you going to buy? <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 50 participation certificates & lanyard holders"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-[#FF6B00]" /> Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-[#FF6B00]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-[#FF6B00]" /> Estimated Amount (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={estimatedAmount}
                onChange={(e) => setEstimatedAmount(e.target.value)}
                placeholder="e.g., 850"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
          </div>

          {category === 'Other' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Specify Category Details</label>
              <input
                type="text"
                value={otherDetails}
                onChange={(e) => setOtherDetails(e.target.value)}
                placeholder="Describe this expense category"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-400" /> Short Reason / Note (Optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Needed for Day 1 registration desk before 9 AM"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00]"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] text-white shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Sending...' : 'Send Purchase Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
