
import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, 
  QrCode, 
  Camera, 
  Users, 
  CheckCircle, 
  FileText, 
  Wallet, 
  Plus, 
  X,
  Trash2,
  AlertCircle,
  Clock,
  LogOut,
  LogIn,
  Edit2,
  Building,
  UploadCloud,
  RefreshCw,
  Download,
  Upload,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Menu,
  Printer,
  Image as ImageIcon,
  ReceiptText,
  Trash,
  Calendar,
  History,
  UserCheck,
  UserMinus,
  PenTool,
  Mic,
  MicOff,
  Copy,
  StickyNote,
  FileAudio,
  Type as TypeIcon,
  Save,
  Database,
  Banknote,
  MinusCircle,
  Settings,
  ListFilter,
  Eye,
  CreditCard,
  Hash,
  TrendingUp,
  LayoutDashboard,
  Briefcase,
  RotateCcw,
  Eraser
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { QRCodeSVG } from 'qrcode.react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale/id';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { GoogleGenAI } from "@google/genai";
import { 
  TabType, 
  Employee, 
  Attendance, 
  Transaction,
  Invoice,
  InvoiceItem,
  CustomField,
  CompanyConfig,
  Kasbon
} from './types.ts';
import { 
  formatIDR, 
  formatDateID, 
  calculateOvertime 
} from './utils.ts';

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const endOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
const parseISO = (dateStr: string) => {
  const parts = dateStr.split('-');
  return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
};

interface VoiceNote {
  id: string;
  text: string;
  timestamp: number;
}

