const sanitizeFilename = (name) =>
  String(name || 'Event')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Event';

async function loadImageAsDataUrl(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

const formatDateShort = (val) => {
  if (!val) return '-';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(val);
  }
};

export const DEFAULT_EXPORT_OPTIONS = {
  confirmedOnly: true,
  columns: {
    regNo: true,
    teamName: true,
    role: true,
    usn: true,
    department: true,
    phone: true,
    email: false,
    track: false,
    payment: false,
    checkin: true,
    customAnswers: false,
  },
  includeTeamsSheet: false,
  includeExpensesSheet: false,
};

function mergeExportOptions(rawOptions = {}) {
  return {
    confirmedOnly: rawOptions.confirmedOnly ?? DEFAULT_EXPORT_OPTIONS.confirmedOnly,
    columns: {
      ...DEFAULT_EXPORT_OPTIONS.columns,
      ...(rawOptions.columns || {}),
    },
    includeTeamsSheet: rawOptions.includeTeamsSheet ?? DEFAULT_EXPORT_OPTIONS.includeTeamsSheet,
    includeExpensesSheet: rawOptions.includeExpensesSheet ?? DEFAULT_EXPORT_OPTIONS.includeExpensesSheet,
  };
}

export function collectCustomQuestionLabels(teams = []) {
  const labels = [];
  const seen = new Set();
  for (const t of teams) {
    if (!Array.isArray(t?.customAnswers)) continue;
    for (const ca of t.customAnswers) {
      const lbl = String(ca?.questionLabel || '').trim();
      if (lbl && !seen.has(lbl)) {
        seen.add(lbl);
        labels.push(lbl);
      }
    }
  }
  return labels;
}

function filterTeamsByOptions(teams = [], opts) {
  if (!opts.confirmedOnly) return teams;
  return teams.filter((t) => String(t?.registrationStatus || '').toLowerCase() === 'confirmed');
}

export function flattenStudentRows(teams = []) {
  const rows = [];
  let slNo = 1;

  for (const t of teams) {
    const customMap = {};
    if (Array.isArray(t?.customAnswers)) {
      for (const ca of t.customAnswers) {
        const lbl = String(ca?.questionLabel || '').trim();
        if (lbl) customMap[lbl] = ca?.answer ?? '';
      }
    }

    const baseInfo = {
      registrationNumber: t.registrationNumber || '-',
      teamName: t.teamName || 'Individual Entry',
      domainTrack: t.domainTrack || '-',
      registrationStatus: t.registrationStatus || '-',
      paymentStatus: t.paymentStatus || '-',
      transactionId: t.transactionId || '-',
      checkedIn: t.checkedIn ? 'Yes' : 'No',
      checkedInAt: t.checkedInAt ? formatDateShort(t.checkedInAt) : '-',
      customMap,
    };

    const members = Array.isArray(t.members) ? t.members : [];
    if (members.length > 0 && t.detailsUnlocked !== false) {
      members.forEach((m, idx) => {
        const isLeader = idx === 0;
        rows.push({
          slNo: slNo++,
          ...baseInfo,
          role: isLeader ? 'Leader' : 'Member',
          studentName: m.name || (isLeader ? t.leaderName : '') || '-',
          usn: m.usn || m.collegeId || (isLeader ? t.leaderUsn : '') || '-',
          department: m.department || (isLeader ? t.department : '') || '-',
          email: m.email || (isLeader ? t.leaderEmail : '') || '-',
          phone: m.phone || m.phonenumber || (isLeader ? t.leaderPhone : '') || '-',
        });
      });
    } else {
      rows.push({
        slNo: slNo++,
        ...baseInfo,
        role: t.detailsUnlocked === false ? 'Locked' : 'Participant',
        studentName: t.leaderName || '-',
        usn: t.leaderUsn || '-',
        department: t.department || '-',
        email: t.leaderEmail || '-',
        phone: t.leaderPhone || '-',
      });
    }
  }

  return rows;
}

