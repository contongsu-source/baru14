
export enum TabType {
  DASHBOARD = 'dashboard',
  SCANNER = 'scanner',
  KARYAWAN = 'karyawan',
  ABSENSI = 'absensi',
  SLIPGAJI = 'slipgaji',
  KAS = 'kas',
  INVOICE = 'invoice',
  SETTINGS = 'settings',
  KASBON = 'kasbon'
}

export interface CustomField {
  label: string;
  value: string;
}

export interface CompanyConfig {
  name: string;
  address: string;
  signature?: string; // Base64 image
}

export interface Employee {
  id: string;
  nama: string;
  gajiHarian: number;
  gajiLembur: number;
  jamNormal: number;
  telepon: string;
  alamat: string;
  tanggalDaftar: string;
  status: 'Aktif' | 'Nonaktif';
  customFields?: CustomField[];
}

export interface InvoiceItem {
  deskripsi: string;
  qty: number;
  harga: number;
}

export interface Invoice {
  id: string;
  nomor: string;
  tanggal: string;
  klien: string;
  items: InvoiceItem[];
  total: number;
  timestamp: number;
}

export interface Attendance {
  id: string;
  karyawanId: string;
  nama: string;
  tanggal: string;
  jamMasuk: string | null;
  jamPulang: string | null;
  lembur: number;
  status: 'Hadir' | 'Pulang' | 'Izin' | 'Sakit' | 'Tidak Lengkap';
  keterangan: string;
  timestamp: number;
}

export interface Transaction {
  id: string;
  jenis: 'pemasukan' | 'pengeluaran';
  tanggal: string;
  jumlah: number;
  kategori: string;
  keterangan: string;
  timestamp: number;
}

export interface Kasbon {
  id: string;
  karyawanId: string;
  nama: string;
  tanggal: string;
  jumlah: number;
  status: 'Hutang' | 'Lunas';
  timestamp: number;
}