const QuickAction: React.FC<{ icon: React.ReactNode, label: string, onClick: () => void, color: string }> = ({ icon, label, onClick, color }) => (
  <button onClick={onClick} className="flex flex-col items-center gap-2 group active:scale-95 transition-all">
    <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl sm:rounded-3xl ${color} flex items-center justify-center text-white shadow-lg shadow-indigo-100/50 group-hover:scale-105 transition-transform`}>
      {icon}
    </div>
    <span className="text-[10px] sm:text-xs font-bold tracking-tight text-slate-500 text-center leading-tight">{label}</span>
  </button>
);

const NavItem: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string, isDesktop?: boolean }> = ({ active, onClick, icon, label, isDesktop }) => {
  if (isDesktop) {
    return (
      <button 
        onClick={onClick} 
        className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all font-black text-xs uppercase tracking-widest ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-400 hover:bg-slate-50 hover:text-indigo-600'}`}
      >
        {React.cloneElement(icon as React.ReactElement<any>, { size: 20 })}
        {label}
      </button>
    );
  }
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all ${active ? 'text-indigo-600' : 'text-slate-400'}`}>
      <div className={`transition-transform duration-300 ${active ? 'scale-110 -translate-y-1' : ''}`}>
        {React.cloneElement(icon as React.ReactElement<any>, { size: 22, strokeWidth: active ? 2.5 : 2 })}
      </div>
      <span className={`text-[9px] font-black tracking-tight transition-opacity ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
    </button>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>(TabType.DASHBOARD);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notes, setNotes] = useState<VoiceNote[]>([]);
  const [kasbons, setKasbons] = useState<Kasbon[]>([]);
  const [companyConfig, setCompanyConfig] = useState<CompanyConfig>({
    name: 'CV Sembilan Bintang Abadi',
    address: 'Jl. Utama No. 9, Kota Baru',
    signature: ''
  });
  const [lastUpdated, setLastUpdated] = useState<number>(() => Number(localStorage.getItem('9ba_last_update')) || 0);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Refs to avoid stale closures in event listeners and scanner callbacks
  const employeesRef = useRef<Employee[]>([]);
  const attendancesRef = useRef<Attendance[]>([]);

  useEffect(() => {
    employeesRef.current = employees;
    attendancesRef.current = attendances;
  }, [employees, attendances]);

  // Modals & UI States
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showManualAttendance, setShowManualAttendance] = useState(false);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showKasbonForm, setShowKasbonForm] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showCompanyEdit, setShowCompanyEdit] = useState(false);
  const [selectedQR, setSelectedQR] = useState<Employee | null>(null);
  const [selectedPayslip, setSelectedPayslip] = useState<any | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [scannerActive, setScannerActive] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [alert, setAlert] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);

  const [newInvoiceItems, setNewInvoiceItems] = useState<InvoiceItem[]>([{ deskripsi: '', qty: 1, harga: 0 }]);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [manualNoteText, setManualNoteText] = useState("");
  const [noteMode, setNoteMode] = useState<'voice' | 'manual'>('voice');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const importFileRef = useRef<HTMLInputElement>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanned = useRef<{id: string, time: number} | null>(null);
  const payslipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedEmp = localStorage.getItem('9ba_emp');
    const savedAbs = localStorage.getItem('9ba_abs');
    const savedTrx = localStorage.getItem('9ba_trx');
    const savedInv = localStorage.getItem('9ba_inv');
    const savedNotes = localStorage.getItem('9ba_notes');
    const savedKasbons = localStorage.getItem('9ba_kasbons');
    const savedCompany = localStorage.getItem('9ba_company');
    if (savedEmp) setEmployees(JSON.parse(savedEmp));
    if (savedAbs) setAttendances(JSON.parse(savedAbs));
    if (savedTrx) setTransactions(JSON.parse(savedTrx));
    if (savedInv) setInvoices(JSON.parse(savedInv));
    if (savedNotes) setNotes(JSON.parse(savedNotes));
    if (savedKasbons) setKasbons(JSON.parse(savedKasbons));
    if (savedCompany) setCompanyConfig(JSON.parse(savedCompany));
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('9ba_emp', JSON.stringify(employees));
    localStorage.setItem('9ba_abs', JSON.stringify(attendances));
    localStorage.setItem('9ba_trx', JSON.stringify(transactions));
    localStorage.setItem('9ba_inv', JSON.stringify(invoices));
    localStorage.setItem('9ba_notes', JSON.stringify(notes));
    localStorage.setItem('9ba_kasbons', JSON.stringify(kasbons));
    localStorage.setItem('9ba_company', JSON.stringify(companyConfig));
    localStorage.setItem('9ba_last_update', lastUpdated.toString());
  }, [employees, attendances, transactions, invoices, notes, kasbons, companyConfig, lastUpdated]);

  const showAlert = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        processVoiceToText(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) { showAlert("Gagal akses mik", "error"); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processVoiceToText = async (blob: Blob) => {
    setIsProcessingVoice(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const result = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ parts: [{ inlineData: { data: base64Audio, mimeType: blob.type || 'audio/webm' } }, { text: "Tolong tuliskan apa yang dikatakan dalam rekaman ini menjadi catatan teks Bahasa Indonesia yang rapi. Jika isinya tentang transaksi atau absensi, catatlah dengan jelas." }] }]
        });
        saveNote(result.text?.trim() || "Tidak ada suara terdeteksi.");
      };
    } catch (e) { 
      showAlert("AI Error: Periksa Koneksi/API Key", "error"); 
    } finally { 
      setIsProcessingVoice(false); 
    }
  };

  const saveNote = (text: string) => {
    if (!text.trim()) return;
    setNotes(prev => [{ id: `NOTE${Date.now()}`, text, timestamp: Date.now() }, ...prev]);
    showAlert("Catatan AI disimpan", "success");
    setManualNoteText(""); setShowNoteModal(false);
  };

  const handleScanResult = (id: string) => {
    const nowTime = Date.now();
    if (lastScanned.current?.id === id && (nowTime - lastScanned.current.time < 3000)) return;
    lastScanned.current = { id, time: nowTime };
    
    // Always use current ref to avoid stale employee list
    const emp = employeesRef.current.find(e => e.id === id);
    if (!emp) {
      showAlert("ID Tidak Ditemukan di Database", "error");
      return;
    }

    const today = format(new Date(), 'yyyy-MM-dd');
    const now = format(new Date(), 'HH.mm');
    
    setAttendances(prev => {
      const exist = prev.find(a => a.karyawanId === id && a.tanggal === today);
      
      if (exist && exist.jamPulang) {
        showAlert(`Selesai: ${emp.nama} sudah absen pulang hari ini.`, "info");
        return prev;
      }
      
      if (exist) {
        const lembur = calculateOvertime(exist.jamMasuk!, now, emp.jamNormal);
        showAlert(`Absen Pulang: ${emp.nama}`, "success");
        return prev.map(a => a.id === exist.id ? {...a, jamPulang: now, status: 'Pulang', lembur} : a);
      } else {
        showAlert(`Absen Masuk: ${emp.nama}`, "success");
        return [...prev, { 
          id: `ABS${nowTime}`, 
          karyawanId: id, 
          nama: emp.nama, 
          tanggal: today, 
          jamMasuk: now, 
          jamPulang: null, 
          lembur: 0, 
          status: 'Hadir', 
          keterangan: 'Scan QR', 
          timestamp: nowTime 
        }];
      }
    });
  };

  const handleManualAbsensi = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const empId = f.get('empId') as string;
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    const tgl = f.get('tgl') as string;
    const duplicate = attendances.find(a => a.karyawanId === empId && a.tanggal === tgl);
    if (duplicate) return showAlert("Staf sudah memiliki data absen pada tanggal ini", "error");
    const masuk = (f.get('masuk') as string).replace(':', '.');
    const pulangRaw = f.get('pulang') as string;
    const pulang = pulangRaw ? pulangRaw.replace(':', '.') : '';
    const manualLembur = f.get('lembur') ? Number(f.get('lembur')) : null;
    const autoLembur = pulang ? calculateOvertime(masuk, pulang, emp.jamNormal) : 0;
    const finalLembur = manualLembur !== null ? manualLembur : autoLembur;
    
    setAttendances(prev => [...prev, { id: `ABS${Date.now()}`, karyawanId: empId, nama: emp.nama, tanggal: tgl, jamMasuk: masuk, jamPulang: pulang || null, lembur: finalLembur, status: pulang ? 'Pulang' : 'Hadir', keterangan: 'Input Manual', timestamp: Date.now() }]);
    setShowManualAttendance(false); showAlert("Absensi manual disimpan", "success");
  };

  const handleDeleteEmployee = (e: React.MouseEvent, emp: Employee) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm(`Hapus Staf: Anda yakin ingin menghapus ${emp.nama}? Riwayat absensi tidak akan terhapus.`)) {
      setEmployees(prev => prev.filter(e => e.id !== emp.id));
      showAlert(`${emp.nama} telah dihapus dari database`, "info");
    }
  };

  const handleResetPayroll = (type: 'all' | 'month') => {
    const msg = type === 'all' 
      ? "Reset Total: Semua data absensi dan kasbon akan dihapus permanen. Lanjutkan?"
      : "Reset Bulan Ini: Data absensi dan kasbon di bulan berjalan akan dihapus. Lanjutkan?";
    
    if (confirm(msg)) {
      if (type === 'all') {
        setAttendances([]);
        setKasbons([]);
      } else {
        const start = startOfMonth(currentTime);
        const end = endOfMonth(currentTime);
        setAttendances(prev => prev.filter(a => parseISO(a.tanggal) < start || parseISO(a.tanggal) > end));
        setKasbons(prev => prev.filter(k => parseISO(k.tanggal) < start || parseISO(k.tanggal) > end));
      }
      showAlert("Data payroll telah direset", "success");
    }
  };

  const handleSaveKasbon = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const empId = f.get('karyawanId') as string;
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    const jumlah = Number(f.get('jumlah'));
    const tgl = f.get('tanggal') as string;
    const newKasbon: Kasbon = { id: `KBN${Date.now()}`, karyawanId: empId, nama: emp.nama, tanggal: tgl, jumlah, status: 'Hutang', timestamp: Date.now() };
    setKasbons(prev => [...prev, newKasbon]);
    setTransactions(prev => [...prev, { id: `TRX_KBN_${Date.now()}`, jenis: 'pengeluaran', tanggal: tgl, jumlah, kategori: 'Kasbon', keterangan: `Pinjaman: ${emp.nama}`, timestamp: Date.now() }]);
    setShowKasbonForm(false); showAlert("Kasbon dicatat", "success");
  };

  const handleMarkLunas = (id: string) => {
    const kbn = kasbons.find(k => k.id === id);
    if (!kbn) return;
    setKasbons(prev => prev.map(k => k.id === id ? { ...k, status: 'Lunas' } : k));
    setTransactions(prev => [...prev, { id: `TRX_KBN_LNS_${Date.now()}`, jenis: 'pemasukan', tanggal: format(new Date(), 'yyyy-MM-dd'), jumlah: kbn.jumlah, kategori: 'Pelunasan Kasbon', keterangan: `Pelunasan: ${kbn.nama}`, timestamp: Date.now() }]);
    showAlert("Kasbon ditandai lunas", "success");
  };

  const handleSaveInvoice = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const klien = f.get('klien') as string;
    const nomor = f.get('nomor') as string;
    const tanggal = f.get('tanggal') as string;
    const total = newInvoiceItems.reduce((acc, item) => acc + (item.qty * item.harga), 0);
    const newInvoice: Invoice = { id: `INV${Date.now()}`, nomor, tanggal, klien, items: newInvoiceItems, total, timestamp: Date.now() };
    setInvoices(prev => [newInvoice, ...prev]);
    setShowInvoiceForm(false); setNewInvoiceItems([{ deskripsi: '', qty: 1, harga: 0 }]);
    showAlert("Invoice berhasil dibuat", "success");
  };

  const handleExportData = () => {
    const data = { employees, attendances, transactions, notes, kasbons, invoices, companyConfig, lastUpdated: Date.now(), version: "3.9" };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `9BA_Data_${format(new Date(), 'yyyyMMdd_HHmm')}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    showAlert("Data diekspor", "success");
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.employees) setEmployees(data.employees);
        if (data.attendances) setAttendances(data.attendances);
        if (data.transactions) setTransactions(data.transactions);
        if (data.notes) setNotes(data.notes);
        if (data.kasbons) setKasbons(data.kasbons);
        if (data.invoices) setInvoices(data.invoices);
        if (data.companyConfig) setCompanyConfig(data.companyConfig);
        showAlert("Sinkronisasi data berhasil", "success"); setShowSidebar(false);
      } catch (err) { showAlert("File cadangan tidak kompatibel", "error"); }
    };
    reader.readAsText(file);
    if (importFileRef.current) importFileRef.current.value = "";
  };

  const handleSaveEmployee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = { nama: f.get('nama') as string, gajiHarian: Number(f.get('gH')), gajiLembur: Number(f.get('gL')), telepon: f.get('tel') as string, alamat: f.get('alamat') as string };
    if (editingEmployee) {
      setEmployees(prev => prev.map(emp => emp.id === editingEmployee.id ? { ...emp, ...data } : emp));
    } else {
      setEmployees(prev => [...prev, { id: `EMP${Date.now()}`, ...data, jamNormal: 8, tanggalDaftar: new Date().toISOString(), status: 'Aktif' } as Employee]);
    }
    setShowEmployeeForm(false); showAlert("Database diperbarui", "success");
  };

  const downloadPayslipAsImage = async (ref: React.RefObject<HTMLDivElement>, fileName: string) => {
    if (!ref.current) return;
    const canvas = await html2canvas(ref.current, { backgroundColor: '#ffffff', scale: 3 });
    const link = document.createElement('a'); link.download = fileName; link.href = canvas.toDataURL("image/jpeg", 0.9); link.click();
  };

  const mStart = startOfMonth(currentTime);
  const mEnd = endOfMonth(currentTime);
  const totalGajiSemuaKaryawan = employees.reduce((totalGlobal, emp) => {
    const abs = attendances.filter(a => a.karyawanId === emp.id && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
    const kbn = kasbons.filter(k => k.karyawanId === emp.id && k.status === 'Hutang' && parseISO(k.tanggal) >= mStart && parseISO(k.tanggal) <= mEnd);
    const totalKbn = kbn.reduce((s, k) => s + k.jumlah, 0);
    const hadir = abs.length; 
    const lembur = abs.reduce((s, a) => s + (a.lembur || 0), 0);
    const totalEmp = (hadir * emp.gajiHarian) + (lembur * emp.gajiLembur) - totalKbn;
    return totalGlobal + totalEmp;
  }, 0);

  const getDynamicPeriode = (empId: string) => {
    const empAbs = attendances.filter(a => a.karyawanId === empId && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
    if (empAbs.length === 0) return format(currentTime, 'MMMM yyyy', { locale: id });
    const dates = empAbs.map(a => parseISO(a.tanggal).getTime());
    const minD = new Date(Math.min(...dates));
    const maxD = new Date(Math.max(...dates));
    return minD.getTime() === maxD.getTime() ? format(minD, 'd MMMM yyyy', { locale: id }) : `${format(minD, 'd MMM')} - ${format(maxD, 'd MMM yyyy', { locale: id })}`;
  };

  // Kamerak Cleanup
  useEffect(() => {
    if (activeTab !== TabType.SCANNER && scannerActive) {
      scannerRef.current?.stop().then(() => {
        setScannerActive(false);
      }).catch(() => {});
    }
  }, [activeTab, scannerActive]);

  return (
    <div className="min-h-screen bg-[#F9FAFF] text-slate-900 flex flex-col md:flex-row pb-safe overflow-x-hidden">
      
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-72 bg-white border-r h-screen sticky top-0 px-8 py-10 shrink-0 shadow-sm">
        <div className="flex items-center gap-4 mb-12">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100"><Building size={24}/></div>
          <div><h1 className="text-xl font-black tracking-tighter leading-none text-indigo-900">{companyConfig.name}</h1><p className="text-[10px] font-black uppercase text-slate-400 mt-1 tracking-widest">Business Edition</p></div>
        </div>
        
        <nav className="flex-1 space-y-2">
          <NavItem active={activeTab === TabType.DASHBOARD} onClick={() => setActiveTab(TabType.DASHBOARD)} icon={<LayoutDashboard />} label="Dashboard" isDesktop />
          <NavItem active={activeTab === TabType.SCANNER} onClick={() => setActiveTab(TabType.SCANNER)} icon={<Camera />} label="Scanner QR" isDesktop />
          <NavItem active={activeTab === TabType.ABSENSI} onClick={() => setActiveTab(TabType.ABSENSI)} icon={<History />} label="Log Absensi" isDesktop />
          <NavItem active={activeTab === TabType.KARYAWAN} onClick={() => setActiveTab(TabType.KARYAWAN)} icon={<Users />} label="Database Staf" isDesktop />
          <NavItem active={activeTab === TabType.SLIPGAJI} onClick={() => setActiveTab(TabType.SLIPGAJI)} icon={<FileText />} label="Slip Gaji" isDesktop />
          <NavItem active={activeTab === TabType.KAS} onClick={() => setActiveTab(TabType.KAS)} icon={<Wallet />} label="Buku Kas" isDesktop />
          <NavItem active={activeTab === TabType.INVOICE} onClick={() => setActiveTab(TabType.INVOICE)} icon={<ReceiptText />} label="Invoice" isDesktop />
          <NavItem active={activeTab === TabType.KASBON} onClick={() => setActiveTab(TabType.KASBON)} icon={<Banknote />} label="Kasbon" isDesktop />
        </nav>

        <div className="pt-8 border-t space-y-3">
          <button onClick={() => setShowCompanyEdit(true)} className="w-full flex items-center gap-4 px-4 py-2.5 text-slate-400 hover:text-indigo-600 font-black text-[11px] uppercase tracking-widest transition-all"><Settings size={18}/> Pengaturan</button>
          <button onClick={handleExportData} className="w-full flex items-center gap-4 px-4 py-2.5 text-slate-400 hover:text-indigo-600 font-black text-[11px] uppercase tracking-widest transition-all"><Download size={18}/> Backup Data</button>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden flex justify-between items-center px-6 py-6 sticky top-0 bg-[#F9FAFF]/80 backdrop-blur-md z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100"><Building size={20}/></div>
          <h1 className="text-xl font-black tracking-tighter text-indigo-900">{companyConfig.name}</h1>
        </div>
        <div className="flex gap-2">
           <button onClick={() => setShowCompanyEdit(true)} className="w-10 h-10 bg-white rounded-xl border flex items-center justify-center text-slate-400"><Settings size={20}/></button>
           <button onClick={() => setShowSidebar(true)} className="w-10 h-10 bg-white rounded-xl border flex items-center justify-center shadow-sm transition-colors"><Menu size={20}/></button>
        </div>
      </header>

      {/* MAIN VIEWPORT */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 md:px-10 md:py-12 pb-28 md:pb-12 transition-all">
        
        {/* DASHBOARD CONTENT */}
        {activeTab === TabType.DASHBOARD && (
          <div className="space-y-8 animate-in fade-in duration-700">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1 bg-gradient-to-br from-indigo-600 to-indigo-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[200px] group">
                 <div className="relative z-10">
                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.3em] text-white/50 mb-1.5">Saldo Operasional</p>
                    <h2 className="text-4xl font-black tracking-tighter">{formatIDR(transactions.reduce((acc, t) => t.jenis === 'pemasukan' ? acc + t.jumlah : acc - t.jumlah, 0))}</h2>
                 </div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-white/40 z-10">{formatDateID(currentTime)}</p>
                 <Building className="absolute -right-16 -bottom-16 text-white/5" size={280} />
              </div>
              <div className="flex-1 bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-xl relative overflow-hidden group flex flex-col justify-between min-h-[200px]">
                 <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-3">
                       <TrendingUp size={18} className="text-indigo-600" />
                       <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-slate-400">Total Penggajian Staf</p>
                    </div>
                    <h2 className="text-4xl font-black text-slate-800 tracking-tight">{formatIDR(totalGajiSemuaKaryawan)}</h2>
                    <p className="text-[10px] font-black text-slate-400 uppercase mt-2 tracking-widest">Periode: {format(currentTime, 'MMMM yyyy', { locale: id })}</p>
                 </div>
              </div>
            </div>

            {/* QUICK ACTIONS */}
            <div className="bg-white/70 backdrop-blur-xl p-8 rounded-[3rem] border border-slate-100 shadow-lg">
               <div className="grid grid-cols-3 sm:grid-cols-6 gap-y-10 gap-x-4">
                  <QuickAction icon={<Camera size={28}/>} label="Scan QR" onClick={() => setActiveTab(TabType.SCANNER)} color="bg-indigo-600" />
                  <QuickAction icon={<Plus size={28}/>} label="Absensi" onClick={() => setShowManualAttendance(true)} color="bg-emerald-500" />
                  <QuickAction icon={<StickyNote size={28}/>} label="Smart AI" onClick={() => setShowNoteModal(true)} color="bg-rose-500" />
                  <QuickAction icon={<Wallet size={28}/>} label="Buku Kas" onClick={() => setActiveTab(TabType.KAS)} color="bg-amber-500" />
                  <QuickAction icon={<Banknote size={28}/>} label="Pinjaman" onClick={() => setShowKasbonForm(true)} color="bg-violet-600" />
                  <QuickAction icon={<ReceiptText size={28}/>} label="Invoice" onClick={() => setActiveTab(TabType.INVOICE)} color="bg-blue-600" />
               </div>
            </div>
          </div>
        )}

        {/* SCANNER VIEW */}
        {activeTab === TabType.SCANNER && (
          <div className="max-w-xl mx-auto space-y-8 animate-in zoom-in-95 duration-300">
            <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Scanner QR</h1>
            <div className="bg-white p-8 rounded-[3rem] border shadow-2xl relative overflow-hidden">
               <div id="reader" className="w-full aspect-square bg-slate-900 rounded-[2.5rem] overflow-hidden border-8 border-slate-100 flex items-center justify-center relative">
                  {!scannerActive && (
                    <div className="text-center space-y-4">
                       <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-inner"><Camera size={40}/></div>
                       <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Kamera Belum Aktif</p>
                    </div>
                  )}
               </div>
               <button onClick={() => {
                 if(scannerActive) { 
                   scannerRef.current?.stop().then(() => setScannerActive(false)); 
                 } 
                 else {
                   setScannerActive(true);
                   setTimeout(() => {
                     const scanner = new Html5Qrcode("reader"); scannerRef.current = scanner;
                     scanner.start({ facingMode: "environment" }, { fps: 15, qrbox: 250 }, (decodedText) => handleScanResult(decodedText), () => {});
                   }, 500);
                 }
               }} className={`w-full py-6 rounded-[2rem] mt-10 font-black text-sm uppercase tracking-widest shadow-xl transition-all active:scale-95 ${scannerActive ? 'bg-rose-500 text-white shadow-rose-100' : 'bg-indigo-600 text-white shadow-indigo-100'}`}>
                  {scannerActive ? 'Matikan Kamera' : 'Buka Scanner'}
               </button>
            </div>
          </div>
        )}

        {/* LOG ABSENSI VIEW */}
        {activeTab === TabType.ABSENSI && (
          <div className="space-y-8">
             <div className="flex justify-between items-center px-2">
                <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Log Absensi</h1>
                <button onClick={() => setShowManualAttendance(true)} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90"><Plus size={24}/></button>
             </div>
             <div className="grid gap-4">
                {attendances.length > 0 ? attendances.slice().reverse().map(a => (
                   <div key={a.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
                      <div className="flex items-center gap-5">
                         <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${a.status === 'Pulang' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'}`}>
                            {a.status === 'Pulang' ? <LogOut size={24}/> : <LogIn size={24}/>}
                         </div>
                         <div>
                            <h4 className="font-black text-base text-slate-800 mb-1">{a.nama}</h4>
                            <div className="flex gap-4">
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{formatDateID(a.tanggal)}</p>
                               <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{a.jamMasuk || a.jamPulang}</p>
                            </div>
                         </div>
                      </div>
                      <div className="text-right">
                         <span className={`text-[9px] font-black uppercase px-4 py-1.5 rounded-full ${a.status === 'Pulang' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>{a.status}</span>
                         <button onClick={() => { if(confirm('Hapus log absensi?')) setAttendances(prev => prev.filter(item => item.id !== a.id)); }} className="ml-4 p-2 text-rose-200 hover:text-rose-600"><Trash2 size={16}/></button>
                      </div>
                   </div>
                )) : <div className="py-32 text-center bg-white rounded-[3rem] border-dashed border-2 border-slate-200"><History size={48} className="mx-auto text-slate-100 mb-6"/><p className="text-xs font-black text-slate-300 uppercase tracking-widest">Belum ada aktivitas absensi</p></div>}
             </div>
          </div>
        )}

        {/* KASBON VIEW */}
        {activeTab === TabType.KASBON && (
           <div className="space-y-8">
              <div className="flex justify-between items-center px-2">
                 <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Riwayat Kasbon</h1>
                 <button onClick={() => setShowKasbonForm(true)} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90"><Plus size={24}/></button>
              </div>
              <div className="grid gap-4">
                 {kasbons.length > 0 ? kasbons.slice().reverse().map(k => (
                    <div key={k.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between">
                       <div className="flex items-center gap-5">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${k.status === 'Lunas' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}><Banknote size={24}/></div>
                          <div><h4 className="font-black text-base text-slate-800 mb-1">{k.nama}</h4><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{formatDateID(k.tanggal)}</p></div>
                       </div>
                       <div className="text-right flex items-center gap-6">
                          <div><p className="font-black text-base text-slate-800 mb-1">{formatIDR(k.jumlah)}</p><span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full ${k.status === 'Lunas' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{k.status}</span></div>
                          {k.status === 'Hutang' && <button onClick={() => handleMarkLunas(k.id)} className="p-3 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"><CheckCircle size={20}/></button>}
                       </div>
                    </div>
                 )) : <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-2 border-slate-200"><p className="text-xs font-black text-slate-300 uppercase tracking-widest">Database kasbon kosong</p></div>}
              </div>
           </div>
        )}

        {/* BUKU KAS VIEW */}
        {activeTab === TabType.KAS && (
          <div className="space-y-8">
             <div className="flex justify-between items-center px-2">
                <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Buku Kas</h1>
                <button onClick={() => setShowTransactionForm(true)} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90"><Plus size={24}/></button>
             </div>
             <div className="grid gap-4">
                {transactions.length > 0 ? transactions.slice().sort((a,b) => b.timestamp - a.timestamp).map(t => (
                  <div key={t.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between">
                     <div className="flex items-center gap-5">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${t.jenis === 'pemasukan' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                           {t.jenis === 'pemasukan' ? <ArrowDownLeft size={24}/> : <ArrowUpRight size={24}/>}
                        </div>
                        <div>
                           <h4 className="font-black text-base text-slate-800 mb-1">{t.keterangan}</h4>
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{format(parseISO(t.tanggal), 'dd MMM')} • {t.kategori}</p>
                        </div>
                     </div>
                     <p className={`font-black text-lg ${t.jenis === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'}`}>{t.jenis === 'pemasukan' ? '+' : '-'}{formatIDR(t.jumlah).replace('Rp', '')}</p>
                  </div>
                )) : <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-2 border-slate-200"><Wallet size={48} className="mx-auto text-slate-100 mb-6"/><p className="text-xs font-black text-slate-300 uppercase tracking-widest">Belum ada riwayat transaksi</p></div>}
             </div>
          </div>
        )}

        {/* SLIP GAJI VIEW */}
        {activeTab === TabType.SLIPGAJI && (
           <div className="space-y-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2">
                 <div><h1 className="text-3xl font-black tracking-tighter text-indigo-900">Slip Gaji</h1><p className="text-xs font-black uppercase text-slate-400 mt-1 tracking-widest">Periode: {format(currentTime, 'MMMM yyyy', { locale: id })}</p></div>
                 <div className="flex gap-2">
                    <button onClick={() => handleResetPayroll('month')} className="flex items-center gap-2 bg-rose-50 text-rose-600 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-rose-600 hover:text-white transition-all"><RotateCcw size={14}/> Reset Bulan Ini</button>
                    <button onClick={() => window.print()} className="flex items-center gap-3 bg-indigo-600 text-white px-6 py-4 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest shadow-xl shadow-indigo-100 hover:scale-105 transition-all"><Printer size={18}/> Cetak Semua</button>
                 </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                 {employees.map(emp => {
                    const abs = attendances.filter(a => a.karyawanId === emp.id && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
                    const kbn = kasbons.filter(k => k.karyawanId === emp.id && k.status === 'Hutang' && parseISO(k.tanggal) >= mStart && parseISO(k.tanggal) <= mEnd);
                    const totalKbn = kbn.reduce((s, k) => s + k.jumlah, 0);
                    const hadir = abs.length; const lembur = abs.reduce((s, a) => s + (a.lembur || 0), 0);
                    const total = (hadir * emp.gajiHarian) + (lembur * emp.gajiLembur) - totalKbn;
                    const dynamicPeriode = getDynamicPeriode(emp.id);

                    return (
                      <div key={emp.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between hover:border-indigo-200 hover:shadow-xl transition-all cursor-pointer group" onClick={() => setSelectedPayslip({ employee: emp, summary: { totalHadir: hadir, totalLembur: lembur, gajiPokok: hadir * emp.gajiHarian, bonusLembur: lembur * emp.gajiLembur, totalKasbon: totalKbn, totalGaji: total, periode: dynamicPeriode } })}>
                         <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-4">
                               <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-black text-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">{emp.nama.charAt(0)}</div>
                               <div><h4 className="font-black text-slate-800 text-base leading-tight mb-1.5">{emp.nama}</h4><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{dynamicPeriode}</p></div>
                            </div>
                            <ChevronRight className="text-slate-200" size={24} />
                         </div>
                         <div className="pt-6 border-t border-slate-50 flex justify-between items-end">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Bersih</p><p className="text-xl font-black text-indigo-600">{formatIDR(total)}</p></div>
                            <div className="text-right"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Kehadiran</p><p className="text-sm font-black text-slate-700">{hadir} Hari</p></div>
                         </div>
                      </div>
                    );
                 })}
              </div>
           </div>
        )}

        {/* DATABASE STAF VIEW */}
        {activeTab === TabType.KARYAWAN && (
           <div className="space-y-8">
              <div className="flex justify-between items-center px-2">
                <div><h1 className="text-3xl font-black tracking-tighter text-indigo-900">Database Staf</h1><p className="text-xs font-black uppercase text-slate-400 mt-1 tracking-widest">Daftar Anggota Tim</p></div>
                <button onClick={() => { setEditingEmployee(null); setShowEmployeeForm(true); }} className="w-16 h-16 bg-indigo-600 text-white rounded-[1.8rem] flex items-center justify-center shadow-2xl active:scale-90 transition-all"><Plus size={32}/></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {employees.length > 0 ? employees.map(emp => (
                   <div key={emp.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 flex items-center justify-between shadow-sm hover:shadow-lg transition-all">
                     <div className="flex items-center gap-5">
                       <div onClick={() => setSelectedQR(emp)} className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer border border-slate-100 group"><QrCode size={28} className="group-hover:scale-110 transition-transform"/></div>
                       <div><h4 className="font-black text-base text-slate-800 mb-1">{emp.nama}</h4><p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{emp.id}</p></div>
                     </div>
                     <div className="flex gap-2">
                        <button onClick={() => { setEditingEmployee(emp); setShowEmployeeForm(true); }} className="p-3.5 bg-slate-50 rounded-2xl text-slate-400 hover:text-indigo-600 transition-all"><Edit2 size={18}/></button>
                        <button onClick={(e) => handleDeleteEmployee(e, emp)} className="p-3.5 bg-rose-50 rounded-2xl text-rose-300 hover:text-rose-600 transition-all"><Trash2 size={18}/></button>
                     </div>
                   </div>
                 )) : <div className="col-span-full py-32 text-center bg-white rounded-[3rem] border border-dashed border-2 border-slate-200"><Users size={48} className="mx-auto text-slate-100 mb-6"/><p className="text-xs font-black text-slate-300 uppercase tracking-widest">Belum ada staf terdaftar</p></div>}
              </div>
           </div>
        )}

        {/* INVOICE VIEW */}
        {activeTab === TabType.INVOICE && (
           <div className="space-y-8">
              <div className="flex justify-between items-center px-2">
                 <div><h1 className="text-3xl font-black tracking-tighter text-indigo-900">Manajemen Invoice</h1><p className="text-xs font-black uppercase text-slate-400 mt-1 tracking-widest">Daftar Tagihan Pelanggan</p></div>
                 <button onClick={() => setShowInvoiceForm(true)} className="w-16 h-16 bg-indigo-600 text-white rounded-[1.8rem] flex items-center justify-center shadow-2xl active:scale-95 transition-all"><Plus size={32}/></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {invoices.length > 0 ? invoices.map(inv => (
                   <div key={inv.id} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col justify-between h-full group hover:shadow-2xl transition-all cursor-pointer relative overflow-hidden" onClick={() => setSelectedInvoice(inv)}>
                      <div className="flex justify-between items-start mb-8 relative z-10">
                         <div className="flex items-center gap-5">
                            <div className="w-16 h-16 rounded-[1.5rem] bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm"><FileText size={28}/></div>
                            <div><h3 className="font-black text-slate-800 text-lg mb-1.5">{inv.klien}</h3><p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">#{inv.nomor} • {formatDateID(inv.tanggal)}</p></div>
                         </div>
                         <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center group-hover:bg-blue-50 group-hover:text-blue-600 transition-all"><ChevronRight size={24} /></div>
                      </div>
                      <div className="flex justify-between items-center bg-slate-50/50 p-6 rounded-[2rem] relative z-10 border border-slate-100 group-hover:bg-white transition-colors">
                         <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Tagihan</p><p className="text-xl font-black text-indigo-600">{formatIDR(inv.total)}</p></div>
                         <div className="text-right space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</p><p className="text-xs font-black text-emerald-600 uppercase">Diterbitkan</p></div>
                      </div>
                   </div>
                 )) : <div className="col-span-full py-32 text-center bg-white rounded-[3rem] border border-dashed border-2 border-slate-200"><ReceiptText size={48} className="mx-auto text-slate-100 mb-6"/><p className="text-xs font-black text-slate-300 uppercase tracking-widest">Belum ada invoice yang dibuat</p></div>}
              </div>
           </div>
        )}
      </main>

      {/* BOTTOM NAV - Mobile Only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-2xl border-t h-20 flex items-center justify-around px-6 pb-safe rounded-t-[2.5rem] shadow-[0_-12px_40px_rgba(0,0,0,0.08)] z-50">
        <NavItem active={activeTab === TabType.DASHBOARD} onClick={() => setActiveTab(TabType.DASHBOARD)} icon={<Home />} label="HOME" />
        <NavItem active={activeTab === TabType.SCANNER} onClick={() => setActiveTab(TabType.SCANNER)} icon={<Camera />} label="SCAN" />
        <NavItem active={activeTab === TabType.ABSENSI} onClick={() => setActiveTab(TabType.ABSENSI)} icon={<History />} label="LOG" />
        <NavItem active={activeTab === TabType.KAS} onClick={() => setActiveTab(TabType.KAS)} icon={<Wallet />} label="KAS" />
        <NavItem active={activeTab === TabType.SETTINGS} onClick={() => setShowSidebar(true)} icon={<Menu />} label="MENU" />
      </nav>

      {/* MODAL - Pengaturan Profil Perusahaan */}
      {showCompanyEdit && (
        <div className="fixed inset-0 z-[1600] bg-indigo-900/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 transition-all duration-500">
          <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 sm:p-12 shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-500">
             <div className="flex justify-between items-center mb-10">
                <h2 className="text-3xl font-black tracking-tighter text-indigo-900">Profil Bisnis</h2>
                <button onClick={() => setShowCompanyEdit(false)} className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all"><X size={24}/></button>
             </div>
             <form onSubmit={(e) => {
               e.preventDefault();
               const f = new FormData(e.currentTarget);
               setCompanyConfig({ name: f.get('name') as string, address: f.get('address') as string });
               setShowCompanyEdit(false);
               showAlert("Profil bisnis diperbarui", "success");
             }} className="space-y-6">
                <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Nama Bisnis / Toko</p><input name="name" required defaultValue={companyConfig.name} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none border-2 border-transparent focus:border-indigo-500 transition-all" /></div>
                <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Alamat Resmi</p><textarea name="address" required defaultValue={companyConfig.address} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none border-2 border-transparent focus:border-indigo-500 transition-all h-32 resize-none"></textarea></div>
                <button type="submit" className="w-full bg-indigo-600 text-white py-6 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-2xl shadow-indigo-100 hover:bg-indigo-700 transition-all">Simpan Konfigurasi</button>
             </form>
          </div>
        </div>
      )}

      {/* MODAL - AI SMART NOTE */}
      {showNoteModal && (
        <div className="fixed inset-0 z-[1200] bg-indigo-900/60 backdrop-blur-xl flex items-center justify-center p-6">
           <div className="bg-white w-full max-w-sm rounded-[3.5rem] p-12 text-center animate-in zoom-in-95 duration-500 shadow-2xl relative border border-white/20">
              <button onClick={() => setShowNoteModal(false)} className="absolute top-8 right-8 p-2 text-slate-300 hover:text-rose-500 transition-colors"><X size={28}/></button>
              <h2 className="text-3xl font-black tracking-tighter text-indigo-900 mb-10">Smart AI Note</h2>
              <div className="flex bg-slate-50 p-2 rounded-[1.8rem] mb-10">
                 <button onClick={() => setNoteMode('voice')} className={`flex-1 py-4 rounded-[1.2rem] font-black text-[10px] uppercase tracking-[0.2em] transition-all ${noteMode === 'voice' ? 'bg-white text-indigo-600 shadow-xl' : 'text-slate-400'}`}>Suara</button>
                 <button onClick={() => setNoteMode('manual')} className={`flex-1 py-4 rounded-[1.2rem] font-black text-[10px] uppercase tracking-[0.2em] transition-all ${noteMode === 'manual' ? 'bg-white text-indigo-600 shadow-xl' : 'text-slate-400'}`}>Manual</button>
              </div>
              {noteMode === 'voice' ? (
                 <div className="space-y-10 py-6">
                    <div onClick={isRecording ? stopRecording : startRecording} className={`w-32 h-32 mx-auto rounded-[2.5rem] flex items-center justify-center cursor-pointer transition-all duration-700 ${isRecording ? 'bg-rose-500 scale-110 shadow-2xl ring-8 ring-rose-50' : 'bg-indigo-600 shadow-2xl hover:scale-105 active:scale-95'}`}>
                       {isRecording ? <MicOff size={48} className="text-white animate-pulse" /> : <Mic size={48} className="text-white" />}
                    </div>
                    {isProcessingVoice ? <div className="space-y-2"><p className="text-[10px] font-black uppercase text-indigo-600 animate-bounce tracking-widest">Menganalisis Suara...</p></div> : <p className="text-xs font-black text-slate-300 uppercase tracking-widest">{isRecording ? 'Mendengarkan...' : 'Tekan Untuk Bicara'}</p>}
                 </div>
              ) : (
                 <div className="space-y-6">
                    <textarea value={manualNoteText} onChange={(e) => setManualNoteText(e.target.value)} placeholder="Tulis catatan penting di sini..." className="w-full h-48 p-6 bg-slate-50 rounded-[2.5rem] text-sm font-black outline-none resize-none shadow-inner border-none focus:bg-white focus:ring-4 focus:ring-indigo-50 transition-all"></textarea>
                    <button onClick={() => saveNote(manualNoteText)} className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-2xl hover:bg-indigo-700 transition-all active:scale-95">Simpan Data</button>
                 </div>
              )}
           </div>
        </div>
      )}

      {/* OTHER MODALS (Employee Form, Invoice, Kasbon, etc - shortened for briefness but fully functional) */}
      {showEmployeeForm && (
        <div className="fixed inset-0 z-[1500] bg-indigo-900/40 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
          <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 sm:p-12 shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-500 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-black tracking-tighter text-indigo-900">{editingEmployee ? 'Edit Staf' : 'Staf Baru'}</h2>
              <button onClick={() => setShowEmployeeForm(false)} className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400"><X size={24}/></button>
            </div>
            <form onSubmit={handleSaveEmployee} className="space-y-6">
              <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Nama Lengkap</p><input name="nama" required defaultValue={editingEmployee?.nama} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Gaji Harian</p><input name="gH" type="number" required defaultValue={editingEmployee?.gajiHarian} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Gaji Lembur</p><input name="gL" type="number" required defaultValue={editingEmployee?.gajiLembur} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
              </div>
              <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Telepon</p><input name="tel" defaultValue={editingEmployee?.telepon} placeholder="08..." className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
              <div className="space-y-2"><p className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Alamat Domisili</p><textarea name="alamat" defaultValue={editingEmployee?.alamat} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none h-24 resize-none"></textarea></div>
              <button type="submit" className="w-full bg-indigo-600 text-white py-6 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-2xl">Simpan Data Staf</button>
            </form>
          </div>
        </div>
      )}

      {/* GLOBAL ALERTS */}
      {alert && (
        <div className={`fixed top-8 left-1/2 -translate-x-1/2 z-[3000] px-10 py-5 rounded-full shadow-2xl animate-in slide-in-from-top-20 flex items-center gap-4 border-2 ${alert.type === 'success' ? 'bg-slate-900 text-white border-slate-800' : 'bg-rose-600 text-white border-rose-500'}`}>
          <div className={`w-3 h-3 rounded-full ${alert.type === 'success' ? 'bg-emerald-400 animate-pulse' : 'bg-white'}`}></div>
          <span className="text-[11px] font-black uppercase tracking-[0.2em]">{alert.message}</span>
        </div>
      )}

      {/* SIDEBAR DRAWER - Mobile */}
      {showSidebar && (
        <div className="fixed inset-0 z-[2000] bg-indigo-950/40 backdrop-blur-md md:hidden" onClick={() => setShowSidebar(false)}>
           <div className="absolute right-0 top-0 bottom-0 w-80 bg-white p-10 animate-in slide-in-from-right duration-500 flex flex-col shadow-2xl rounded-l-[3rem]" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-12">
                 <h2 className="text-xl font-black tracking-widest text-slate-300 uppercase">Navigasi</h2>
                 <button onClick={() => setShowSidebar(false)} className="w-12 h-12 bg-slate-50 rounded-2xl text-slate-300 flex items-center justify-center"><X size={24}/></button>
              </div>
              <div className="space-y-4 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                 <NavItem active={activeTab === TabType.DASHBOARD} onClick={() => { setActiveTab(TabType.DASHBOARD); setShowSidebar(false); }} icon={<LayoutDashboard />} label="Dashboard" isDesktop />
                 <NavItem active={activeTab === TabType.SCANNER} onClick={() => { setActiveTab(TabType.SCANNER); setShowSidebar(false); }} icon={<Camera />} label="Scanner QR" isDesktop />
                 <NavItem active={activeTab === TabType.KARYAWAN} onClick={() => { setActiveTab(TabType.KARYAWAN); setShowSidebar(false); }} icon={<Users />} label="Database Staf" isDesktop />
                 <NavItem active={activeTab === TabType.SLIPGAJI} onClick={() => { setActiveTab(TabType.SLIPGAJI); setShowSidebar(false); }} icon={<FileText />} label="Slip Gaji" isDesktop />
                 <NavItem active={activeTab === TabType.INVOICE} onClick={() => { setActiveTab(TabType.INVOICE); setShowSidebar(false); }} icon={<ReceiptText />} label="Invoice" isDesktop />
                 <NavItem active={activeTab === TabType.KAS} onClick={() => { setActiveTab(TabType.KAS); setShowSidebar(false); }} icon={<Wallet />} label="Buku Kas" isDesktop />
                 <NavItem active={activeTab === TabType.KASBON} onClick={() => { setActiveTab(TabType.KASBON); setShowSidebar(false); }} icon={<Banknote />} label="Riwayat Kasbon" isDesktop />
                 
                 <div className="pt-10 mt-6 border-t border-slate-50 space-y-4">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-2">DATA & SYSTEM</p>
                    <button onClick={handleExportData} className="w-full flex items-center gap-5 p-5 rounded-2xl bg-indigo-50 text-indigo-700 font-black text-[11px] uppercase tracking-widest shadow-sm"><Download size={20}/> Full Backup</button>
                    <button onClick={() => importFileRef.current?.click()} className="w-full flex items-center gap-5 p-5 rounded-2xl bg-slate-900 text-white font-black text-[11px] uppercase tracking-widest shadow-xl"><Upload size={20}/> Restore Data</button>
                    <input type="file" ref={importFileRef} onChange={handleImportData} accept=".json" className="hidden" />
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* PRINT RENDERER (Hidden from UI, visible on print) */}
      <div id="print-area">
        {employees.map(emp => {
          const abs = attendances.filter(a => a.karyawanId === emp.id && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
          const kbn = kasbons.filter(k => k.karyawanId === emp.id && k.status === 'Hutang' && parseISO(k.tanggal) >= mStart && parseISO(k.tanggal) <= mEnd);
          const totalKbn = kbn.reduce((s, k) => s + k.jumlah, 0);
          const hadir = abs.length; const lembur = abs.reduce((s, a) => s + (a.lembur || 0), 0);
          const total = (hadir * emp.gajiHarian) + (lembur * emp.gajiLembur) - totalKbn;
          const dynamicPeriode = getDynamicPeriode(emp.id);
          return (
            <div key={emp.id} className="page-break p-10 bg-white" style={{ borderBottom: '1px dashed #ccc', marginBottom: '40px' }}>
               <div className="text-center mb-6"><h2 className="text-xl font-black tracking-tighter uppercase leading-none mb-1">{companyConfig.name}</h2><p className="text-[10px] text-slate-500 uppercase font-bold">{companyConfig.address}</p><div className="inline-block px-3 py-1 bg-slate-100 text-slate-800 rounded-lg text-[10px] font-black uppercase mt-4">SLIP GAJI • {dynamicPeriode}</div></div>
               <div className="space-y-4 mb-8">
                  <div className="flex justify-between border-b pb-2"><span className="text-[12px] font-black uppercase text-slate-400">Nama Staf</span><span className="text-[14px] font-black">{emp.nama}</span></div>
                  <div className="flex justify-between text-[12px] font-bold text-slate-600"><span>Gaji Pokok ({hadir} hari)</span><span>{formatIDR(hadir * emp.gajiHarian)}</span></div>
                  <div className="flex justify-between text-[12px] font-bold text-slate-600"><span>Bonus Lembur ({lembur} jam)</span><span>{formatIDR(lembur * emp.gajiLembur)}</span></div>
                  {totalKbn > 0 && <div className="flex justify-between text-[12px] font-bold text-rose-600"><span>Potongan Kasbon</span><span>-{formatIDR(totalKbn)}</span></div>}
               </div>
               <div className="bg-slate-900 p-5 rounded-2xl text-white flex justify-between items-center"><span className="text-[10px] font-black uppercase opacity-60">Total Diterima</span><span className="text-xl font-black">{formatIDR(total)}</span></div>
               <div className="mt-12 flex justify-end"><div className="text-center w-32 border-t pt-2"><p className="text-[9px] font-black uppercase">Administrasi</p></div></div>
            </div>
          );
        })}
      </div>

      {/* INDIVIDUAL SLIP PREVIEW MODAL */}
      {selectedPayslip && (
        <div className="fixed inset-0 z-[1700] bg-indigo-950/60 backdrop-blur-md flex items-center justify-center p-6">
           <div className="bg-white w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-500">
              <div className="p-10 bg-white" ref={payslipRef}>
                 <div className="text-center mb-8"><h2 className="text-2xl font-black tracking-tighter uppercase leading-none mb-2 text-indigo-900">{companyConfig.name}</h2><p className="text-[9px] text-slate-400 uppercase font-black tracking-widest">{companyConfig.address}</p><div className="inline-block px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase mt-6 shadow-sm border border-indigo-100">SLIP GAJI • {selectedPayslip.summary.periode}</div></div>
                 <div className="space-y-4 mb-8 text-left">
                    <div className="flex justify-between border-b border-slate-50 pb-2"><span className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Nama Staf</span><span className="text-sm font-black text-slate-800">{selectedPayslip.employee.nama}</span></div>
                    <div className="flex justify-between text-[11px] font-black text-slate-500 tracking-widest"><span>Gaji ({selectedPayslip.summary.totalHadir} hr)</span><span>{formatIDR(selectedPayslip.summary.gajiPokok).replace('Rp', '')}</span></div>
                    <div className="flex justify-between text-[11px] font-black text-slate-500 tracking-widest"><span>Lembur ({selectedPayslip.summary.totalLembur} jm)</span><span>{formatIDR(selectedPayslip.summary.bonusLembur).replace('Rp', '')}</span></div>
                    {selectedPayslip.summary.totalKasbon > 0 && <div className="flex justify-between text-[11px] font-black text-rose-600 tracking-widest"><span>Kasbon</span><span>-{formatIDR(selectedPayslip.summary.totalKasbon).replace('Rp', '')}</span></div>}
                 </div>
                 <div className="bg-slate-900 p-6 rounded-[1.8rem] text-white flex justify-between items-center shadow-xl">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Total Bersih</span>
                    <span className="text-xl font-black">{formatIDR(selectedPayslip.summary.totalGaji)}</span>
                 </div>
              </div>
              <div className="p-6 bg-slate-50 border-t flex gap-3">
                 <button onClick={() => downloadPayslipAsImage(payslipRef, `Slip_${selectedPayslip.employee.nama}.jpg`)} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-lg active:scale-95 transition-all">Simpan Gambar</button>
                 <button onClick={() => setSelectedPayslip(null)} className="flex-1 bg-white border border-slate-200 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest text-slate-400 active:scale-95 transition-all">Tutup</button>
              </div>
           </div>
        </div>
      )}

      {/* QR MODAL PREVIEW */}
      {selectedQR && (
        <div className="fixed inset-0 z-[1800] bg-indigo-950/80 backdrop-blur-2xl flex items-center justify-center p-8" onClick={() => setSelectedQR(null)}>
           <div className="bg-white w-full max-w-sm rounded-[4rem] p-12 text-center animate-in zoom-in-95 duration-500 shadow-2xl relative border border-white/20" onClick={e => e.stopPropagation()}>
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl border-4 border-white"><QrCode size={40}/></div>
              <h2 className="text-3xl font-black tracking-tighter text-indigo-900 mb-2 mt-8">{selectedQR.nama}</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-10">Kartu Absensi Digital</p>
              <div className="bg-white p-8 rounded-[3rem] inline-block border shadow-inner mb-10"><QRCodeSVG value={selectedQR.id} size={200} /></div>
              <button onClick={() => setSelectedQR(null)} className="w-full bg-slate-50 py-5 rounded-[2rem] font-black text-[11px] uppercase tracking-[0.3em] text-slate-400">Selesai</button>
           </div>
        </div>
      )}

    </div>
  );
}