function buildSelectedColumns(cols, questionLabels = []) {
  const defs = [
    { key: 'slNo', header: '#', width: 6, pdfWidth: 9, align: 'center', get: (r) => r.slNo },
  ];

  if (cols.regNo !== false) {
    defs.push({ key: 'regNo', header: 'Reg #', width: 17, pdfWidth: 23, get: (r) => r.registrationNumber });
  }
  if (cols.teamName !== false) {
    defs.push({ key: 'teamName', header: 'Team Name', width: 22, pdfWidth: 30, get: (r) => r.teamName });
  }
  if (cols.role !== false) {
    defs.push({ key: 'role', header: 'Role', width: 11, pdfWidth: 16, get: (r) => r.role });
  }
  defs.push({ key: 'studentName', header: 'Student Name', width: 24, pdfWidth: 34, get: (r) => r.studentName });

  if (cols.usn) {
    defs.push({ key: 'usn', header: 'USN / ID', width: 16, pdfWidth: 22, get: (r) => r.usn });
  }
  if (cols.department) {
    defs.push({ key: 'department', header: 'Dept', width: 12, pdfWidth: 15, get: (r) => r.department });
  }
  if (cols.phone) {
    defs.push({ key: 'phone', header: 'Phone', width: 15, pdfWidth: 24, get: (r) => r.phone });
  }
  if (cols.email) {
    defs.push({ key: 'email', header: 'Email', width: 26, pdfWidth: 40, get: (r) => r.email });
  }
  if (cols.track) {
    defs.push({ key: 'track', header: 'Track / Category', width: 18, pdfWidth: 24, get: (r) => r.domainTrack });
  }
  if (cols.payment) {
    defs.push({ key: 'paymentStatus', header: 'Payment', width: 13, pdfWidth: 18, get: (r) => r.paymentStatus });
    defs.push({ key: 'transactionId', header: 'UTR / Txn ID', width: 18, pdfWidth: 24, get: (r) => r.transactionId });
  }
  if (cols.checkin) {
    defs.push({
      key: 'checkin',
      header: 'Check-In / Sign',
      width: 15,
      pdfWidth: 24,
      align: 'center',
      get: (r) => (r.checkedIn === 'Yes' ? 'Checked In' : '[   ]'),
      getExcel: (r) => r.checkedIn,
    });
  }
  if (cols.customAnswers && questionLabels.length > 0) {
    for (const qLabel of questionLabels) {
      defs.push({
        key: `q:${qLabel}`,
        header: qLabel,
        width: 22,
        pdfWidth: 26,
        get: (r) => r.customMap[qLabel] ?? '-',
      });
    }
  }

  return defs;
}

