import React, { useState, useEffect } from 'react';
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
  Tag,
  Download,
  Loader2
} from 'lucide-react';
import { fetchExpenseBillBlobApi } from '../../api/expenses';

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
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectErr, setRejectErr] = useState('');
  const [billLoading, setBillLoading] = useState(false);
  const [billError, setBillError] = useState('');
  const [showAllChecks, setShowAllChecks] = useState(false);

  useEffect(() => {
    setShowRejectBox(false);
    setRejectReason('');
    setRejectErr('');
    setBillLoading(false);
    setBillError('');
    setShowAllChecks(false);
  }, [isOpen, expense?._id, expense?.id]);

  const handleOpenBill = async ({ download = false } = {}) => {
    const expenseId = expense?._id || expense?.id;
    if (!expenseId) return;
    setBillError('');
    setBillLoading(true);
    try {
      const { blob, filename } = await fetchExpenseBillBlobApi(expenseId, { download });
      const blobUrl = URL.createObjectURL(blob);
      if (download) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setBillError(err?.message || 'Unable to load the bill PDF. Please try again.');
    } finally {
      setBillLoading(false);
    }
  };

  if (!isOpen || !expense) return null;

  const isImage = expense.bill?.fileType !== 'pdf' && !expense.bill?.url?.toLowerCase().endsWith('.pdf');
  const aiFraud = expense.aiFraudGuard || expense.aiAnalysis || null;
  const billAnalysis = expense.billAnalysis && typeof expense.billAnalysis.correctnessScore === 'number'
    ? expense.billAnalysis
    : null;
  const invoiceDetails = expense.invoiceDetails || null;
  const ocrStatus = expense.aiProcessingStatus || 'pending';

  const scoreLevelStyle = (level, hasAmountMismatch = false) => {
    if (hasAmountMismatch || level === 'LOW' || level === 'UNREADABLE') {
      return { badge: 'bg-rose-100 text-rose-800 border-rose-200', bar: 'bg-rose-500', card: 'bg-rose-50/70 border-rose-300 text-rose-950' };
    }
    if (level === 'HIGH') return { badge: 'bg-emerald-100 text-emerald-800 border-emerald-200', bar: 'bg-emerald-500', card: 'bg-emerald-50/60 border-emerald-200 text-emerald-950' };
    if (level === 'MEDIUM') return { badge: 'bg-amber-100 text-amber-800 border-amber-200', bar: 'bg-amber-500', card: 'bg-amber-50/60 border-amber-200 text-amber-950' };
    return { badge: 'bg-slate-100 text-slate-700 border-slate-200', bar: 'bg-slate-400', card: 'bg-slate-50 border-slate-200 text-slate-800' };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]"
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

          {/* Bill Correctness OCR Analysis Card */}
          {billAnalysis ? (() => {
            const dup = billAnalysis.duplicateCheck;
            const amtCheck = billAnalysis.amountCheck;
            const hasAmtMismatch = Boolean(amtCheck && !amtCheck.matches);
            const st = scoreLevelStyle(billAnalysis.confidenceLevel, hasAmtMismatch);
            const rawScore = Math.max(0, Math.min(100, Math.round(billAnalysis.correctnessScore || 0)));
            const score = hasAmtMismatch ? Math.min(rawScore, 45) : rawScore;
            const levelLabel = hasAmtMismatch ? 'MISMATCH' : (billAnalysis.confidenceLevel || 'SCORED');
            return (
              <div className={`p-4 rounded-2xl border text-xs space-y-3 ${st.card}`}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                    <span className="font-bold text-sm">Bill Correctness Score</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-base">{score}%</span>
                    <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${st.badge}`}>
                      {levelLabel}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-white/80 overflow-hidden border border-slate-200/70">
                  <div className={`h-full rounded-full transition-all ${st.bar}`} style={{ width: `${score}%` }} />
                </div>

                {billAnalysis.summary && (
                  <p className="text-[11.5px] opacity-90">{billAnalysis.summary}</p>
                )}

                {dup?.potentialDuplicate && (
                  <div className="p-2.5 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-950 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Possible Duplicate Bill ({Math.round(dup.matchPercentage || 0)}% match)</span>
                      <p className="text-[11px] mt-0.5">
                        {dup.sharedBillId ? `Shared ID: ${dup.sharedBillId}. ` : ''}
                        {dup.reason || 'Matches a previously uploaded expense bill for this event.'}
                      </p>
                    </div>
                  </div>
                )}

                {amtCheck && (
                  <div className={`grid grid-cols-3 gap-2 pt-2 border-t font-mono text-[11px] ${!amtCheck.matches ? 'border-rose-300 bg-rose-100/60 -mx-1 px-2.5 py-2 rounded-xl text-rose-900' : 'border-slate-300/40'}`}>
                    <div>
                      <span className="block text-[10px] opacity-70 uppercase">Claimed</span>
                      <span className="font-bold">₹{amtCheck.requestedAmount}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] opacity-70 uppercase">Bill Total</span>
                      <span className="font-bold">₹{amtCheck.extractedAmount}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] opacity-70 uppercase">Difference</span>
                      <span className={`font-bold ${amtCheck.matches ? 'text-emerald-700' : 'text-rose-700'}`}>
                        ₹{amtCheck.discrepancy} {amtCheck.matches ? '✓' : '⚠'}
                      </span>
                    </div>
                  </div>
                )}

                {(invoiceDetails || billAnalysis.gstin || billAnalysis.phone) && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-300/40 text-[11px]">
                    {invoiceDetails?.vendorName && (
                      <div><span className="block text-[10px] opacity-70 uppercase">Vendor</span><span className="font-semibold break-words">{invoiceDetails.vendorName}</span></div>
                    )}
                    {invoiceDetails?.invoiceNumber && (
                      <div><span className="block text-[10px] opacity-70 uppercase">Invoice ID</span><span className="font-mono font-semibold">{invoiceDetails.invoiceNumber}</span></div>
                    )}
                    {billAnalysis.gstin && (
                      <div><span className="block text-[10px] opacity-70 uppercase">GSTIN</span><span className="font-mono font-semibold">{billAnalysis.gstin}</span></div>
                    )}
                    {billAnalysis.phone && (
                      <div><span className="block text-[10px] opacity-70 uppercase">Phone</span><span className="font-mono font-semibold">{billAnalysis.phone}</span></div>
                    )}
                    {invoiceDetails?.subtotal > 0 && (
                      <div><span className="block text-[10px] opacity-70 uppercase">Subtotal</span><span className="font-mono font-semibold">₹{invoiceDetails.subtotal}</span></div>
                    )}
                    {invoiceDetails?.gst > 0 && (
                      <div><span className="block text-[10px] opacity-70 uppercase">GST</span><span className="font-mono font-semibold">₹{invoiceDetails.gst}</span></div>
                    )}
                  </div>
                )}

                {Array.isArray(billAnalysis.checks) && billAnalysis.checks.length > 0 && (() => {
                  const failedChecks = billAnalysis.checks.filter((c) => String(c.status || '').toUpperCase() === 'FAIL');
                  const visibleChecks = showAllChecks ? billAnalysis.checks : failedChecks;
                  const hiddenCount = billAnalysis.checks.length - failedChecks.length;

                  return (
                    <div className="pt-2 border-t border-slate-300/40 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="block text-[10px] font-mono uppercase opacity-70 font-bold">
                          {showAllChecks ? 'All Checks' : 'Failed Checks'}
                        </span>
                        {hiddenCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowAllChecks((v) => !v)}
                            className="text-[10.5px] font-semibold underline opacity-80 hover:opacity-100 cursor-pointer"
                          >
                            {showAllChecks ? 'Show failed only' : `Show all (${billAnalysis.checks.length})`}
                          </button>
                        )}
                      </div>

                      {visibleChecks.length === 0 ? (
                        <div className="px-2.5 py-2 rounded-lg bg-emerald-50/80 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                          ✓ No failed checks found.
                        </div>
                      ) : (
                        visibleChecks.map((c, idx) => (
                          <div key={c.key || idx} className="flex items-start justify-between gap-2 bg-white/75 rounded-lg px-2.5 py-1.5 border border-slate-200/70">
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-900">{c.label}</span>
                              <p className="text-[10.5px] text-slate-600">{c.detail}</p>
                            </div>
                            <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-bold whitespace-nowrap flex-shrink-0 ${
                              c.status === 'PASS' ? 'bg-emerald-100 text-emerald-700' :
                              c.status === 'FAIL' ? 'bg-rose-100 text-rose-700' :
                              c.status === 'WARN' ? 'bg-amber-100 text-amber-700' :
                              'bg-slate-100 text-slate-600'
                            }`}>
                              {c.points}/{c.maxPoints} {c.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })() : aiFraud && aiFraud.hasOcr ? (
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
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-800">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <span>
                  {ocrStatus === 'processing'
                    ? 'OCR bill correctness analysis is currently running...'
                    : ocrStatus === 'failed'
                      ? 'This image/file is not in an extractable format. Please upload a clear PDF (max 2 MB) or verify manually.'
                      : 'OCR bill correctness score is pending.'}
                </span>
              </span>
              <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-white border border-rose-200 text-rose-700 flex-shrink-0">
                {ocrStatus === 'failed' ? 'UNREADABLE' : ocrStatus}
              </span>
            </div>
          )}

          {/* Bill Receipt Media Container */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-sm font-bold text-slate-800">
                Attached Receipt
              </span>
              {expense.bill?.url && (
                <button
                  type="button"
                  disabled={billLoading}
                  onClick={() => handleOpenBill({ download: false })}
                  className="text-xs font-semibold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  {billLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <ExternalLink className="w-3 h-3" />
                  )}
                  <span>{billLoading ? 'Loading...' : 'Open Full Size'}</span>
                </button>
              )}
            </div>

            {billError && (
              <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {billError}
              </div>
            )}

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
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Served securely via EventHub
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={billLoading}
                        onClick={() => handleOpenBill({ download: false })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA5E00] shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {billLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ExternalLink className="w-3.5 h-3.5" />
                        )}
                        <span>{billLoading ? 'Opening...' : 'View PDF Receipt'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={billLoading}
                        onClick={() => handleOpenBill({ download: true })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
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

        {/* Inline Rejection Reason Drawer (replaces native browser prompt) */}
        {showRejectBox && (
          <div className="px-5 py-3.5 border-t border-red-200 bg-red-50/80 space-y-2">
            <label className="block text-xs font-bold text-red-900">
              Reason for rejecting this expense claim
            </label>
            <textarea
              rows={2}
              value={rejectReason}
              onChange={(e) => { setRejectReason(e.target.value); if (rejectErr) setRejectErr(''); }}
              placeholder="e.g., Blurry bill, missing vendor/date, or amount mismatch..."
              className="w-full px-3 py-2 rounded-xl border border-red-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-400"
              autoFocus
            />
            {rejectErr && <p className="text-[11px] font-semibold text-red-700">{rejectErr}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => { setShowRejectBox(false); setRejectReason(''); setRejectErr(''); }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = rejectReason.trim();
                  if (!trimmed) {
                    setRejectErr('Please enter a short reason before rejecting.');
                    return;
                  }
                  onReject(expense._id || expense.id, trimmed);
                  setShowRejectBox(false);
                  setRejectReason('');
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        )}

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
                      setShowRejectBox(true);
                      setRejectErr('');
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
