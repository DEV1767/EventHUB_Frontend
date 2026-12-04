import React from 'react';

export default function StatusBadge({ status, size = 'sm', className = '' }) {
  const norm = (status || '').toLowerCase();

  let styles = 'bg-gray-100 text-gray-700 border-gray-200';
  let dotColor = 'bg-gray-400';

  if (
    norm.includes('confirm') ||
    norm.includes('active') ||
    norm.includes('verified') ||
    norm.includes('indexed') ||
    norm.includes('live') ||
    norm.includes('synced') ||
    norm.includes('ongoing') ||
    norm.includes('open') ||
    norm.includes('success')
  ) {
    styles = 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]';
    dotColor = 'bg-[#10B981]';
  } else if (
    norm.includes('pending') ||
    norm.includes('upcoming') ||
    norm.includes('warning') ||
    norm.includes('queue')
  ) {
    styles = 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]';
    dotColor = 'bg-[#F59E0B]';
  } else if (
    norm.includes('reject') ||
    norm.includes('cancel') ||
    norm.includes('alert') ||
    norm.includes('fail') ||
    norm.includes('error')
  ) {
    styles = 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]';
    dotColor = 'bg-[#EF4444]';
  } else if (norm.includes('completed') || norm.includes('ended')) {
    styles = 'bg-[#FFF7ED] text-[#C2410C] border-[#FFEDD5]';
    dotColor = 'bg-[#FF6B00]';
  }

  const sizeClasses = size === 'xs' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${styles} ${sizeClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      <span className="capitalize">{status || 'Upcoming'}</span>
    </span>
  );
}
