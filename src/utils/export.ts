import { DrawRecord } from '../types';

async function loadXlsx() {
  return import('xlsx');
}

function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '') || 'lumadraw-hasil'
  );
}

function buildRows(history: DrawRecord[]) {
  return history.map((item) => ({
    No: item.sequence,
    Waktu: item.timestamp,
    'Nama Pemenang': item.participantName,
    'Info / Flight': item.participantInfo || '-',
    Hadiah: item.prizeName,
    Status: item.status,
  }));
}

export async function exportHistoryToXlsx(history: DrawRecord[], eventTitle: string): Promise<void> {
  const XLSX = await loadXlsx();
  const rows = buildRows(history);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 28 },
    { wch: 32 },
    { wch: 32 },
    { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pemenang');
  const filename = `${sanitizeFilename(eventTitle)}-pemenang.xlsx`;
  XLSX.writeFile(workbook, filename);
}

export async function downloadParticipantTemplateXlsx(): Promise<void> {
  const XLSX = await loadXlsx();
  const sampleRows = [
    { Nama: 'Budi Santoso', Info: 'Flight A • PT Astra International Tbk' },
    { Nama: 'Dewi Lestari', Info: 'Flight B • BCA Prioritas' },
    { Nama: 'Kevin Tanoto', Info: 'VIP Guest • Royal Golf Club' },
  ];
  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [{ wch: 28 }, { wch: 36 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Peserta');
  XLSX.writeFile(workbook, 'template-peserta-lumadraw.xlsx');
}

export async function exportHistoryToCsv(history: DrawRecord[], eventTitle: string): Promise<void> {
  const XLSX = await loadXlsx();
  const rows = buildRows(history);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(eventTitle)}-pemenang.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copyHistoryForWhatsApp(
  history: DrawRecord[],
  eventTitle: string
): Promise<boolean> {
  const validWinners = history.filter((h) => h.status === 'Sah');
  const forfeited = history.filter((h) => h.status === 'Hangus');

  const lines: string[] = [
    `🏆 *HASIL UNDIAN — ${eventTitle}*`,
    `Total Pemenang Sah: ${validWinners.length}${forfeited.length > 0 ? ` | Hangus: ${forfeited.length}` : ''}`,
    '',
  ];

  history.forEach((item) => {
    const icon = item.status === 'Sah' ? '✅' : '❌ [HANGUS]';
    const infoPart = item.participantInfo ? ` (${item.participantInfo})` : '';
    lines.push(
      `${item.sequence}. ${icon} *${item.participantName}*${infoPart}\n   🎁 ${item.prizeName} • 🕒 ${item.timestamp}`
    );
  });

  const text = lines.join('\n');

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-HTTPS contexts
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}
