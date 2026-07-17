import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Plus, X, Clock } from 'lucide-react';
import Absensi from '../components/Absensi';
import Swal from 'sweetalert2';

const AbsensiPage = () => {
  const [dataAbsensi, setDataAbsensi] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    employee_id: "",
    status: "Hadir",
    // Keep these around to show existing data during edit
    attendance_date: "", 
    time_in: "",
    time_out: ""
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const [resAttendances, resEmployees] = await Promise.all([
        axios.get(import.meta.env.VITE_API_URL + "/attendances", config).catch(() => ({ data: { data: [] } })),
        axios.get(import.meta.env.VITE_API_URL + "/employees", config).catch(() => ({ data: { data: [] } }))
      ]);

      const employeesData = resEmployees.data.data || [];
      setEmployees(employeesData);

      const attendancesData = (resAttendances.data.data || []).map(item => {
        const emp = employeesData.find(e => e.id === parseInt(item.employee_id));
        
        let timeInFormatted = item.time_in ? item.time_in.substring(0, 5) : '--:--';
        if (item.time_in && item.time_in.length > 8) {
           const dateObj = new Date(item.time_in);
           timeInFormatted = dateObj.toTimeString().substring(0,5);
        }

        return {
          id: item.id,
          employee_id: item.employee_id,
          attendance_date: item.attendance_date,
          time_in: item.time_in,
          time_out: item.time_out,
          status: item.status,
          nama: emp ? emp.name : 'Unknown',
          divisi: emp ? emp.department : 'Unknown',
          masuk: timeInFormatted
        };
      });

      setDataAbsensi(attendancesData);
    } catch (error) {
      console.error("Gagal mengambil data absensi", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleOpenAdd = () => {
    setFormData({
      employee_id: "",
      status: "Hadir",
      attendance_date: "",
      time_in: "",
      time_out: ""
    });
    setIsEditMode(false);
    setEditId(null);
    setIsModalOpen(true);
  };

  const extractTime = (timeStr) => {
     if(!timeStr) return "";
     if(timeStr.length > 8) {
       const d = new Date(timeStr);
       return d.toTimeString().substring(0,5);
     }
     return timeStr.substring(0,5);
  };

  const handleOpenEdit = (item) => {
    setFormData({
      employee_id: item.employee_id || "",
      attendance_date: item.attendance_date || "",
      time_in: extractTime(item.time_in),
      time_out: extractTime(item.time_out),
      status: item.status || "Hadir"
    });
    setIsEditMode(true);
    setEditId(item.id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "Hapus Absensi?",
      text: "Data absensi ini akan dihapus permanen.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const token = localStorage.getItem("token");
          await axios.delete(`${import.meta.env.VITE_API_URL}/attendances/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          Swal.fire({
            icon: "success", title: "Terhapus!", text: "Data absensi berhasil dihapus.", timer: 2000, showConfirmButton: false
          });
          fetchData();
        } catch (error) {
          Swal.fire({ icon: "error", title: "Gagal", text: "Terjadi kesalahan saat menghapus data." });
        }
      }
    });
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    // Adjust for local timezone offset manually if needed, or use string manipulation
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    return {
      dateOnly: `${year}-${month}-${day}`,
      timeOnly: `${hours}:${minutes}:${seconds}`,
      fullDatetime: `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    };
  };

  // Clock In Action (Create)
  const handleClockIn = async (e) => {
    e.preventDefault();
    if(!formData.employee_id) {
        Swal.fire({ icon: "warning", title: "Peringatan", text: "Silakan pilih karyawan terlebih dahulu." });
        return;
    }
    
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const { dateOnly, fullDatetime } = getCurrentDateTime();
      
      const payload = {
        employee_id: formData.employee_id,
        attendance_date: dateOnly,
        status: formData.status,
        time_in: fullDatetime,
        time_out: fullDatetime, // Set same as time_in to bypass backend 'required' and 'after_or_equal' rule
      };

      await axios.post(`${import.meta.env.VITE_API_URL}/attendances`, payload, config);
      Swal.fire({ icon: "success", title: "Berhasil Absen Datang!", text: `Jam masuk tercatat: ${fullDatetime}`, timer: 2500, showConfirmButton: false });
      
      handleCloseModal();
      fetchData();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal Absen Datang",
        text: error.response?.data?.message || "Terjadi kesalahan server.",
        confirmButtonColor: "#1A3263",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Clock Out Action (Update)
  const handleClockOut = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const { fullDatetime } = getCurrentDateTime();
      
      // We must send all fields back for a PUT request
      const payload = {
        employee_id: formData.employee_id,
        attendance_date: formData.attendance_date,
        status: formData.status,
        // The original time_in needs to be reconstructed in a valid date format
        time_in: `${formData.attendance_date} ${formData.time_in}:00`, 
        time_out: fullDatetime,
      };

      await axios.put(`${import.meta.env.VITE_API_URL}/attendances/${editId}`, payload, config);
      Swal.fire({ icon: "success", title: "Berhasil Absen Keluar!", text: `Jam keluar tercatat: ${fullDatetime}`, timer: 2500, showConfirmButton: false });
      
      handleCloseModal();
      fetchData();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal Absen Keluar",
        text: error.response?.data?.message || "Terjadi kesalahan server.",
        confirmButtonColor: "#1A3263",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Manual Update Action (Edit)
  const handleUpdateManual = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const payload = {
        employee_id: formData.employee_id,
        attendance_date: formData.attendance_date,
        status: formData.status,
        time_in: `${formData.attendance_date} ${formData.time_in}:00`, 
        time_out: `${formData.attendance_date} ${formData.time_out}:00`,
      };

      await axios.put(`${import.meta.env.VITE_API_URL}/attendances/${editId}`, payload, config);
      Swal.fire({ icon: "success", title: "Data Diperbarui!", timer: 2000, showConfirmButton: false });
      
      handleCloseModal();
      fetchData();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal Update",
        text: error.response?.data?.message || "Terjadi kesalahan server.",
        confirmButtonColor: "#1A3263",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A3263]">Absensi Karyawan</h1>
          <p className="text-gray-500">PT Jaya Diga Innovation</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-[#1A3263] text-white px-6 py-2.5 rounded-xl font-bold hover:bg-[#25468a] transition shadow-lg shadow-blue-900/20 cursor-pointer"
          >
            <Clock size={20} /> Catat Kehadiran
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input 
          type="text" 
          placeholder="Cari karyawan..." 
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#1A3263]"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-gray-500 font-medium">Memuat data absensi...</div>
      ) : (
        <Absensi data={dataAbsensi} onEdit={handleOpenEdit} onDelete={handleDelete} />
      )}

      {/* Modal Absensi Otomatis */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden my-auto">
            <div className="bg-[#1A3263] px-6 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Clock size={20} />
                {isEditMode ? "Panel Absen Keluar / Edit" : "Panel Absen Datang"}
              </h3>
              <button onClick={handleCloseModal} className="text-blue-200 hover:text-white transition cursor-pointer">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {!isEditMode && (
                <div className="bg-blue-50 border border-blue-100 text-blue-700 p-3 rounded-lg text-sm mb-2 flex gap-3 items-center">
                   <Clock className="shrink-0" size={18} />
                   <span>Waktu kehadiran dan tanggal hari ini akan otomatis terekam oleh sistem saat tombol ditekan.</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Karyawan</label>
                <select
                  name="employee_id"
                  value={formData.employee_id}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1A3263] outline-none bg-white"
                  disabled={isEditMode} // Prevent changing employee on edit/clock out
                >
                  <option value="" disabled>-- Pilih Karyawan --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.name}</option>
                  ))}
                </select>
              </div>

              {isEditMode && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tanggal Tercatat (Otomatis)</label>
                    <input
                      type="date"
                      value={formData.attendance_date}
                      className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed"
                      disabled
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Jam Masuk</label>
                      <input
                        type="time"
                        value={formData.time_in}
                        className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed"
                        disabled
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Jam Keluar Terakhir</label>
                      <input
                        type="time"
                        value={formData.time_out}
                        className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed"
                        disabled
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Status Kehadiran</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1A3263] outline-none bg-white"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Izin">Izin</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Alpa">Alpa</option>
                </select>
              </div>

              <div className="pt-4 flex flex-col gap-3 border-t border-gray-100">
                {!isEditMode ? (
                  // Create Mode (Clock In)
                  <button 
                    type="button" 
                    onClick={handleClockIn}
                    disabled={isSubmitting || !formData.employee_id} 
                    className="w-full px-5 py-3.5 text-white font-bold bg-green-600 hover:bg-green-700 rounded-xl transition disabled:opacity-50 cursor-pointer shadow-lg shadow-green-600/30 text-lg"
                  >
                    {isSubmitting ? "Memproses..." : "👉 Absen Datang Sekarang"}
                  </button>
                ) : (
                  // Edit Mode (Clock Out or Status Update)
                  <div className="grid grid-cols-2 gap-3">
                     <button 
                      type="button" 
                      onClick={handleClockOut}
                      disabled={isSubmitting} 
                      className="w-full px-5 py-3 text-white font-bold bg-orange-500 hover:bg-orange-600 rounded-xl transition disabled:opacity-50 cursor-pointer shadow-md shadow-orange-500/30"
                    >
                      {isSubmitting ? "..." : "👋 Absen Keluar (Pulang)"}
                    </button>
                    <button 
                      type="button" 
                      onClick={handleUpdateManual}
                      disabled={isSubmitting} 
                      className="w-full px-5 py-3 text-white font-bold bg-[#1A3263] hover:bg-[#122345] rounded-xl transition disabled:opacity-50 cursor-pointer shadow-md"
                    >
                      {isSubmitting ? "..." : "Simpan Status / Edit"}
                    </button>
                  </div>
                )}
                
                <button type="button" onClick={handleCloseModal} className="w-full px-5 py-2.5 text-gray-500 font-bold bg-transparent hover:bg-gray-50 rounded-lg transition cursor-pointer mt-1 border border-gray-200">
                  Batalkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AbsensiPage;