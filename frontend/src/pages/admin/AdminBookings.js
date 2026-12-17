import React, { useState, useEffect, useRef } from 'react';
import { AdminSidebarNav } from './AdminDashboard';
import axiosInstance from '../../api/axios';
import toast from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/exportUtils';
import { formatINR, formatIndianDate } from '../../utils/localization';

const S = {
  page: { minHeight: '100vh', maxWidth: '100%', overflowX: 'hidden', background: '#1d130e', display: 'flex', fontFamily: "'Inter', sans-serif", color: '#fff' },
  content: { flex: 1, minWidth: 0, padding: '1.5rem', overflowX: 'hidden' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' },
  h1: { fontSize: '1.65rem', fontWeight: '800', fontFamily: "'Playfair Display', serif", color: '#F1D592', margin: 0 },
  kpiCard: (accentBg, accentBorder) => ({
    background: accentBg || 'rgba(251,246,238,0.04)',
    border: `1px solid ${accentBorder || 'rgba(241,213,146,0.16)'}`,
    borderRadius: '14px',
    padding: '14px 16px',
  }),
  filterBox: {
    background: 'rgba(251,246,238,0.035)',
    border: '1px solid rgba(241,213,146,0.16)',
    borderRadius: '16px',
    padding: '14px',
    marginBottom: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  input: {
    width: '100%',
    padding: '0.58rem 0.85rem',
    background: 'rgba(251,246,238,0.06)',
    border: '1px solid rgba(251,246,238,0.14)',
    borderRadius: '10px',
    color: '#fff',
    fontSize: '0.82rem',
    outline: 'none',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '0.58rem 0.85rem',
    background: '#291c14',
    border: '1px solid rgba(251,246,238,0.14)',
    borderRadius: '10px',
    color: '#fff',
    fontSize: '0.82rem',
    outline: 'none',
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  exportBtn: {
    padding: '0.55rem 0.95rem',
    borderRadius: '10px',
    border: '1px solid rgba(241,213,146,0.3)',
    background: 'rgba(251,246,238,0.06)',
    color: '#F1D592',
    fontWeight: '600',
    fontSize: '0.8rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s',
  },
  createBtn: {
    padding: '0.58rem 1.15rem',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #A87A51, #754B2E)',
    color: '#fff',
    fontWeight: '700',
    fontSize: '0.82rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    boxShadow: '0 4px 14px rgba(168,122,81,0.35)',
  },
  th: {
    textAlign: 'left',
    padding: '0.78rem 0.6rem',
    color: 'rgba(251,246,238,0.5)',
    fontSize: '0.7rem',
    fontWeight: '700',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    borderBottom: '1px solid rgba(241,213,146,0.14)',
    whiteSpace: 'normal',
    lineHeight: 1.25,
  },
  td: {
    padding: '0.8rem 0.6rem',
    borderBottom: '1px solid rgba(251,246,238,0.06)',
    fontSize: '0.82rem',
    verticalAlign: 'middle',
    overflowWrap: 'break-word',
  },
  actionBtn: (color) => ({
    padding: '0.35rem 0.65rem',
    borderRadius: '8px',
    border: `1px solid ${color}35`,
    cursor: 'pointer',
    fontSize: '0.74rem',
    fontWeight: '700',
    background: `${color}18`,
    color,
    marginLeft: '0.35rem',
    whiteSpace: 'nowrap',
  }),
  mh1: {
    fontSize: '1.25rem',
    fontWeight: '700',
    marginBottom: '1.1rem',
    color: '#F1D592',
    fontFamily: "'Playfair Display', serif",
  },
  label: { display: 'block', color: 'rgba(251,246,238,0.75)', fontSize: '0.78rem', marginBottom: '0.35rem', fontWeight: '600' },
  minput: {
    width: '100%',
    padding: '0.62rem 0.85rem',
    background: 'rgba(251,246,238,0.07)',
    border: '1px solid rgba(251,246,238,0.16)',
    borderRadius: '8px',
    color: '#fff',
    fontSize: '0.85rem',
    boxSizing: 'border-box',
    marginBottom: '0.85rem',
    outline: 'none',
  },
  mselect: {
    width: '100%',
    padding: '0.62rem 0.85rem',
    background: '#3A261A',
    border: '1px solid rgba(251,246,238,0.16)',
    borderRadius: '8px',
    color: '#fff',
    fontSize: '0.85rem',
    boxSizing: 'border-box',
    marginBottom: '0.85rem',
    outline: 'none',
  },
  row2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' },
  mBtns: { display: 'flex', gap: '0.75rem', marginTop: '1.1rem', justifyContent: 'flex-end' },
  saveBtn: {
    padding: '0.68rem 1.4rem',
    background: 'linear-gradient(135deg, #A87A51, #754B2E)',
    border: 'none',
    borderRadius: '9px',
    color: '#fff',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
  cancelBtn: {
    padding: '0.68rem 1.3rem',
    background: 'rgba(251,246,238,0.08)',
    border: '1px solid rgba(251,246,238,0.16)',
    borderRadius: '9px',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
};

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM',
];

const statusColors = { pending: '#F59E0B', confirmed: '#10B981', completed: '#A87A51', cancelled: '#EF4444' };
const paymentColors = { unpaid: '#9CA3AF', advance_paid: '#F59E0B', fully_paid: '#10B981' };

function Badge({ s, colorMap }) {
  const c = colorMap[s] || '#888';
  return (
    <span
      style={{
        padding: '0.22rem 0.65rem',
        borderRadius: '999px',
        fontSize: '0.68rem',
        fontWeight: '700',
        background: `${c}22`,
        border: `1px solid ${c}45`,
        color: c,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        display: 'inline-block',
      }}
    >
      {(s || '').replace('_', ' ')}
    </span>
  );
}

function getTodayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isSameDay(dateVal, ymd) {
  if (!dateVal || !ymd) return false;
  const dt = new Date(dateVal);
  if (isNaN(dt.getTime())) return false;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}` === ymd;
}

function buildWhatsAppHref(phone, customerName, b) {
  const digits = (phone || '').replace(/[^\d]/g, '');
  const waNumber = digits.length === 10 ? `91${digits}` : digits;
  const reminderText = encodeURIComponent(
    `Hello ${customerName}! ✨ Friendly reminder of your appointment at *BakeUrCurls Salon*:\n\n✂️ *Service:* ${b.service?.name || 'Hair Service'}\n🕒 *Time:* ${b.timeSlot}\n📅 *Date:* ${formatIndianDate(b.date, { format: 'medium' })}\n👤 *Stylist:* ${b.staff?.name || 'Assigned Stylist'}\n🔖 *Booking ID:* #${b.bookingId}\n\nWe look forward to seeing your gorgeous curls! 🌀💫`
  );
  return `https://wa.me/${waNumber}?text=${reminderText}`;
}

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'today' | 'pending' | 'confirmed' | 'completed' | 'cancelled'
  const [search, setSearch] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [staffFilter, setStaffFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [viewMode, setViewMode] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 960 ? 'cards' : 'table'));
  const [activeRowId, setActiveRowId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  // Aux state
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [customers, setCustomers] = useState([]);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);

  const createDialogRef = useRef(null);
  const editDialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  // Create Form State
  const initialCreateForm = {
    customerType: 'new',
    customerId: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    serviceId: '',
    staffId: '',
    date: getTodayYMD(),
    timeSlot: '10:00 AM',
    totalAmount: '',
    advanceAmount: '0',
    paymentStatus: 'unpaid',
    status: 'confirmed',
    notes: '',
  };
  const [createForm, setCreateForm] = useState(initialCreateForm);

  // Edit Form State
  const [editForm, setEditForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    serviceId: '',
    staffId: '',
    date: '',
    timeSlot: '',
    totalAmount: '',
    advanceAmount: '',
    paymentStatus: 'unpaid',
    status: 'pending',
    notes: '',
  });

  useEffect(() => {
    fetchBookings();
    loadAuxData();
  }, []);

  // Sync native <dialog> showModal / close for Create Modal
  useEffect(() => {
    const dlg = createDialogRef.current;
    if (!dlg) return;
    if (showCreateModal && !dlg.open) {
      dlg.showModal();
    } else if (!showCreateModal && dlg.open) {
      dlg.close();
    }
  }, [showCreateModal]);

  // Sync native <dialog> showModal / close for Edit Modal
  useEffect(() => {
    const dlg = editDialogRef.current;
    if (!dlg) return;
    if (editingBooking && !dlg.open) {
      dlg.showModal();
    } else if (!editingBooking && dlg.open) {
      dlg.close();
    }
  }, [editingBooking]);

  // Escape key closes Inspector Drawer
  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const loadAuxData = async () => {
    try {
      const [svcRes, staffRes, custRes] = await Promise.allSettled([
        axiosInstance.get('/services'),
        axiosInstance.get('/staff'),
        axiosInstance.get('/customers'),
      ]);
      if (svcRes.status === 'fulfilled') {
        const list = Array.isArray(svcRes.value.data?.services)
          ? svcRes.value.data.services
          : (Array.isArray(svcRes.value.data?.data) ? svcRes.value.data.data : (Array.isArray(svcRes.value.data) ? svcRes.value.data : []));
        setServices(list);
      }
      if (staffRes.status === 'fulfilled') {
        const list = Array.isArray(staffRes.value.data?.staff)
          ? staffRes.value.data.staff
          : (Array.isArray(staffRes.value.data?.data) ? staffRes.value.data.data : (Array.isArray(staffRes.value.data) ? staffRes.value.data : []));
        setStaffList(list);
      }
      if (custRes.status === 'fulfilled') {
        const list = Array.isArray(custRes.value.data?.customers)
          ? custRes.value.data.customers
          : (Array.isArray(custRes.value.data?.data) ? custRes.value.data.data : []);
        setCustomers(list);
      }
    } catch {
      // aux data load non-fatal
    }
  };

  const todayYMD = getTodayYMD();

  useEffect(() => {
    let f = bookings;
    if (filter === 'today') {
      f = f.filter((b) => isSameDay(b.date, todayYMD));
    } else if (filter !== 'all') {
      f = f.filter((b) => b.status === filter);
    }

    if (search) {
      const q = search.toLowerCase();
      f = f.filter(
        (b) =>
          (b.bookingId || '').toLowerCase().includes(q) ||
          (b.customer?.name || b.guestInfo?.name || '').toLowerCase().includes(q) ||
          (b.customer?.email || b.guestInfo?.email || '').toLowerCase().includes(q) ||
          (b.customer?.phone || b.guestInfo?.phone || '').includes(q)
      );
    }

    if (phoneSearch) {
      const digits = phoneSearch.replace(/\D/g, '');
      f = f.filter((b) => {
        const phone = (b.customer?.phone || b.guestInfo?.phone || '').replace(/\D/g, '');
        return phone.includes(digits);
      });
    }

    if (staffFilter !== 'all') {
      f = f.filter((b) => (b.staff?._id || b.staff) === staffFilter);
    }

    if (dateFilter) {
      f = f.filter((b) => isSameDay(b.date, dateFilter));
    }

    setFiltered(f);
  }, [bookings, filter, search, phoneSearch, staffFilter, dateFilter, todayYMD]);

  const fetchBookings = async () => {
    try {
      const res = await axiosInstance.get('/bookings');
      setBookings(Array.isArray(res.data?.data) ? res.data.data : (Array.isArray(res.data?.bookings) ? res.data.bookings : []));
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axiosInstance.put(`/bookings/${id}/status`, { status });
      toast.success(`Booking ${status}`);
      setSelected(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  // --- Create Booking Handlers ---
  const handleServiceSelectInCreate = (serviceId) => {
    const s = services.find((item) => item._id === serviceId);
    setCreateForm((prev) => ({
      ...prev,
      serviceId,
      totalAmount: s ? s.price : prev.totalAmount,
      advanceAmount: s ? Math.round(s.price * 0.3) : prev.advanceAmount,
    }));
  };

  const handleCustomerSelectInCreate = (customerId) => {
    const c = customers.find((item) => item._id === customerId);
    if (c) {
      setCreateForm((prev) => ({
        ...prev,
        customerId,
        customerName: c.name || '',
        customerPhone: c.phone || '',
        customerEmail: c.email || '',
      }));
    }
  };

  const handleCreateBookingSubmit = async (e) => {
    e.preventDefault();
    if (createForm.customerType === 'new' && !createForm.customerName.trim()) {
      return toast.error('Please enter customer name');
    }
    if (createForm.customerType === 'existing' && !createForm.customerId) {
      return toast.error('Please select an existing customer');
    }
    if (!createForm.serviceId) {
      return toast.error('Please select a service');
    }
    if (!createForm.date || !createForm.timeSlot) {
      return toast.error('Please select date and time slot');
    }

    setSubmitting(true);
    try {
      const payload = {
        serviceId: createForm.serviceId,
        staffId: createForm.staffId || undefined,
        date: createForm.date,
        timeSlot: createForm.timeSlot,
        totalAmount: Number(createForm.totalAmount) || undefined,
        advanceAmount: Number(createForm.advanceAmount) || 0,
        paymentStatus: createForm.paymentStatus,
        status: createForm.status,
        notes: createForm.notes,
        customerId: createForm.customerType === 'existing' ? createForm.customerId : undefined,
        guestName: createForm.customerName,
        guestPhone: createForm.customerPhone,
        guestEmail: createForm.customerEmail,
      };

      const res = await axiosInstance.post('/bookings', payload);
      toast.success(`Booking created! ID: ${res.data?.booking?.bookingId || 'Success'}`);
      setShowCreateModal(false);
      setCreateForm(initialCreateForm);
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Edit Booking Handlers ---
  const openEditModal = (b) => {
    const dateStr = b.date ? new Date(b.date).toISOString().split('T')[0] : getTodayYMD();

    setEditForm({
      customerName: b.customer?.name || b.guestInfo?.name || '',
      customerPhone: b.customer?.phone || b.guestInfo?.phone || '',
      customerEmail: b.customer?.email || b.guestInfo?.email || '',
      serviceId: b.service?._id || b.service || '',
      staffId: b.staff?._id || b.staff || '',
      date: dateStr,
      timeSlot: b.timeSlot || '10:00 AM',
      totalAmount: b.totalAmount ?? '',
      advanceAmount: b.advanceAmount ?? '0',
      paymentStatus: b.paymentStatus || 'unpaid',
      status: b.status || 'confirmed',
      notes: b.notes || '',
    });
    setEditingBooking(b);
    setSelected(null);
  };

  const handleUpdateBookingSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.customerName.trim()) {
      return toast.error('Please enter customer name');
    }
    if (!editForm.serviceId) {
      return toast.error('Please select a service');
    }

    setSubmitting(true);
    try {
      await axiosInstance.put(`/bookings/${editingBooking._id}`, editForm);
      toast.success('Booking updated successfully! ✨');
      setEditingBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update booking');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Export Handlers ---
  const handleExportCSV = () => {
    if (!filtered.length) return toast.error('No bookings to export');
    const headers = ['Booking ID', 'Customer Name', 'Customer Email', 'Customer Phone', 'Service', 'Stylist', 'Date', 'Time Slot', 'Total Amount (INR)', 'Advance Paid (INR)', 'Payment Status', 'Booking Status'];
    const rows = filtered.map((b) => [
      b.bookingId,
      b.customer?.name || b.guestInfo?.name || 'Guest',
      b.customer?.email || b.guestInfo?.email || 'N/A',
      b.customer?.phone || b.guestInfo?.phone || 'N/A',
      b.service?.name || 'Service',
      b.staff?.name || 'Any Stylist',
      formatIndianDate(b.date, { format: 'medium' }),
      b.timeSlot,
      b.totalAmount,
      b.advanceAmount || 0,
      b.paymentStatus,
      b.status,
    ]);
    exportToCSV('BakeUrCurls_Bookings_Report', headers, rows);
    toast.success('Bookings exported to Excel (CSV)! 📊');
  };

  const handleExportPDF = () => {
    if (!filtered.length) return toast.error('No bookings to export');
    const columns = ['Booking ID', 'Customer', 'Service', 'Date & Time', 'Amount', 'Payment', 'Status'];
    const data = filtered.map((b) => [
      b.bookingId,
      `${b.customer?.name || b.guestInfo?.name || 'Guest'}\n${b.customer?.phone || b.guestInfo?.phone || ''}`,
      b.service?.name || 'Service',
      `${formatIndianDate(b.date, { format: 'medium' })}\n${b.timeSlot}`,
      formatINR(b.totalAmount),
      (b.paymentStatus || '').replace('_', ' ').toUpperCase(),
      (b.status || '').toUpperCase(),
    ]);

    const totalRevenue = filtered.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const summaryStats = [
      { label: 'Total Bookings', value: filtered.length },
      { label: 'Confirmed', value: filtered.filter((b) => b.status === 'confirmed').length },
      { label: 'Pending', value: filtered.filter((b) => b.status === 'pending').length },
      { label: 'Total Value', value: formatINR(totalRevenue) },
    ];

    exportToPDF({
      title: 'Salon Bookings & Appointments Report',
      subtitle: `Filtered: ${filter.toUpperCase()} | Total Count: ${filtered.length}`,
      columns,
      data,
      summaryStats,
    });
  };

  const handleSendDailyReminders = async () => {
    if (!window.confirm('Send automated WhatsApp & Email appointment reminders to all customers with bookings today?')) return;
    try {
      setSendingReminders(true);
      const res = await axiosInstance.post('/bookings/send-daily-reminders?secret=buc_cron_secret_2024');
      if (res.data.success) {
        toast.success(res.data.message || `Processed ${res.data.count} reminders for today!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send daily reminders');
    } finally {
      setSendingReminders(false);
    }
  };

  // Safe outside click detection for native <dialog>
  const isOutsideDialog = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  // Live counts & KPI metrics
  const todayCount = bookings.filter((b) => isSameDay(b.date, todayYMD)).length;
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;

  const filteredTotalValue = filtered.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
  const filteredAdvanceCollected = filtered.reduce((acc, b) => {
    if (b.paymentStatus === 'fully_paid') return acc + (Number(b.totalAmount) || 0);
    if (b.paymentStatus === 'advance_paid') return acc + (Number(b.advanceAmount) || 0);
    return acc;
  }, 0);

  const statusTabs = [
    { key: 'all', label: `All (${bookings.length})` },
    { key: 'today', label: `📅 Today (${todayCount})` },
    { key: 'pending', label: `⏳ Pending (${pendingCount})` },
    { key: 'confirmed', label: `✓ Confirmed (${confirmedCount})` },
    { key: 'completed', label: `Done (${completedCount})` },
    { key: 'cancelled', label: `Cancelled (${cancelledCount})` },
  ];

  const hasActiveFilters = search || phoneSearch || filter !== 'all' || staffFilter !== 'all' || dateFilter;

  return (
    <div style={S.page} className="buc-ab-page">
      <AdminSidebarNav active="/admin/bookings" />

      <div style={S.content} className="buc-ab-content">
        {/* Header & Primary Action Buttons */}
        <div style={S.header}>
          <div>
            <h1 style={S.h1}>Bookings Command Center</h1>
            <p style={{ color: 'rgba(251,246,238,0.55)', fontSize: '0.82rem', marginTop: 4 }}>
              {filtered.length} appointment{filtered.length === 1 ? '' : 's'} shown &middot; Manage walk-ins, WhatsApp reminders &amp; advance payments
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              style={S.createBtn}
              title="Create a new booking directly for walk-in or phone customer"
            >
              ➕ New Booking
            </button>
            <button
              type="button"
              onClick={handleSendDailyReminders}
              disabled={sendingReminders}
              style={{
                ...S.exportBtn,
                background: 'rgba(52,211,153,0.14)',
                border: '1px solid rgba(52,211,153,0.35)',
                color: '#34D399',
              }}
              title="Trigger automated WhatsApp and email reminders to all customers having appointments today"
            >
              {sendingReminders ? 'Sending...' : '🔔 Today’s Reminders (WhatsApp)'}
            </button>
            <button type="button" onClick={handleExportCSV} style={S.exportBtn}>
              📊 Excel
            </button>
            <button type="button" onClick={handleExportPDF} style={S.exportBtn}>
              📄 PDF
            </button>
          </div>
        </div>

        {/* 1. At-a-Glance KPI Strip */}
        <div className="buc-ab-kpi-grid">
          <div style={S.kpiCard()}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(251,246,238,0.5)' }}>
              Today's Slots
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#FBF6EE' }}>{todayCount}</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#34D399' }}>Scheduled</span>
            </div>
          </div>

          <div style={S.kpiCard('rgba(245,158,11,0.08)', 'rgba(245,158,11,0.32)')}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(253,230,138,0.75)' }}>
              Needs Confirm
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#FBBF24' }}>{pendingCount}</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'rgba(253,230,138,0.85)' }}>
                {pendingCount > 0 ? 'Action needed' : 'All caught up'}
              </span>
            </div>
          </div>

          <div style={S.kpiCard()}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(251,246,238,0.5)' }}>
              Total Value (View)
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#F1D592' }}>{formatINR(filteredTotalValue)}</span>
              <span style={{ fontSize: '0.72rem', color: 'rgba(251,246,238,0.45)' }}>INR</span>
            </div>
          </div>

          <div style={S.kpiCard()}>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(251,246,238,0.5)' }}>
              Collected (View)
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#6EE7B7' }}>{formatINR(filteredAdvanceCollected)}</span>
              <span style={{ fontSize: '0.72rem', color: 'rgba(251,246,238,0.45)' }}>Advance + Paid</span>
            </div>
          </div>
        </div>

        {/* 2. Status Pill Tabs + Search & View Controls */}
        <div style={S.filterBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="buc-ab-pill-strip" role="tablist" aria-label="Filter bookings by status">
              {statusTabs.map((t) => {
                const active = filter === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(t.key)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '9px',
                      border: active ? 'none' : '1px solid rgba(251,246,238,0.12)',
                      background: active ? 'linear-gradient(135deg, #A87A51, #754B2E)' : 'rgba(251,246,238,0.05)',
                      color: active ? '#fff' : 'rgba(251,246,238,0.72)',
                      fontWeight: active ? '700' : '600',
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '9px', background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(241,213,146,0.12)' }}>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  padding: '5px 11px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.76rem',
                  fontWeight: '600',
                  background: viewMode === 'table' ? 'rgba(168,122,81,0.4)' : 'transparent',
                  color: viewMode === 'table' ? '#F1D592' : 'rgba(251,246,238,0.6)',
                }}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                style={{
                  padding: '5px 11px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.76rem',
                  fontWeight: '600',
                  background: viewMode === 'cards' ? 'rgba(168,122,81,0.4)' : 'transparent',
                  color: viewMode === 'cards' ? '#F1D592' : 'rgba(251,246,238,0.6)',
                }}
              >
                Cards
              </button>
            </div>
          </div>

          <div className="buc-ab-filter-inputs">
            <input
              style={S.input}
              placeholder="🔍 Search by ID, name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <input
              style={S.input}
              type="tel"
              placeholder="📱 Filter by mobile number..."
              value={phoneSearch}
              onChange={(e) => setPhoneSearch(e.target.value)}
            />
            <select style={S.select} value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} aria-label="Filter by stylist">
              <option value="all">All Stylists</option>
              {staffList.map((st) => (
                <option key={st._id} value={st._id}>
                  {st.name}
                </option>
              ))}
            </select>
            <input
              style={{ ...S.input, colorScheme: 'dark' }}
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by booking date"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPhoneSearch('');
                  setFilter('all');
                  setStaffFilter('all');
                  setDateFilter('');
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(251,246,238,0.18)',
                  color: 'rgba(251,246,238,0.72)',
                  borderRadius: '10px',
                  padding: '0.58rem 0.9rem',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* 3. Bookings Display (Table or Cards) */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'rgba(251,246,238,0.45)' }}>Loading bookings...</div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              background: 'rgba(251,246,238,0.03)',
              border: '1px solid rgba(241,213,146,0.14)',
              borderRadius: '16px',
              padding: '3rem',
              textAlign: 'center',
              color: 'rgba(251,246,238,0.45)',
            }}
          >
            No bookings match your active filters.
          </div>
        ) : viewMode === 'table' ? (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '8px',
                padding: '0 4px',
                fontSize: '0.78rem',
                color: 'rgba(241,213,146,0.75)',
              }}
            >
              <span>💡 Tip: Double-click any booking row (or press Enter) to view details &amp; manage actions.</span>
            </div>
            <div
              tabIndex={0}
              role="region"
              aria-label="Bookings table"
              className="buc-ab-table-wrap"
            >
              <table className="buc-ab-table">
                <colgroup>
                  <col style={{ width: '20%' }} />
                  <col style={{ width: '28%' }} />
                  <col style={{ width: '22%' }} />
                  <col style={{ width: '17%' }} />
                  <col style={{ width: '13%' }} />
                </colgroup>
                <thead>
                  <tr>
                    {[
                      'Appointment',
                      'Customer & Contact',
                      'Service & Stylist',
                      'Fee & Payment',
                      'Status',
                    ].map((h) => (
                      <th key={h} style={S.th}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b) => {
                    const customerName = b.customer?.name || b.guestInfo?.name || 'Guest';
                    const customerEmail = b.customer?.email || b.guestInfo?.email || '';
                    const customerPhone = b.customer?.phone || b.guestInfo?.phone || '';
                    const isToday = isSameDay(b.date, todayYMD);
                    const isRowActive = activeRowId === b._id || selected?._id === b._id;

                    return (
                      <tr
                        key={b._id}
                        tabIndex={0}
                        className="buc-ab-row"
                        onClick={() => setActiveRowId(b._id)}
                        onDoubleClick={() => {
                          setActiveRowId(b._id);
                          setSelected(b);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            setActiveRowId(b._id);
                            setSelected(b);
                          }
                        }}
                        title="Double-click row to view details and actions"
                        style={{
                          cursor: 'pointer',
                          userSelect: 'none',
                          background: isRowActive ? 'rgba(241, 213, 146, 0.09)' : undefined,
                        }}
                      >
                        <td style={S.td}>
                          <div style={{ color: isToday ? '#34D399' : '#F1D592', fontWeight: '700' }}>
                            {isToday ? 'Today' : formatIndianDate(b.date, { format: 'medium' })} · {b.timeSlot}
                          </div>
                          <div style={{ color: '#E8B4A0', fontSize: '0.74rem', fontWeight: '700', marginTop: 3 }}>
                            {b.bookingId}
                          </div>
                        </td>
                        <td style={S.td}>
                          <div className="buc-ab-ellipsis" style={{ fontWeight: '600', color: '#FBF6EE' }} title={customerName}>
                            {customerName}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4, fontSize: '0.76rem' }}>
                            {customerPhone ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                <span style={{ color: '#F1D592' }}>📞 {customerPhone}</span>
                                <a
                                  href={`tel:${customerPhone}`}
                                  onClick={(e) => e.stopPropagation()}
                                  onDoubleClick={(e) => e.stopPropagation()}
                                  style={{
                                    padding: '1px 6px',
                                    borderRadius: '5px',
                                    background: 'rgba(16,185,129,0.16)',
                                    color: '#34D399',
                                    fontSize: '0.68rem',
                                    fontWeight: '700',
                                    textDecoration: 'none',
                                  }}
                                  title="Call customer"
                                >
                                  Call
                                </a>
                                <a
                                  href={buildWhatsAppHref(customerPhone, customerName, b)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  onDoubleClick={(e) => e.stopPropagation()}
                                  style={{
                                    padding: '1px 6px',
                                    borderRadius: '5px',
                                    background: 'rgba(52,211,153,0.18)',
                                    color: '#6EE7B7',
                                    fontSize: '0.68rem',
                                    fontWeight: '700',
                                    textDecoration: 'none',
                                  }}
                                  title="Send WhatsApp appointment reminder with pre-filled message"
                                >
                                  WA
                                </a>
                              </div>
                            ) : (
                              <span style={{ color: 'rgba(251,246,238,0.35)', fontSize: '0.74rem' }}>No phone provided</span>
                            )}
                            {customerEmail && (
                              <span className="buc-ab-ellipsis" style={{ color: 'rgba(251,246,238,0.58)' }} title={customerEmail}>
                                ✉️ {customerEmail}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={S.td}>
                          <div style={{ fontWeight: '600', color: '#fff', lineHeight: 1.35 }}>{b.service?.name || 'Service'}</div>
                          <div style={{ fontSize: '0.74rem', color: 'rgba(251,246,238,0.52)', marginTop: 3 }}>
                            💆 {b.staff?.name || 'Any Stylist'}
                          </div>
                        </td>
                        <td style={S.td}>
                          <div style={{ fontWeight: '700', color: '#F1D592', marginBottom: 4 }}>
                            {formatINR(b.totalAmount)}
                          </div>
                          <Badge s={b.paymentStatus} colorMap={paymentColors} />
                          {b.advanceAmount > 0 && b.paymentStatus !== 'fully_paid' && (
                            <div style={{ fontSize: '0.68rem', color: 'rgba(251,246,238,0.5)', marginTop: 3 }}>
                              Adv: {formatINR(b.advanceAmount)}
                            </div>
                          )}
                        </td>
                        <td style={S.td}>
                          <Badge s={b.status} colorMap={statusColors} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="buc-ab-cards-grid">
            {filtered.map((b) => {
              const customerName = b.customer?.name || b.guestInfo?.name || 'Guest';
              const customerPhone = b.customer?.phone || b.guestInfo?.phone || '';
              const isToday = isSameDay(b.date, todayYMD);

              return (
                <div
                  key={b._id}
                  onClick={() => setSelected(b)}
                  style={{
                    background: 'rgba(251,246,238,0.04)',
                    border: '1px solid rgba(241,213,146,0.16)',
                    borderRadius: '16px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: '700', color: isToday ? '#34D399' : '#F1D592' }}>
                        {isToday ? 'Today' : formatIndianDate(b.date, { format: 'medium' })} · {b.timeSlot}
                      </div>
                      <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fff', marginTop: '2px' }}>{customerName}</div>
                      <div style={{ fontSize: '0.76rem', color: 'rgba(251,246,238,0.55)' }}>
                        {b.bookingId} {customerPhone ? `· ${customerPhone}` : ''}
                      </div>
                    </div>
                    <Badge s={b.status} colorMap={statusColors} />
                  </div>

                  <div
                    style={{
                      background: 'rgba(0,0,0,0.22)',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.8rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '600', color: '#FBF6EE' }}>{b.service?.name || 'Service'}</div>
                      <div style={{ fontSize: '0.72rem', color: 'rgba(251,246,238,0.5)', marginTop: 2 }}>
                        💆 {b.staff?.name || 'Any Stylist'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: '800', color: '#F1D592', fontSize: '0.95rem' }}>{formatINR(b.totalAmount)}</div>
                      <Badge s={b.paymentStatus} colorMap={paymentColors} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {customerPhone && (
                        <>
                          <a
                            href={buildWhatsAppHref(customerPhone, customerName, b)}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ padding: '5px 10px', borderRadius: '8px', background: 'rgba(52,211,153,0.16)', color: '#6EE7B7', fontSize: '0.75rem', fontWeight: '700', textDecoration: 'none' }}
                          >
                            💬 WA
                          </a>
                          <a
                            href={`tel:${customerPhone}`}
                            style={{ padding: '5px 10px', borderRadius: '8px', background: 'rgba(59,130,246,0.16)', color: '#93C5FD', fontSize: '0.75rem', fontWeight: '700', textDecoration: 'none' }}
                          >
                            📞 Call
                          </a>
                        </>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {b.status === 'pending' && (
                        <button type="button" style={S.actionBtn('#10B981')} onClick={() => updateStatus(b._id, 'confirmed')}>
                          ✓ Confirm
                        </button>
                      )}
                      <button type="button" style={S.actionBtn('#F1D592')} onClick={() => setSelected(b)}>
                        Inspect →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SLIDE-OVER INSPECTOR DRAWER */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <aside
            aria-label={`Booking details for ${selected.bookingId}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(100vw, 410px)',
              height: '100%',
              background: '#241811',
              borderLeft: '1px solid rgba(241,213,146,0.3)',
              boxShadow: '-20px 0 60px rgba(0,0,0,0.7)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '12px', borderBottom: '1px solid rgba(241,213,146,0.12)' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#E8B4A0', letterSpacing: '0.05em' }}>
                    #{selected.bookingId}
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#fff', margin: '3px 0 8px' }}>
                    {selected.customer?.name || selected.guestInfo?.name || 'Guest'}
                  </h2>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Badge s={selected.status} colorMap={statusColors} />
                    <Badge s={selected.paymentStatus} colorMap={paymentColors} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close inspector"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: '1px solid rgba(251,246,238,0.15)',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Instant Customer Reach Bar */}
              {(selected.customer?.phone || selected.guestInfo?.phone || selected.customer?.email || selected.guestInfo?.email) && (
                <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(168,122,81,0.12)', border: '1px solid rgba(241,213,146,0.25)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#F1D592', letterSpacing: '0.05em', marginBottom: '8px' }}>
                    💬 INSTANT CUSTOMER REACH
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {(selected.customer?.phone || selected.guestInfo?.phone) && (
                      <>
                        <a
                          href={buildWhatsAppHref(
                            selected.customer?.phone || selected.guestInfo?.phone,
                            selected.customer?.name || selected.guestInfo?.name || 'Customer',
                            selected
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(52,211,153,0.18)', color: '#6EE7B7', textDecoration: 'none', fontSize: '0.78rem', fontWeight: '700' }}
                        >
                          💬 WhatsApp
                        </a>
                        <a
                          href={`tel:${selected.customer?.phone || selected.guestInfo?.phone}`}
                          style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(59,130,246,0.18)', color: '#93C5FD', textDecoration: 'none', fontSize: '0.78rem', fontWeight: '700' }}
                        >
                          📞 Call
                        </a>
                      </>
                    )}
                    {(selected.customer?.email || selected.guestInfo?.email) && (
                      <a
                        href={`mailto:${selected.customer?.email || selected.guestInfo?.email}?subject=Regarding your BakeUrCurls Booking ${selected.bookingId}`}
                        style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(241,213,146,0.16)', color: '#F1D592', textDecoration: 'none', fontSize: '0.78rem', fontWeight: '700' }}
                      >
                        ✉️ Email
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Breakdown Rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
                {[
                  ['Service', selected.service?.name || 'Service'],
                  ['Stylist', selected.staff?.name || 'Any Stylist'],
                  ['Date', formatIndianDate(selected.date, { format: 'long' })],
                  ['Time Slot', selected.timeSlot],
                  ['Phone', selected.customer?.phone || selected.guestInfo?.phone || 'Not provided'],
                  ['Email', selected.customer?.email || selected.guestInfo?.email || 'Not provided'],
                  ['Total Fee', formatINR(selected.totalAmount)],
                  ['Advance Paid', selected.advanceAmount ? formatINR(selected.advanceAmount) : '₹0'],
                  ['Balance Due', formatINR(Math.max(0, (Number(selected.totalAmount) || 0) - (Number(selected.advanceAmount) || 0)))],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', paddingBottom: '7px', borderBottom: '1px solid rgba(251,246,238,0.06)' }}>
                    <span style={{ color: 'rgba(251,246,238,0.5)' }}>{k}</span>
                    <span style={{ color: '#fff', fontWeight: '600', textAlign: 'right' }}>{v}</span>
                  </div>
                ))}
                <div>
                  <span style={{ color: 'rgba(251,246,238,0.5)', fontSize: '0.78rem', display: 'block', marginBottom: '4px' }}>Notes</span>
                  <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(0,0,0,0.25)', color: 'rgba(251,246,238,0.82)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    {selected.notes || 'No special notes provided.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div style={{ paddingTop: '14px', marginTop: '16px', borderTop: '1px solid rgba(241,213,146,0.14)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selected)}
                  style={{ padding: '10px', borderRadius: '10px', border: '1px solid rgba(59,130,246,0.35)', background: 'rgba(59,130,246,0.16)', color: '#93C5FD', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  ✏️ Edit Details
                </button>
                {selected.status === 'pending' && (
                  <button type="button" style={S.saveBtn} onClick={() => updateStatus(selected._id, 'confirmed')}>
                    ✅ Confirm
                  </button>
                )}
                {selected.status === 'confirmed' && (
                  <button type="button" style={S.saveBtn} onClick={() => updateStatus(selected._id, 'completed')}>
                    ✔️ Complete
                  </button>
                )}
              </div>
              {(selected.status === 'pending' || selected.status === 'confirmed') && (
                <button
                  type="button"
                  onClick={() => updateStatus(selected._id, 'cancelled')}
                  style={{ padding: '9px', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#FCA5A5', fontWeight: '600', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  Cancel Appointment
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* CREATE NEW BOOKING NATIVE DIALOG */}
      <dialog
        ref={createDialogRef}
        className="buc-ab-dialog"
        aria-labelledby="create-booking-title"
        onClose={() => setShowCreateModal(false)}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isOutsideDialog(e, e.currentTarget);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideRef.current && isOutsideDialog(e, e.currentTarget)) {
            setShowCreateModal(false);
          }
          pressedOutsideRef.current = false;
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h1 id="create-booking-title" style={{ ...S.mh1, marginBottom: 0 }}>
            ➕ Enter New Customer Booking
          </h1>
          <button
            type="button"
            aria-label="Close new booking dialog"
            onClick={() => setShowCreateModal(false)}
            style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleCreateBookingSubmit}>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', background: 'rgba(251,246,238,0.05)', padding: '8px 12px', borderRadius: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>
              <input
                type="radio"
                name="custType"
                checked={createForm.customerType === 'new'}
                onChange={() => setCreateForm((p) => ({ ...p, customerType: 'new' }))}
              />
              Walk-in / New Customer
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>
              <input
                type="radio"
                name="custType"
                checked={createForm.customerType === 'existing'}
                onChange={() => setCreateForm((p) => ({ ...p, customerType: 'existing' }))}
              />
              Existing Customer
            </label>
          </div>

          {createForm.customerType === 'existing' && (
            <div>
              <label style={S.label}>Select Registered Customer *</label>
              <select
                style={S.mselect}
                value={createForm.customerId}
                onChange={(e) => handleCustomerSelectInCreate(e.target.value)}
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''} - {c.email || ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={S.row2}>
            <div>
              <label style={S.label}>Customer Name *</label>
              <input
                style={S.minput}
                placeholder="e.g. Priya Sharma"
                value={createForm.customerName}
                onChange={(e) => setCreateForm((p) => ({ ...p, customerName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={S.label}>Mobile Number (WhatsApp updates)</label>
              <input
                style={S.minput}
                type="tel"
                placeholder="e.g. 9876543210"
                value={createForm.customerPhone}
                onChange={(e) => setCreateForm((p) => ({ ...p, customerPhone: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label style={S.label}>Email Address (Optional)</label>
            <input
              style={S.minput}
              type="email"
              placeholder="e.g. priya@example.com"
              value={createForm.customerEmail}
              onChange={(e) => setCreateForm((p) => ({ ...p, customerEmail: e.target.value }))}
            />
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Select Service *</label>
              <select
                style={S.mselect}
                value={createForm.serviceId}
                onChange={(e) => handleServiceSelectInCreate(e.target.value)}
                required
              >
                <option value="">-- Select Service --</option>
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({formatINR(s.price)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Assign Stylist / Staff</label>
              <select
                style={S.mselect}
                value={createForm.staffId}
                onChange={(e) => setCreateForm((p) => ({ ...p, staffId: e.target.value }))}
              >
                <option value="">Any Available Stylist</option>
                {staffList.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.name} {st.specialization ? `(${st.specialization})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Appointment Date *</label>
              <input
                style={{ ...S.minput, colorScheme: 'dark' }}
                type="date"
                value={createForm.date}
                onChange={(e) => setCreateForm((p) => ({ ...p, date: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={S.label}>Time Slot *</label>
              <select
                style={S.mselect}
                value={createForm.timeSlot}
                onChange={(e) => setCreateForm((p) => ({ ...p, timeSlot: e.target.value }))}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Total Amount (₹) *</label>
              <input
                style={S.minput}
                type="number"
                min="0"
                placeholder="Total price"
                value={createForm.totalAmount}
                onChange={(e) => setCreateForm((p) => ({ ...p, totalAmount: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={S.label}>Advance Paid (₹)</label>
              <input
                style={S.minput}
                type="number"
                min="0"
                placeholder="Advance amount"
                value={createForm.advanceAmount}
                onChange={(e) => setCreateForm((p) => ({ ...p, advanceAmount: e.target.value }))}
              />
            </div>
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Payment Status</label>
              <select
                style={S.mselect}
                value={createForm.paymentStatus}
                onChange={(e) => setCreateForm((p) => ({ ...p, paymentStatus: e.target.value }))}
              >
                <option value="unpaid">Unpaid</option>
                <option value="advance_paid">Advance Paid</option>
                <option value="fully_paid">Fully Paid</option>
              </select>
            </div>
            <div>
              <label style={S.label}>Booking Status</label>
              <select
                style={S.mselect}
                value={createForm.status}
                onChange={(e) => setCreateForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label style={S.label}>Notes / Styling Preferences</label>
            <textarea
              style={{ ...S.minput, minHeight: '60px', resize: 'vertical' }}
              placeholder="Curl pattern notes, customer requests..."
              value={createForm.notes}
              onChange={(e) => setCreateForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          <div style={S.mBtns}>
            <button type="button" style={S.cancelBtn} onClick={() => setShowCreateModal(false)}>
              Cancel
            </button>
            <button type="submit" style={S.saveBtn} disabled={submitting}>
              {submitting ? 'Creating...' : '✅ Save Booking'}
            </button>
          </div>
        </form>
      </dialog>

      {/* EDIT / UPDATE BOOKING NATIVE DIALOG */}
      <dialog
        ref={editDialogRef}
        className="buc-ab-dialog"
        aria-labelledby="edit-booking-title"
        onClose={() => setEditingBooking(null)}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isOutsideDialog(e, e.currentTarget);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideRef.current && isOutsideDialog(e, e.currentTarget)) {
            setEditingBooking(null);
          }
          pressedOutsideRef.current = false;
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h1 id="edit-booking-title" style={{ ...S.mh1, marginBottom: 0 }}>
            ✏️ Update Booking — {editingBooking?.bookingId}
          </h1>
          <button
            type="button"
            aria-label="Close update booking dialog"
            onClick={() => setEditingBooking(null)}
            style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleUpdateBookingSubmit}>
          <div style={S.row2}>
            <div>
              <label style={S.label}>Customer Name *</label>
              <input
                style={S.minput}
                value={editForm.customerName}
                onChange={(e) => setEditForm((p) => ({ ...p, customerName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={S.label}>Mobile Number (WhatsApp)</label>
              <input
                style={S.minput}
                type="tel"
                value={editForm.customerPhone}
                onChange={(e) => setEditForm((p) => ({ ...p, customerPhone: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label style={S.label}>Email Address</label>
            <input
              style={S.minput}
              type="email"
              value={editForm.customerEmail}
              onChange={(e) => setEditForm((p) => ({ ...p, customerEmail: e.target.value }))}
            />
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Service *</label>
              <select
                style={S.mselect}
                value={editForm.serviceId}
                onChange={(e) => {
                  const s = services.find((x) => x._id === e.target.value);
                  setEditForm((p) => ({
                    ...p,
                    serviceId: e.target.value,
                    totalAmount: s ? s.price : p.totalAmount,
                  }));
                }}
                required
              >
                <option value="">-- Choose Service --</option>
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({formatINR(s.price)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Stylist / Staff</label>
              <select
                style={S.mselect}
                value={editForm.staffId}
                onChange={(e) => setEditForm((p) => ({ ...p, staffId: e.target.value }))}
              >
                <option value="">Any Available Stylist</option>
                {staffList.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Date *</label>
              <input
                style={{ ...S.minput, colorScheme: 'dark' }}
                type="date"
                value={editForm.date}
                onChange={(e) => setEditForm((p) => ({ ...p, date: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={S.label}>Time Slot *</label>
              <select
                style={S.mselect}
                value={editForm.timeSlot}
                onChange={(e) => setEditForm((p) => ({ ...p, timeSlot: e.target.value }))}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Total Amount (₹) *</label>
              <input
                style={S.minput}
                type="number"
                min="0"
                value={editForm.totalAmount}
                onChange={(e) => setEditForm((p) => ({ ...p, totalAmount: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={S.label}>Advance Paid (₹)</label>
              <input
                style={S.minput}
                type="number"
                min="0"
                value={editForm.advanceAmount}
                onChange={(e) => setEditForm((p) => ({ ...p, advanceAmount: e.target.value }))}
              />
            </div>
          </div>

          <div style={S.row2}>
            <div>
              <label style={S.label}>Payment Status</label>
              <select
                style={S.mselect}
                value={editForm.paymentStatus}
                onChange={(e) => setEditForm((p) => ({ ...p, paymentStatus: e.target.value }))}
              >
                <option value="unpaid">Unpaid</option>
                <option value="advance_paid">Advance Paid</option>
                <option value="fully_paid">Fully Paid</option>
              </select>
            </div>
            <div>
              <label style={S.label}>Booking Status</label>
              <select
                style={S.mselect}
                value={editForm.status}
                onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label style={S.label}>Notes</label>
            <textarea
              style={{ ...S.minput, minHeight: '60px', resize: 'vertical' }}
              value={editForm.notes}
              onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          <div style={S.mBtns}>
            <button type="button" style={S.cancelBtn} onClick={() => setEditingBooking(null)}>
              Cancel
            </button>
            <button type="submit" style={S.saveBtn} disabled={submitting}>
              {submitting ? 'Updating...' : '✔️ Update Booking'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