export async function exportEventToExcel(payload, fallbackTitle = 'Event', rawOptions = {}) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const opts = mergeExportOptions(rawOptions);
  const info = payload?.event || {};
  const summary = payload?.summary || {};
  const allTeams = Array.isArray(payload?.teams) ? payload.teams : [];
  const exportTeams = filterTeamsByOptions(allTeams, opts);
  const exportExpenses = Array.isArray(payload?.expenses) ? payload.expenses : [];

  const questionLabels = opts.columns.customAnswers ? collectCustomQuestionLabels(exportTeams) : [];
  const studentRows = flattenStudentRows(exportTeams);
  const colDefs = buildSelectedColumns(opts.columns, questionLabels);

  const sanitizeSpreadsheetString = (val) => {
    const str = val == null ? '' : String(val);
    return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  };

  const toCell = (val) => {
    if (typeof val === 'number' && Number.isFinite(val)) return { value: val, type: Number };
    if (typeof val === 'boolean') return { value: val ? 'Yes' : 'No', type: String };
    return { value: sanitizeSpreadsheetString(val), type: String };
  };

  const buildRowsFromObjects = (rows) => {
    const dataRows = rows.length > 0 ? rows : [{ Info: 'No matching records found.' }];
    const headers = Object.keys(dataRows[0]);
    const headerRow = headers.map((h) => ({ value: h, fontWeight: 'bold' }));
    const bodyRows = dataRows.map((r) => headers.map((h) => toCell(r[h])));
    return [headerRow, ...bodyRows];
  };

  const studentSheetData = studentRows.map((r) => {
    const rowObj = {};
    for (const col of colDefs) {
      rowObj[col.header] = col.getExcel ? col.getExcel(r) : col.get(r);
    }
    return rowObj;
  });

  const sheetsData = [];
  const sheetNames = [];
  const sheetColumns = [];

  sheetsData.push(
    buildRowsFromObjects(
      studentSheetData.length > 0
        ? studentSheetData
        : [{ Info: 'No matching students registered for this selection.' }]
    )
  );
  sheetNames.push('Student Details');
  sheetColumns.push(colDefs.map((c) => ({ width: c.width })));

  if (opts.includeTeamsSheet) {
    const teamSheetData = exportTeams.map((t, idx) => ({
      'Sl No': idx + 1,
      'Reg #': t.registrationNumber || '-',
      'Team Name': t.teamName || 'Individual Entry',
      'Leader Name': t.leaderName || '-',
      'Leader USN': t.leaderUsn || '-',
      'Leader Phone': t.leaderPhone || '-',
      'Leader Email': t.leaderEmail || '-',
      'Department': t.department || '-',
      'Members Count': Array.isArray(t.members) && t.members.length > 0 ? t.members.length : 1,
      'Track': t.domainTrack || '-',
      'Reg Status': t.registrationStatus || '-',
      'Payment Status': t.paymentStatus || '-',
      'UTR / Txn ID': t.transactionId || '-',
      'Amount Paid (INR)': Number(t.amountPaid || 0),
      'Checked In': t.checkedIn ? 'Yes' : 'No',
      'Members Roster': (t.members || [])
        .map((m) => `${m.name}${m.usn ? ` (${m.usn})` : ''}`)
        .join(' | '),
    }));

    sheetsData.push(
      buildRowsFromObjects(
        teamSheetData.length > 0 ? teamSheetData : [{ Info: 'No matching teams found.' }]
      )
    );
    sheetNames.push('Teams Summary');
    sheetColumns.push(
      [7, 18, 24, 22, 15, 15, 26, 13, 14, 18, 13, 14, 18, 16, 11, 48].map((width) => ({ width }))
    );
  }

  if (opts.includeExpensesSheet) {
    const summaryRows = [
      ['EVENT DETAILS & SUMMARY', ''],
      ['Event Title', info.title || fallbackTitle],
      ['Category', info.category || '-'],
      ['Department', info.department || '-'],
      ['Venue', info.venue || '-'],
      ['Start Date', formatDateShort(info.startDate)],
      ['Total Teams', summary.totalTeams ?? allTeams.length],
      ['Confirmed Teams', summary.confirmedTeams ?? 0],
      ['Total Students', summary.totalParticipants ?? studentRows.length],
      ['Estimated Revenue (INR)', summary.estimatedRevenue ?? 0],
      ['Total Expenses Claimed (INR)', summary.totalExpenses ?? 0],
      ['Approved Expenses (INR)', summary.approvedExpenses ?? 0],
      [],
      ['EXPENSES LEDGER', '', '', '', '', '', ''],
      ['Title', 'Category', 'Requested (INR)', 'Approved (INR)', 'Status', 'Submitted By', 'Notes'],
      ...exportExpenses.map((ex) => [
        ex.title,
        ex.category,
        Number(ex.amount || 0),
        Number(ex.approvedAmount || 0),
        ex.status,
        ex.submittedBy,
        ex.notes,
      ]),
    ];
    sheetsData.push(summaryRows.map((row) => row.map((cell) => toCell(cell))));
    sheetNames.push('Event & Expenses');
    sheetColumns.push([28, 24, 16, 16, 14, 24, 30].map((width) => ({ width })));
  }

  const safeTitle = sanitizeFilename(info.title || fallbackTitle);
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `EventHub_${safeTitle}_Students_${dateTag}.xlsx`;
  const workbookSheets = sheetsData.map((data, idx) => ({
    data,
    sheet: sheetNames[idx],
    columns: sheetColumns[idx],
  }));
  await writeXlsxFile(workbookSheets).toFile(fileName);

  return { studentCount: studentRows.length, teamCount: exportTeams.length, fileName };
}

