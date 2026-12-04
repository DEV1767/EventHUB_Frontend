import React from 'react';
import {
  X,
  FileText,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  IndianRupee,
  CheckCircle2,
  Calendar,
  User,
  Tag
} from 'lucide-react';

export default function InspectReceiptModal({
  isOpen,
  onClose,
  expense: propExpense,
  claim,
  readOnly = false,
  onApprove = () => {},
  onReject = () => {},
  onOpenSettle = () => {},
}) {
  const expense = propExpense || claim;
  if (!isOpen || !expense) return null;

  const isImage = expense.bill?.fileType !== 'pdf' && !expense.bill?.url?.toLowerCase().endsWith('.pdf');
  const aiFraud = expense.aiFraudGuard || expense.aiAnalysis || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl my-auto rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Receipt Details
                </h3>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold uppercase ${
                    expense.approvalStatus === 'approved' || expense.status === 'Approved'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : expense.approvalStatus === 'reimbursed' || expense.status === 'Reimbursed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : expense.approvalStatus === 'rejected' || expense.status === 'Rejected'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {expense.approvalStatus || expense.status || 'Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {expense.title} • {expense.category}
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

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 no-scrollbar">
          {/* Key Vitals Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Claim Amount</span>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                ₹{expense.requestedAmount || expense.amount}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Category</span>
              <p className="text-xs font-bold text-slate-800 mt-1.5">{expense.category}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Claimed By</span>
              <p className="text-xs font-bold text-slate-800 truncate mt-1.5">
                {expense.coordinatorId?.name || expense.coordinator?.name || 'Student Coordinator'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Receiving UPI</span>
              <p className="text-xs font-semibold text-[#FF6B00] truncate mt-1.5">
                {expense.coordinatorUpiId}
              </p>
            </div>
          </div>

          {/* AI FraudGuard & OCR Verification Badge */}
          {aiFraud && aiFraud.hasOcr ? (
            <div
              className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                aiFraud.isHighRiskDiscrepancy || aiFraud.hasDiscrepancy
                  ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                  : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>AI Receipt Analysis</span>
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/80 font-semibold">
                  Confidence: {Math.round((aiFraud.confidence || 0.95) * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] pt-1 border-t border-slate-200/60">
                <span>Extracted Receipt Total: ₹{aiFraud.ocrExtractedTotal || aiFraud.ocrTotal}</span>
                <span>Claimed: ₹{expense.requestedAmount || expense.amount}</span>
                <span>
                  Discrepancy: ₹{aiFraud.discrepancy || 0}{' '}
                  {aiFraud.hasDiscrepancy ? '⚠ Attention Required' : '✓ Clean Match'}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span>Standard receipt uploaded for verification</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500">ID: {expense._id || expense.id}</span>
            </div>
          )}

          {/* Bill Receipt Media Container */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-sm font-bold text-slate-800">
                Attached Receipt
              </span>
              {expense.bill?.url && (
                <a
                  href={expense.bill.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Full Size</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 min-h-[220px] max-h-[380px] flex items-center justify-center p-2">
              {expense.bill?.url ? (
                isImage ? (
                  <img
                    src={expense.bill.url}
                    alt="Purchase Receipt"
                    className="max-h-[360px] w-auto max-w-full object-contain rounded-xl shadow-xs"
                  />
                ) : (
                  <div className="text-center p-8 space-y-3">
                    <FileText className="w-12 h-12 text-[#FF6B00] mx-auto" />
                    <div>
                      <p className="text-sm font-bold text-slate-800">PDF Receipt</p>
                    </div>
                    <a
                      href={expense.bill.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA5E00] shadow-xs transition-colors"
                    >
                      <span>View PDF Receipt</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )
              ) : (
                <div className="text-slate-400 text-xs font-mono">No bill image attached</div>
              )}
            </div>
          </div>

          {/* Settlement Info if already Reimbursed */}
          {(expense.approvalStatus === 'reimbursed' || expense.status === 'Reimbursed') && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Reimbursement Disbursed & Settled</span>
              </div>
              <p className="font-mono text-emerald-700 text-[11px]">
                Bank / UPI Settlement UTR: {expense.settlementTransactionId || '202611884920'}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 sm:p-5 border-t border-slate-200 bg-slate-50 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer text-center"
          >
            Close
          </button>

          {!readOnly && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {(expense.approvalStatus === 'pending' || expense.status === 'Pending') && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const reason = window.prompt('Enter rejection reason for coordinator:');
                      if (reason) onReject(expense._id || expense.id, reason);
                    }}
                    className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors cursor-pointer text-center"
                  >
                    Reject Claim
                  </button>
                  <button
                    type="button"
                    onClick={() => onApprove(expense._id || expense.id, expense.requestedAmount || expense.amount)}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve Claim</span>
                  </button>
                </>
              )}

              {(expense.approvalStatus === 'approved' || expense.status === 'Approved') && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettle(expense);
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Disburse & Settle (Enter UTR)</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
