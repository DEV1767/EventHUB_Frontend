import React, { useState } from 'react';
import {
  X,
  Wallet,
  Sparkles,
  Lock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  IndianRupee,
} from 'lucide-react';
import {
  createWalletRechargeOrderApi,
  verifyWalletRechargeApi,
  unlockEventTeamsWithWalletApi,
} from '../../api/wallet';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';

const PRESET_AMOUNTS = [250, 500, 1000, 2000];

export default function FacultyWalletModal({
  isOpen,
  onClose,
  walletData,
  onWalletUpdated,
  onNotify,
}) {
  const [rechargeAmount, setRechargeAmount] = useState(500);
  const [loadingRecharge, setLoadingRecharge] = useState(false);
  const [unlockingEventId, setUnlockingEventId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const balance = Number(walletData?.walletBalance || 0);
  const razorpayConfigured = Boolean(walletData?.razorpayConfigured);
  const lockedEvents = Array.isArray(walletData?.lockedEvents) ? walletData.lockedEvents : [];
  const transactions = Array.isArray(walletData?.transactions) ? walletData.transactions : [];

  const handleRecharge = async (e) => {
    if (e) e.preventDefault();
    const num = Number(rechargeAmount);
    if (!Number.isFinite(num) || num < 50 || num > 100000) {
      setErrorMsg('Enter an amount between ₹50 and ₹1,00,000.');
      return;
    }

    setErrorMsg('');
    setLoadingRecharge(true);
    try {
      const orderRes = await createWalletRechargeOrderApi(num);
      const order = orderRes?.data || orderRes;
      if (!order?.orderId || !order?.keyId) {
        throw new Error('Could not initialize Razorpay recharge order.');
      }

      const confirmation = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amountPaise: order.amountPaise,
        currency: order.currency || 'INR',
        name: 'EventHub Organiser Wallet',
        description: `Wallet Recharge of ₹${num}`,
        prefill: order.prefill || {},
        notes: { type: 'wallet_recharge' },
      });

      const verifyRes = await verifyWalletRechargeApi(confirmation);
      const newBalance = verifyRes?.data?.walletBalance;
      onNotify?.(`₹${num} added to your Wallet (New balance: ₹${newBalance ?? balance + num}).`);
      await onWalletUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Wallet recharge failed.');
    } finally {
      setLoadingRecharge(false);
    }
  };

  const handleUnlockEvent = async (evItem) => {
    setErrorMsg('');
    setUnlockingEventId(evItem.eventId);
    try {
      const res = await unlockEventTeamsWithWalletApi(evItem.eventId);
      const d = res?.data || {};
      onNotify?.(
        `Unlocked ${d.unlockedCount || evItem.lockedCount} team(s) for "${evItem.eventTitle}" (₹${d.totalDeducted || evItem.unlockCost} deducted).`
      );
      await onWalletUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to unlock event rosters from wallet.');
    } finally {
      setUnlockingEventId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] sm:max-h-[90vh] flex flex-col">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-orange-50/80 to-white flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Organiser EventHub Wallet</h2>
              <p className="text-xs text-slate-500">
                Manage your EventHub Wallet &amp; recharge balance
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!razorpayConfigured && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
              <span>
                <strong>Razorpay Setup Pending on Server:</strong> Add{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">RAZORPAY_KEY_ID</code> and{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">RAZORPAY_KEY_SECRET</code> in backend{' '}
                <code className="font-mono">.env</code> to enable live online wallet recharges.
              </span>
            </div>
          )}

          {walletData?.quotaLockEnabled === false && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <span>
                <strong>Testing Mode Active:</strong> The 15-team roster quota lock is currently disabled—all teams stay unlocked automatically with no wallet deduction.
              </span>
            </div>
          )}

          {/* Balance & Quick Recharge */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-900 text-white flex flex-col justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                  Available Balance
                </span>
                <div className="text-3xl font-black mt-1 flex items-center gap-1">
                  <IndianRupee className="w-6 h-6 text-[#FF6B00]" />
                  <span>{balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 mt-3 leading-snug">
                Instant wallet credit ready for team unlocks.
              </p>
            </div>

            <form onSubmit={handleRecharge} className="sm:col-span-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Recharge Wallet via Razorpay</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-[#FF6B00]">
                  Instant Credit
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setRechargeAmount(amt)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      Number(rechargeAmount) === amt
                        ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
                    }`}
                  >
                    +₹{amt}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    min="50"
                    max="100000"
                    value={rechargeAmount}
                    onChange={(e) => setRechargeAmount(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                    placeholder="Enter amount"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingRecharge || !razorpayConfigured}
                  className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-55 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {loadingRecharge ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Opening...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Add Money</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Locked Events Pending Unlock */}
          {lockedEvents.length > 0 && (
            <div className="p-4 rounded-2xl border border-orange-200 bg-orange-50/50 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Lock className="w-4 h-4 text-[#FF6B00]" />
                <span>Events With Locked Team Details ({lockedEvents.length})</span>
              </div>
              <div className="space-y-2">
                {lockedEvents.map((ev) => (
                  <div
                    key={ev.eventId}
                    className="p-3 rounded-xl bg-white border border-orange-200 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{ev.eventTitle}</p>
                      <p className="text-[11px] text-slate-500">
                        {ev.lockedCount} team(s) past free quota · Unlock cost: <strong>₹{ev.unlockCost}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={unlockingEventId === ev.eventId || balance < ev.unlockCost}
                      onClick={() => handleUnlockEvent(ev)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      {unlockingEventId === ev.eventId
                        ? 'Unlocking...'
                        : balance < ev.unlockCost
                          ? `Need ₹${(ev.unlockCost - balance).toFixed(2)} more`
                          : `Unlock All (₹${ev.unlockCost})`}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Wallet Ledger History */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Wallet Activity ({transactions.length})
            </h3>
            {transactions.length === 0 ? (
              <div className="p-6 text-center rounded-2xl border border-slate-200 bg-slate-50/50 text-xs text-slate-500">
                No wallet transactions yet. Recharge your wallet to automatically unlock teams beyond the first 15.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                {transactions.map((tx) => {
                  const isCredit = tx.type === 'credit';
                  return (
                    <div key={tx._id} className="px-4 py-3 bg-white flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-[#FF6B00]'
                          }`}
                        >
                          {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{tx.description}</p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(tx.createdAt).toLocaleString()} · Balance: ₹{tx.balanceAfter}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-mono font-bold whitespace-nowrap ${
                          isCredit ? 'text-emerald-600' : 'text-slate-900'
                        }`}
                      >
                        {isCredit ? '+' : '-'}₹{tx.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