export async function exportEventToPdf(payload, fallbackTitle = 'Event', rawOptions = {}) {
  const [{ jsPDF }, { default: autoTable }, logoDataUrl] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadImageAsDataUrl('/eventhub-logo.png'),
  ]);

  const opts = mergeExportOptions(rawOptions);
  const info = payload?.event || {};
  const allTeams = Array.isArray(payload?.teams) ? payload.teams : [];
  const exportTeams = filterTeamsByOptions(allTeams, opts);
  const questionLabels = opts.columns.customAnswers ? collectCustomQuestionLabels(exportTeams) : [];
  const studentRows = flattenStudentRows(exportTeams);
  const colDefs = buildSelectedColumns(opts.columns, questionLabels);

  const isCompact = colDefs.length <= 8;
  const doc = new jsPDF({
    orientation: isCompact ? 'portrait' : 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(255, 107, 0);
  doc.rect(0, 0, pageWidth, 24, 'F');

  // Top-right corner EventHub logo + name
  const logoBoxSize = 10;
  const logoBoxX = pageWidth - 12 - logoBoxSize;
  const logoBoxY = 4.5;
  if (logoDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 2, 2, 'F');
    doc.addImage(logoDataUrl, 'PNG', logoBoxX + 1, logoBoxY + 1, logoBoxSize - 2, logoBoxSize - 2);
  }
  const brandTextX = logoDataUrl ? logoBoxX - 2.5 : pageWidth - 12;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('EventHub', brandTextX, 9.8, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(255, 237, 213);
  doc.text('OFFICIAL ROSTER', brandTextX, 13.5, { align: 'right' });

  // Left Event Title & Metadata
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(String(info.title || fallbackTitle).slice(0, isCompact ? 38 : 60), 12, 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const metaLine = [
    `Category: ${info.category || '-'}`,
    `Venue: ${info.venue || '-'}`,
    `Date: ${formatDateShort(info.startDate)}`,
  ].join('   |   ');
  doc.text(metaLine, 12, 18);

  // Summary Strip
  doc.setTextColor(31, 41, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const scopeLabel = opts.confirmedOnly ? 'Confirmed Only' : 'All Registrations';
  const summaryLine = `${scopeLabel}   •   Teams: ${exportTeams.length}   •   Students: ${studentRows.length}   •   Generated: ${formatDateShort(payload?.exportedAt || new Date())}`;
  doc.text(summaryLine, 12, 30);

  const tableHead = [colDefs.map((c) => c.header)];
  const tableBody =
    studentRows.length > 0
      ? studentRows.map((r) => colDefs.map((c) => c.get(r)))
      : [[...colDefs.map((_, i) => (i === 1 ? 'No matching students registered yet.' : '-'))]];

  const columnStyles = {};
  colDefs.forEach((c, idx) => {
    columnStyles[idx] = {
      ...(c.align ? { halign: c.align } : {}),
    };
  });

  autoTable(doc, {
    startY: 34,
    head: tableHead,
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: colDefs.length > 10 ? 7 : 8,
      cellPadding: 2,
      textColor: [30, 41, 59],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: colDefs.length > 10 ? 7 : 8,
    },
    alternateRowStyles: {
      fillColor: [255, 249, 243],
    },
    columnStyles,
    margin: { top: 34, left: 12, right: 12, bottom: 15 },
    didDrawPage: (data) => {
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(
        `EventHub Official Student Roster  •  Page ${data.pageNumber} of ${pageCount}`,
        12,
        pageHeight - 7
      );
    },
  });

  const safeTitle = sanitizeFilename(info.title || fallbackTitle);
  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`EventHub_${safeTitle}_Roster_${dateTag}.pdf`);

  return { studentCount: studentRows.length, teamCount: exportTeams.length };
}

export function exportEventToCsv(payload, fallbackTitle = 'Event', rawOptions = {}) {
  const opts = mergeExportOptions(rawOptions);
  const info = payload?.event || {};
  const allTeams = Array.isArray(payload?.teams) ? payload.teams : [];
  const exportTeams = filterTeamsByOptions(allTeams, opts);
  const questionLabels = opts.columns.customAnswers ? collectCustomQuestionLabels(exportTeams) : [];
  const studentRows = flattenStudentRows(exportTeams);
  const colDefs = buildSelectedColumns(opts.columns, questionLabels);

  const esc = (v) => {
    const raw = String(v ?? '');
    const safe = typeof v === 'number' && Number.isFinite(v)
      ? raw
      : (/^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw);
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const headers = colDefs.map((c) => c.header);
  const rows = [
    headers,
    ...studentRows.map((r) => colDefs.map((c) => (c.getExcel ? c.getExcel(r) : c.get(r)))),
  ];

  const csvContent = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeTitle = sanitizeFilename(info.title || fallbackTitle);
  const dateTag = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `EventHub_${safeTitle}_Students_${dateTag}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { studentCount: studentRows.length, teamCount: exportTeams.length };
}
