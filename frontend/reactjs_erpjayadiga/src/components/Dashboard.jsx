import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TrendingUp, 
  TrendingDown,
  FileText,
  Clock,
  ArrowRight,
  Wallet,
  ShoppingCart,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [data, setData] = useState({
    projects: [],
    employees: [],
    incomes: [],
    invoices: [],
    expenses: [],
    attendances: [],
    purchaseOrders: []
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem("token");
        const config = { headers: { Authorization: `Bearer ${token}` } };

        const urls = [
          axios.get(import.meta.env.VITE_API_URL + "/projects", config).catch(() => ({ data: { data: [] } })),
          axios.get(import.meta.env.VITE_API_URL + "/employees", config).catch(() => ({ data: { data: [] } })),
          axios.get(import.meta.env.VITE_API_URL + "/incomes", config).catch(() => ({ data: { data: [] } })),
          axios.get(import.meta.env.VITE_API_URL + "/invoices", config).catch(() => ({ data: { data: [] } })),
          axios.get(import.meta.env.VITE_API_URL + "/expenses", config).catch(() => ({ data: { data: [] } })),
          axios.get(import.meta.env.VITE_API_URL + "/attendances", config).catch(() => ({ data: { data: [] } })),
          axios.get(import.meta.env.VITE_API_URL + "/purchase-orders", config).catch(() => ({ data: { data: [] } }))
        ];

        const [resProjects, resEmployees, resIncomes, resInvoices, resExpenses, resAttendances, resPurchaseOrders] = await Promise.all(urls);

        setData({
          projects: resProjects.data.data || [],
          employees: resEmployees.data.data || [],
          incomes: resIncomes.data.data || [],
          invoices: resInvoices.data.data || [],
          expenses: resExpenses.data.data || [],
          attendances: resAttendances.data.data || [],
          purchaseOrders: resPurchaseOrders.data.data || [],
        });
      } catch (error) {
        console.error("Gagal memuat data dashboard:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(number || 0);
  };
  
  const formatCompact = (num) => {
    if (num >= 1000000) return 'Rp ' + (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return 'Rp ' + (num / 1000).toFixed(1) + 'K';
    return 'Rp ' + num.toString();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-[#1A3263]/20 border-t-[#1A3263] rounded-full animate-spin mx-auto"></div>
          <p className="text-[#1A3263] font-bold uppercase text-sm animate-pulse">Menyelaraskan Data...</p>
        </div>
      </div>
    );
  }

  // --- Calculations ---
  
  // --- Helper Date ---
  const getLocalDateString = (d = new Date()) => {
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split('T')[0];
  };
  const todayStr = getLocalDateString();
  const today = new Date();

  // 1. KEUANGAN (HARI INI)
  const todayIncomes = data.incomes.filter(inc => inc.income_date === todayStr);
  const totalIncomeToday = todayIncomes.reduce((sum, item) => sum + Number(item.income_amount), 0);
  
  const todayExpenses = data.expenses.filter(exp => exp.expense_date === todayStr);
  const totalExpenseToday = todayExpenses.reduce((sum, item) => sum + Number(item.expense_amount), 0);

  const profitToday = totalIncomeToday - totalExpenseToday;

  // Analisis Arus Kas (7 Hari Terakhir)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = getLocalDateString(d);
    
    const label = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(d);
    
    const dailyIncome = data.incomes
      .filter(inc => inc.income_date === dateStr)
      .reduce((sum, item) => sum + Number(item.income_amount), 0);
      
    const dailyExpense = data.expenses
      .filter(exp => exp.expense_date === dateStr)
      .reduce((sum, item) => sum + Number(item.expense_amount), 0);
      
    last7Days.push({
      name: label,
      Pemasukan: dailyIncome,
      Pengeluaran: dailyExpense
    });
  }
  const financeChartData = last7Days;

  // 2. INVOICE 
  const totalInvoices = data.invoices.length;
  const pendingInvoices = data.invoices.filter(inv => inv.status?.toLowerCase() !== 'paid' && inv.status?.toLowerCase() !== 'lunas');
  const paidInvoices = totalInvoices - pendingInvoices.length;

  const invoicePieData = [
    { name: 'Lunas', value: totalInvoices === 0 ? 0 : paidInvoices, fill: '#1A3263' }, // Dark Blue
    { name: 'Pending', value: totalInvoices === 0 ? 0 : pendingInvoices.length, fill: '#93c5fd' }, // Light Blue
  ];

  // 3. PURCHASE ORDER (Real Data)
  const totalPO = data.purchaseOrders.length;
  const completedPO = data.purchaseOrders.filter(po => (po.status || '').toLowerCase() === 'lunas').length;
  const pendingPO = totalPO - completedPO;
  const poPieData = [
    { name: 'Selesai', value: totalPO === 0 ? 0 : completedPO, fill: '#2563eb' }, // Blue 600
    { name: 'Proses', value: totalPO === 0 ? 0 : pendingPO, fill: '#dbeafe' }, // Blue 100
  ];

  // 4. ABSENSI (Karyawan)
  const todaysAttendance = data.attendances.filter(att => att.attendance_date === todayStr);
  
  // Create a list of all employees and their status today
  const attendanceList = data.employees.map(emp => {
    const record = todaysAttendance.find(att => parseInt(att.employee_id) === emp.id);
    let status = 'Belum Absen';
    if(record) {
      status = record.status;
    }
    return {
      name: emp.name,
      status: status
    };
  });

  return (
    <div className="bg-[#f8fafc] -m-6 p-6 min-h-screen animate-in fade-in duration-700 font-sans text-slate-800">
      
      {/* HEADER */}
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold text-[#1A3263] tracking-tight mb-2">Dashboard Utama</h1>
          <p className="text-slate-500 font-medium">Selamat datang kembali di sistem ERP PT Jaya Diga Innovation</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-xl text-blue-700 border border-blue-100 shadow-sm shrink-0">
          <Clock size={16} className="animate-pulse" />
          <span className="text-sm font-bold">Data per Hari Ini: {new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date())}</span>
        </div>
      </div>

      {/* TOP ROW: Buku Keuangan & Analisis Arus Kas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        
        {/* MODULE 1: BUKU KEUANGAN (Span 1) */}
        <div className="bg-white rounded-3xl p-6 border border-blue-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-50 text-[#1A3263] rounded-xl group-hover:bg-[#1A3263] group-hover:text-white transition-colors">
                  <Wallet size={24} />
                </div>
                <h2 className="text-lg font-bold text-[#1A3263]">Buku Keuangan</h2>
              </div>
              <Link to="/keuangan" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">Rincian <ArrowRight size={12}/></Link>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Pemasukan (Hari Ini)</p>
                <div className="flex items-center gap-2 text-blue-600">
                  <TrendingUp size={18} />
                  <h3 className="text-xl font-bold">{formatRupiah(totalIncomeToday)}</h3>
                </div>
              </div>
              <div className="w-full h-px bg-blue-50"></div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Pengeluaran (Hari Ini)</p>
                <div className="flex items-center gap-2 text-slate-600">
                  <TrendingDown size={18} />
                  <h3 className="text-xl font-bold">{formatRupiah(totalExpenseToday)}</h3>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t border-blue-50">
             <div className="flex justify-between items-center">
               <span className="text-xs font-bold text-slate-500">Net Profit (Hari Ini):</span>
               <span className={`text-sm font-black px-3 py-1 rounded-full ${profitToday >= 0 ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-600'}`}>
                 {formatRupiah(profitToday)}
               </span>
             </div>
          </div>
        </div>

        {/* ANALISIS ARUS KAS (Span 2) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-blue-100 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#1A3263]">Analisis Arus Kas</h2>
              <p className="text-sm font-medium text-slate-400">Pemasukan vs Pengeluaran (7 Hari Terakhir)</p>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-[#1A3263]"></div>
                <span className="text-xs font-bold text-slate-500">Pemasukan</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-[#93c5fd]"></div>
                <span className="text-xs font-bold text-slate-500">Pengeluaran</span>
              </div>
            </div>
          </div>

          <div className="h-48 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeChartData} margin={{ top: 10, right: 10, left: 25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} dy={10} />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 'bold' }} 
                  width={75}
                  tickFormatter={(val) => {
                    if (val >= 1000000) return `Rp ${val / 1000000} Jt`;
                    if (val >= 1000) return `Rp ${val / 1000} Rb`;
                    return `Rp ${val}`;
                  }} 
                />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => formatRupiah(value)}
                />
                <Bar dataKey="Pemasukan" barSize={30} fill="#1A3263" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Pengeluaran" barSize={30} fill="#93c5fd" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* BOTTOM ROW: Invoice, PO, Absensi */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* MODULE 2: INVOICE */}
        <div className="bg-white rounded-3xl p-6 border border-blue-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-50 text-[#1A3263] rounded-xl group-hover:bg-[#1A3263] group-hover:text-white transition-colors">
                  <FileText size={24} />
                </div>
                <h2 className="text-lg font-bold text-[#1A3263]">Data Invoice</h2>
              </div>
              <Link to="/invoice" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">Kelola <ArrowRight size={12}/></Link>
            </div>
            
            <div className="flex flex-col items-center gap-6">
              <div className="h-32 w-32 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={invoicePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={50}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {invoicePieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-black text-xl text-[#1A3263]">{totalInvoices}</span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Total</span>
                </div>
              </div>
              
              <div className="w-full space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#93c5fd]"></div> Pending</span>
                    <span className="text-sm font-black text-[#1A3263]">{pendingInvoices.length}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-[#93c5fd] h-1.5 rounded-full" style={{ width: `${(pendingInvoices.length / (totalInvoices || 1)) * 100}%` }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#1A3263]"></div> Lunas</span>
                    <span className="text-sm font-black text-[#1A3263]">{paidInvoices}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-[#1A3263] h-1.5 rounded-full" style={{ width: `${(paidInvoices / (totalInvoices || 1)) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MODULE 3: PURCHASE ORDER */}
        <div className="bg-white rounded-3xl p-6 border border-blue-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-50 text-[#1A3263] rounded-xl group-hover:bg-[#1A3263] group-hover:text-white transition-colors">
                  <ShoppingCart size={24} />
                </div>
                <h2 className="text-lg font-bold text-[#1A3263]">Purchase Order</h2>
              </div>
              <Link to="/purchase-order" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">Kelola <ArrowRight size={12}/></Link>
            </div>
            
            <div className="flex flex-col items-center gap-6">
              <div className="h-32 w-32 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={poPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={50}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {poPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-black text-xl text-[#1A3263]">{totalPO}</span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Total</span>
                </div>
              </div>
              
              <div className="w-full space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#dbeafe]"></div> Sedang Proses</span>
                    <span className="text-sm font-black text-[#1A3263]">{pendingPO}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-[#dbeafe] h-1.5 rounded-full" style={{ width: `${totalPO === 0 ? 0 : (pendingPO / totalPO) * 100}%` }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#2563eb]"></div> Selesai</span>
                    <span className="text-sm font-black text-[#1A3263]">{completedPO}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="bg-[#2563eb] h-1.5 rounded-full" style={{ width: `${totalPO === 0 ? 0 : (completedPO / totalPO) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MODULE 4: ABSENSI (Employee List) */}
        <div className="bg-white rounded-3xl p-6 border border-blue-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col h-full max-h-[420px]">
          <div className="flex justify-between items-center mb-6 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-50 text-[#1A3263] rounded-xl group-hover:bg-[#1A3263] group-hover:text-white transition-colors">
                <Clock size={24} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1A3263]">Absensi</h2>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Hari Ini</p>
              </div>
            </div>
            <Link to="/absensi" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">Detail <ArrowRight size={12}/></Link>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {attendanceList.length > 0 ? (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white shadow-sm z-10">
                  <tr>
                    <th className="py-2.5 px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">Nama</th>
                    <th className="py-2.5 px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 text-right">Status Kehadiran</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceList.map((emp, idx) => (
                    <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-3 text-sm font-bold text-slate-700 truncate max-w-[120px]" title={emp.name}>
                        {emp.name}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {emp.status?.toLowerCase() === 'hadir' && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-50 text-green-600 rounded-md">
                            <CheckCircle size={12} /> <span className="text-[10px] font-bold uppercase">Hadir</span>
                          </div>
                        )}
                        {(emp.status?.toLowerCase() === 'izin' || emp.status?.toLowerCase() === 'sakit') && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-50 text-orange-600 rounded-md">
                            <AlertCircle size={12} /> <span className="text-[10px] font-bold uppercase">{emp.status}</span>
                          </div>
                        )}
                        {(emp.status === 'Belum Absen' || emp.status?.toLowerCase() === 'alpa') && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 text-red-600 rounded-md">
                            <XCircle size={12} /> <span className="text-[10px] font-bold uppercase">Alpa</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Users size={32} className="mb-2 opacity-20" />
                <p className="text-xs font-medium">Belum ada data karyawan</p>
              </div>
            )}
          </div>
        </div>

      </div>
      
      {/* Custom Scrollbar CSS */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}} />

    </div>
  );
};

export default Dashboard;