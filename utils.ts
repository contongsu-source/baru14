
import { format } from 'date-fns';
// Fix: Import 'id' directly from the specific locale path to avoid resolution errors in some environments
import { id } from 'date-fns/locale/id';

export const formatIDR = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(amount);
};

export const formatTimeID = (date: Date): string => {
  return format(date, 'HH.mm.ss');
};

export const formatDateID = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'EEEE, d MMMM yyyy', { locale: id });
};

export const isValidMasukTime = (date: Date): boolean => {
  const hour = date.getHours();
  const minute = date.getMinutes();
  const totalMinutes = hour * 60 + minute;
  // 07.30 = 450, 08.20 = 500
  return totalMinutes >= 450 && totalMinutes <= 500;
};

export const isValidPulangTime = (date: Date): boolean => {
  const hour = date.getHours();
  const minute = date.getMinutes();
  const totalMinutes = hour * 60 + minute;
  // 15.30 = 930, 16.15 = 975
  return totalMinutes >= 930 && totalMinutes <= 975;
};

/**
 * Menghitung lembur berdasarkan kepulangan di atas jam 16:00.
 * Setiap jam penuh dihitung sebagai 1 jam lembur.
 */
export const calculateOvertime = (jamMasuk: string, jamPulang: string, jamNormal: number = 8): number => {
  if (!jamPulang) return 0;

  const parts = jamPulang.split('.');
  const jam = parseInt(parts[0]);
  const menit = parseInt(parts[1] || '0');

  // Batas jam kerja normal adalah 16:00
  if (jam >= 16) {
    const totalMenitLembur = ((jam - 16) * 60) + menit;
    // Hitung per jam penuh (Floor)
    const jamLembur = Math.floor(totalMenitLembur / 60);
    return Math.max(jamLembur, 0);
  }

  return 0;
};
