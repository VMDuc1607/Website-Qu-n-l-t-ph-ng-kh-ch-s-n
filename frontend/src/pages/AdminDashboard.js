import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { bookingAPI, hotelAPI } from '../services/api';
import api from '../services/api';
import './AdminDashboard.css';

const SOCKET_URL = process.env.REACT_APP_API_URL
  ? process.env.REACT_APP_API_URL.replace('/api', '')
  : 'http://localhost:5002';

function AdminDashboard() {
  const { user, isAdmin, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Booking state
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, confirmed: 0, cancelled: 0 });
  const [bookingLoading, setBookingLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  // Hotels state
  const [hotels, setHotels] = useState([]);
  const [hotelLoading, setHotelLoading] = useState(false);
  const [showHotelForm, setShowHotelForm] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);
  const [hotelForm, setHotelForm] = useState({
    name: '', description: '', location: '', city: '',
    stars: 5, price: '', image: '', featured: false,
  });

  // Rooms state
  const [rooms, setRooms] = useState([]);
  const [selectedHotelForRooms, setSelectedHotelForRooms] = useState(null);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    hotelId: '', type: '', price: '', capacity: 2, quantity: 5, description: '',
  });

  // Stats state
  const [revenueData, setRevenueData] = useState(null);
  const [revenueLoading, setRevenueLoading] = useState(false);
  const [revenuePeriod, setRevenuePeriod] = useState('month');

  // Active tab
  const [activeTab, setActiveTab] = useState('stats');

  // Toast
  const [toast, setToast] = useState(null);
  const socketRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch bookings ──
  const fetchBookings = async () => {
    try {
      const res = await bookingAPI.getAll();
      if (res.data.success) {
        const data = res.data.data;
        setBookings(data);
        setStats({
          total: data.length,
          pending: data.filter(b => b.status === 'pending').length,
          confirmed: data.filter(b => b.status === 'confirmed').length,
          cancelled: data.filter(b => b.status === 'cancelled').length,
        });
      }
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    } finally {
      setBookingLoading(false);
    }
  };

  // ── Fetch hotels ──
  const fetchHotels = async () => {
    setHotelLoading(true);
    try {
      const res = await hotelAPI.getAll();
      if (res.data.success) setHotels(res.data.data);
    } catch (err) {
      console.error('Failed to fetch hotels:', err);
    } finally {
      setHotelLoading(false);
    }
  };

  // ── Fetch stats ──
  const fetchStats = async () => {
    setRevenueLoading(true);
    try {
      const res = await api.get('/stats/overview');
      if (res.data.success) setRevenueData(res.data.data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setRevenueLoading(false);
    }
  };

  // ── Fetch rooms by hotel ──
  const fetchRooms = async (hotelId) => {
    if (!hotelId) return;
    try {
      const res = await api.get(`/rooms/hotel/${hotelId}`);
      if (res.data.success) setRooms(res.data.data);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    }
  };

  // ── Room CRUD ──
  const openRoomForm = (room = null) => {
    if (room) {
      setEditingRoom(room);
      setRoomForm({
        hotelId: room.hotelId,
        type: room.type || '',
        price: room.price || '',
        capacity: room.capacity || 2,
        quantity: room.quantity || 5,
        description: room.description || '',
      });
    } else {
      setEditingRoom(null);
      setRoomForm({
        hotelId: selectedHotelForRooms || '',
        type: '', price: '', capacity: 2, quantity: 5, description: '',
      });
    }
    setShowRoomForm(true);
  };

  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await api.put(`/rooms/${editingRoom.id}`, roomForm);
        showToast('✅ Cập nhật phòng thành công!', 'success');
      } else {
        await api.post('/rooms', roomForm);
        showToast('✅ Thêm phòng thành công!', 'success');
      }
      setShowRoomForm(false);
      fetchRooms(roomForm.hotelId);
    } catch (err) {
      showToast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    }
  };

  const handleDeleteRoom = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa phòng này?')) return;
    try {
      await api.delete(`/rooms/${id}`);
      setRooms(prev => prev.filter(r => r.id !== id));
      showToast('🗑️ Đã xóa phòng', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) return;

    fetchBookings();
    fetchHotels();
    fetchStats();

    // ── Socket.io ──
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join_admin');
    });

    socket.on('new_booking', ({ booking, message }) => {
      setBookings(prev => [booking, ...prev]);
      setStats(prev => ({ ...prev, total: prev.total + 1, pending: prev.pending + 1 }));
      showToast(`🔔 ${message}`, 'info');
      document.title = '🔔 Đơn mới! | Admin Dashboard';
      setTimeout(() => { document.title = 'Admin Dashboard | eHotel.vn'; }, 3000);
    });

    socket.on('booking_status_updated', ({ bookingId, status }) => {
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status } : b));
    });

    socket.on('booking_cancelled', ({ bookingId }) => {
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
    });

    return () => socket.disconnect();
  }, [isAdmin, authLoading]);

  // ── Booking actions ──
  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      await bookingAPI.approve(id);
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'confirmed' } : b));
      setStats(prev => ({ ...prev, pending: prev.pending - 1, confirmed: prev.confirmed + 1 }));
      showToast('✅ Đã xác nhận đặt phòng!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Bạn có chắc muốn từ chối đặt phòng này?')) return;
    setActionLoading(id);
    try {
      await bookingAPI.reject(id);
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
      setStats(prev => ({ ...prev, pending: prev.pending - 1, cancelled: prev.cancelled + 1 }));
      showToast('❌ Đã từ chối đặt phòng', 'error');
    } catch (err) {
      showToast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  // ── Hotel CRUD ──
  const openHotelForm = (hotel = null) => {
    if (hotel) {
      setEditingHotel(hotel);
      setHotelForm({
        name: hotel.name || '',
        description: hotel.description || '',
        location: hotel.location || '',
        city: hotel.city || '',
        stars: hotel.stars || 5,
        price: hotel.price || '',
        image: hotel.image || '',
        featured: hotel.featured || false,
      });
    } else {
      setEditingHotel(null);
      setHotelForm({ name: '', description: '', location: '', city: '', stars: 5, price: '', image: '', featured: false });
    }
    setShowHotelForm(true);
  };

  const handleHotelSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingHotel) {
        await api.put(`/hotels/${editingHotel.id}`, hotelForm);
        showToast('✅ Cập nhật khách sạn thành công!', 'success');
      } else {
        await api.post('/hotels', hotelForm);
        showToast('✅ Thêm khách sạn thành công!', 'success');
      }
      setShowHotelForm(false);
      fetchHotels();
    } catch (err) {
      showToast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    }
  };

  const handleDeleteHotel = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa khách sạn này? Tất cả phòng và đơn đặt phòng liên quan sẽ bị xóa!')) return;
    try {
      await api.delete(`/hotels/${id}`);
      setHotels(prev => prev.filter(h => h.id !== id));
      showToast('🗑️ Đã xóa khách sạn', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    }
  };

  // ── Auth Guard ──
  if (authLoading) {
    return <div className="loading-spinner" style={{ minHeight: '50vh', paddingTop: 200 }}></div>;
  }

  if (!user) {
    return (
      <div className="admin-page" style={{ textAlign: 'center', paddingTop: 200 }}>
        <h2>Vui lòng đăng nhập để tiếp tục</h2>
        <Link to="/login" className="btn btn--primary" style={{ marginTop: 20 }}>Đăng nhập</Link>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-page" style={{ textAlign: 'center', paddingTop: 200 }}>
        <h2>⛔ Bạn không có quyền truy cập trang này</h2>
        <p style={{ color: '#888', marginTop: 12 }}>Chỉ tài khoản Admin mới có thể truy cập Dashboard này.</p>
        <Link to="/" className="btn btn--primary" style={{ marginTop: 20 }}>Về trang chủ</Link>
      </div>
    );
  }

  const formatVND = (num) => parseInt(num || 0).toLocaleString('vi-VN') + '₫';

  return (
    <div className="admin-page">
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 9999,
          background: toast.type === 'info' ? '#3b82f6' : toast.type === 'error' ? '#ef4444' : '#22c55e',
          color: '#fff', padding: '14px 24px', borderRadius: 12,
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          fontSize: 15, fontWeight: 500, maxWidth: 380,
        }}>
          {toast.message}
        </div>
      )}

      <div className="page-banner">
        <div className="container">
          <h1>Admin Dashboard</h1>
          <p>Quản lý hệ thống eHotel.vn</p>
        </div>
      </div>

      <div className="container">
        {/* Header */}
        <div className="admin__header">
          <div className="admin__info">
            <h2>Xin chào, {user?.fullName}</h2>
            <p>Quản trị viên &nbsp;
              <span style={{ background: '#22c55e', color: '#fff', borderRadius: 20, padding: '2px 10px', fontSize: 12, fontWeight: 600 }}>● LIVE</span>
            </p>
          </div>
          <button onClick={logout} className="btn btn--outline">Đăng xuất</button>
        </div>

        {/* Stats */}
        <div className="admin__stats">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#f59e0b' }}><i className="fas fa-dollar-sign"></i></div>
            <div className="stat-info"><h3>{formatVND(revenueData?.revenue?.totalRevenue)}</h3><p>Doanh thu</p></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><i className="fas fa-calendar-check"></i></div>
            <div className="stat-info"><h3>{revenueData?.revenue?.totalBookings ?? stats.total}</h3><p>Tổng đặt phòng</p></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon pending"><i className="fas fa-clock"></i></div>
            <div className="stat-info"><h3>{revenueData?.revenue?.pendingBookings ?? stats.pending}</h3><p>Chờ xác nhận</p></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon confirmed"><i className="fas fa-check-circle"></i></div>
            <div className="stat-info"><h3>{revenueData?.revenue?.confirmedBookings ?? stats.confirmed}</h3><p>Đã xác nhận</p></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#8b5cf6' }}><i className="fas fa-users"></i></div>
            <div className="stat-info"><h3>{revenueData?.totalUsers ?? 0}</h3><p>Tài khoản</p></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#06b6d4' }}><i className="fas fa-chart-line"></i></div>
            <div className="stat-info"><h3>{revenueData?.occupancyRate ?? 0}%</h3><p>Tỷ lệ lấp đầy</p></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#10b981' }}><i className="fas fa-hotel"></i></div>
            <div className="stat-info"><h3>{hotels.length}</h3><p>Khách sạn</p></div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, borderBottom: '2px solid #e5e7eb', paddingBottom: 0, flexWrap: 'wrap' }}>
          {[
            { key: 'stats', label: '📊 Thống kê' },
            { key: 'bookings', label: '📋 Đặt phòng' },
            { key: 'hotels', label: '🏨 Khách sạn' },
            { key: 'rooms', label: '🛏️ Phòng' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '10px 24px', border: 'none', cursor: 'pointer', fontWeight: 600,
                fontSize: 15, background: 'none', borderBottom: activeTab === tab.key ? '3px solid #f59e0b' : '3px solid transparent',
                color: activeTab === tab.key ? '#f59e0b' : '#6b7280', transition: 'all 0.2s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── TAB: STATS ── */}
        {activeTab === 'stats' && (
          <div className="admin__stats-detail">
            {revenueLoading ? <div className="loading-spinner"></div> : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                  <h2>Doanh thu & Thống kê</h2>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[
                      { key: 'week', label: '7 ngày' },
                      { key: 'month', label: '6 tháng' },
                      { key: 'year', label: '5 năm' },
                    ].map(p => (
                      <button
                        key={p.key}
                        className="btn btn--outline"
                        style={{
                          padding: '6px 16px',
                          background: revenuePeriod === p.key ? 'var(--primary)' : 'transparent',
                          color: revenuePeriod === p.key ? '#fff' : 'var(--primary)',
                        }}
                        onClick={async () => {
                          setRevenuePeriod(p.key);
                          try {
                            setRevenueLoading(true);
                            const res = await api.get('/stats/revenue', { params: { period: p.key } });
                            if (res.data.success) {
                              setRevenueData(prev => ({ ...prev, periodRevenue: res.data.data }));
                            }
                          } catch (err) {
                            showToast('Không thể tải dữ liệu doanh thu', 'error');
                          } finally {
                            setRevenueLoading(false);
                          }
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Monthly Revenue Bar Chart */}
                <div className="revenue-chart">
                  <h3>Doanh thu theo tháng</h3>
                  {revenueData?.monthlyRevenue?.length > 0 ? (
                    <div className="chart-bars">
                      {revenueData.monthlyRevenue.map((item, i) => {
                        const maxRevenue = Math.max(...revenueData.monthlyRevenue.map(r => parseInt(r.revenue)));
                        const height = maxRevenue > 0 ? (parseInt(item.revenue) / maxRevenue) * 180 : 0;
                        const monthLabel = item.month.split('-');
                        return (
                          <div key={i} className="chart-bar-item">
                            <div className="chart-bar-value">{formatVND(item.revenue)}</div>
                            <div className="chart-bar" style={{ height: `${height}px`, minHeight: 4 }}>
                              <span>{item.bookingCount} đơn</span>
                            </div>
                            <div className="chart-bar-label">{monthLabel[1]}/{monthLabel[0]}</div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p style={{ color: '#9ca3af', padding: 20 }}>Chưa có dữ liệu doanh thu theo tháng</p>
                  )}
                </div>

                {/* Period Revenue Table */}
                {revenueData?.periodRevenue?.length > 0 && (
                  <div className="revenue-table" style={{ marginTop: 24 }}>
                    <h3>Chi tiết doanh thu</h3>
                    <table className="bookings-table" style={{ width: '100%' }}>
                      <thead>
                        <tr>
                          <th>Kỳ</th>
                          <th>Doanh thu</th>
                          <th>Số đơn</th>
                        </tr>
                      </thead>
                      <tbody>
                        {revenueData.periodRevenue.map((item, i) => (
                          <tr key={i}>
                            <td>{item.period}</td>
                            <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{formatVND(item.revenue)}</td>
                            <td>{item.bookingCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Top Hotels */}
                <div className="top-hotels" style={{ marginTop: 24 }}>
                  <h3>Top khách sạn theo doanh thu</h3>
                  {revenueData?.topHotels?.length > 0 ? (
                    <div className="top-hotels-list">
                      {revenueData.topHotels.map((hotel, i) => (
                        <div key={i} className="top-hotel-item" style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '14px 16px', background: '#f9fafb', borderRadius: 8, marginBottom: 8,
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{
                              width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              background: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#d97706' : '#e5e7eb',
                              color: '#fff', fontWeight: 700, fontSize: 13,
                            }}>
                              {i + 1}
                            </span>
                            <div>
                              <div style={{ fontWeight: 600 }}>{hotel.name}</div>
                              <small style={{ color: '#888' }}>{hotel.city} • {hotel.bookingCount} đơn</small>
                            </div>
                          </div>
                          <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatVND(hotel.revenue)}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#9ca3af', padding: 20 }}>Chưa có dữ liệu khách sạn</p>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── TAB: BOOKINGS ── */}
        {activeTab === 'bookings' && (
          <div className="admin__bookings">
            <h2>Danh sách đặt phòng</h2>
            {bookingLoading ? (
              <div className="loading-spinner"></div>
            ) : (
              <div className="bookings-table">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Khách hàng</th>
                      <th>Khách sạn</th>
                      <th>Phòng</th>
                      <th>Nhận phòng</th>
                      <th>Trả phòng</th>
                      <th>Tổng tiền</th>
                      <th>Thanh toán</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map(booking => (
                      <tr key={booking.id}>
                        <td>#{booking.id}</td>
                        <td>
                          <div>{booking.userName || booking.guestName}</div>
                          <small style={{ color: '#888' }}>{booking.userEmail || booking.guestEmail}</small>
                        </td>
                        <td>{booking.hotelName}</td>
                        <td>{booking.roomType}</td>
                        <td>{booking.checkIn}</td>
                        <td>{booking.checkOut}</td>
                        <td>{parseInt(booking.totalPrice).toLocaleString('vi-VN')}₫</td>
                        <td>
                          <span style={{
                            fontSize: 12, padding: '3px 8px', borderRadius: 20, fontWeight: 600,
                            background: booking.payment_status === 'paid' ? '#dcfce7' : '#fef3c7',
                            color: booking.payment_status === 'paid' ? '#16a34a' : '#92400e',
                          }}>
                            {booking.paymentMethod === 'vnpay' && '💳 VNPay'}
                            {booking.paymentMethod === 'momo' && '📱 MoMo'}
                            {booking.paymentMethod === 'cash' && '💵 Tiền mặt'}
                            {!booking.paymentMethod && '—'}
                            {booking.payment_status === 'paid' && ' ✓'}
                            {booking.payment_status === 'pending' && ' ⏳'}
                            {booking.payment_status === 'failed' && ' ✗'}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge status-${booking.status}`}>
                            {booking.status === 'pending' && 'Chờ xác nhận'}
                            {booking.status === 'confirmed' && 'Đã xác nhận'}
                            {booking.status === 'cancelled' && 'Đã hủy'}
                            {booking.status === 'completed' && 'Hoàn thành'}
                          </span>
                        </td>
                        <td>
                          {booking.status === 'pending' && (
                            <div className="booking-actions">
                              <button
                                className="btn btn--approve"
                                onClick={() => handleApprove(booking.id)}
                                disabled={actionLoading === booking.id}
                              >
                                {actionLoading === booking.id ? '...' : 'Duyệt'}
                              </button>
                              <button
                                className="btn btn--reject"
                                onClick={() => handleReject(booking.id)}
                                disabled={actionLoading === booking.id}
                              >
                                Từ chối
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {bookings.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>
                    Chưa có đặt phòng nào
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: HOTELS ── */}
        {activeTab === 'hotels' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2>Danh sách khách sạn ({hotels.length})</h2>
              <button className="btn btn--primary" onClick={() => openHotelForm()}>
                <i className="fas fa-plus"></i> Thêm khách sạn
              </button>
            </div>

            {hotelLoading ? <div className="loading-spinner"></div> : (
              <div className="bookings-table">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Hình ảnh</th>
                      <th>Tên khách sạn</th>
                      <th>Thành phố</th>
                      <th>Sao</th>
                      <th>Giá từ</th>
                      <th>Nổi bật</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hotels.map(hotel => (
                      <tr key={hotel.id}>
                        <td>#{hotel.id}</td>
                        <td>
                          <img src={hotel.image} alt={hotel.name} style={{ width: 80, height: 55, objectFit: 'cover', borderRadius: 8 }}
                            onError={e => { e.target.src = 'https://via.placeholder.com/80x55?text=No+Image'; }} />
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{hotel.name}</div>
                          <small style={{ color: '#888' }}>{hotel.location}</small>
                        </td>
                        <td>{hotel.city}</td>
                        <td>{'⭐'.repeat(hotel.stars)}</td>
                        <td>{parseInt(hotel.price).toLocaleString('vi-VN')}₫</td>
                        <td>
                          <span style={{
                            fontSize: 12, padding: '3px 10px', borderRadius: 20, fontWeight: 600,
                            background: hotel.featured ? '#dcfce7' : '#f3f4f6',
                            color: hotel.featured ? '#16a34a' : '#9ca3af',
                          }}>
                            {hotel.featured ? '✓ Nổi bật' : 'Thường'}
                          </span>
                        </td>
                        <td>
                          <div className="booking-actions">
                            <button className="btn btn--approve" style={{ fontSize: 13 }} onClick={() => openHotelForm(hotel)}>
                              ✏️ Sửa
                            </button>
                            <button className="btn btn--reject" style={{ fontSize: 13 }} onClick={() => handleDeleteHotel(hotel.id)}>
                              🗑️ Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: ROOMS ── */}
        {activeTab === 'rooms' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <h2>Quản lý phòng</h2>
              <div style={{ display: 'flex', gap: 12 }}>
                <select
                  value={selectedHotelForRooms || ''}
                  onChange={(e) => {
                    const hotelId = e.target.value;
                    setSelectedHotelForRooms(hotelId);
                    if (hotelId) fetchRooms(hotelId);
                    else setRooms([]);
                  }}
                  style={{
                    padding: '10px 14px', borderRadius: 8, border: '1px solid var(--gray-200)',
                    fontSize: 14, background: '#fff',
                  }}
                >
                  <option value="">Chọn khách sạn...</option>
                  {hotels.map(h => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
                <button
                  className="btn btn--primary"
                  onClick={() => openRoomForm()}
                  disabled={!selectedHotelForRooms}
                >
                  <i className="fas fa-plus"></i> Thêm phòng
                </button>
              </div>
            </div>

            {!selectedHotelForRooms ? (
              <div style={{ textAlign: 'center', padding: 60, color: '#9ca3af', background: '#fff', borderRadius: 12 }}>
                <i className="fas fa-bed" style={{ fontSize: 48, marginBottom: 16, color: '#d1d5db' }}></i>
                <p>Vui lòng chọn khách sạn để xem danh sách phòng</p>
              </div>
            ) : rooms.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>
                Khách sạn này chưa có phòng nào
              </div>
            ) : (
              <div className="bookings-table">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Loại phòng</th>
                      <th>Giá/đêm</th>
                      <th>Sức chứa</th>
                      <th>Số phòng</th>
                      <th>Mô tả</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.map(room => (
                      <tr key={room.id}>
                        <td>#{room.id}</td>
                        <td style={{ fontWeight: 600 }}>{room.type}</td>
                        <td style={{ color: 'var(--primary)', fontWeight: 700 }}>{parseInt(room.price).toLocaleString('vi-VN')}₫</td>
                        <td>{room.capacity} người</td>
                        <td>{room.quantity} phòng</td>
                        <td style={{ maxWidth: 200, fontSize: 13, color: '#666' }}>{room.description || '—'}</td>
                        <td>
                          <div className="booking-actions">
                            <button className="btn btn--approve" style={{ fontSize: 13 }} onClick={() => openRoomForm(room)}>
                              ✏️ Sửa
                            </button>
                            <button className="btn btn--reject" style={{ fontSize: 13 }} onClick={() => handleDeleteRoom(room.id)}>
                              🗑️ Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Hotel Form Modal ── */}
        {showHotelForm && (
          <div className="qr-modal-overlay" onClick={() => setShowHotelForm(false)}>
            <div className="qr-modal" style={{ maxWidth: 600, maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
              <button className="qr-modal-close" onClick={() => setShowHotelForm(false)}>
                <i className="fas fa-times"></i>
              </button>
              <h3 style={{ marginBottom: 20 }}>{editingHotel ? '✏️ Sửa khách sạn' : '➕ Thêm khách sạn mới'}</h3>
              <form onSubmit={handleHotelSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Tên khách sạn *</label>
                    <input type="text" value={hotelForm.name} onChange={e => setHotelForm({ ...hotelForm, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Thành phố *</label>
                    <input type="text" value={hotelForm.city} onChange={e => setHotelForm({ ...hotelForm, city: e.target.value })} required placeholder="Đà Nẵng, Hà Nội..." />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Địa chỉ cụ thể *</label>
                    <input type="text" value={hotelForm.location} onChange={e => setHotelForm({ ...hotelForm, location: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Số sao</label>
                    <select value={hotelForm.stars} onChange={e => setHotelForm({ ...hotelForm, stars: parseInt(e.target.value) })}>
                      {[1,2,3,4,5].map(s => <option key={s} value={s}>{s} sao</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Giá khởi điểm (VND) *</label>
                    <input type="number" value={hotelForm.price} onChange={e => setHotelForm({ ...hotelForm, price: e.target.value })} required min={0} />
                  </div>
                  <div className="form-group">
                    <label>URL hình ảnh</label>
                    <input type="url" value={hotelForm.image} onChange={e => setHotelForm({ ...hotelForm, image: e.target.value })} placeholder="https://..." />
                  </div>
                </div>
                <div className="form-group">
                  <label>Mô tả</label>
                  <textarea rows={3} value={hotelForm.description} onChange={e => setHotelForm({ ...hotelForm, description: e.target.value })} />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" id="featured" checked={hotelForm.featured} onChange={e => setHotelForm({ ...hotelForm, featured: e.target.checked })} />
                  <label htmlFor="featured" style={{ marginBottom: 0 }}>Hiển thị nổi bật trên trang chủ</label>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                  <button type="submit" className="btn btn--primary">{editingHotel ? 'Lưu thay đổi' : 'Thêm mới'}</button>
                  <button type="button" className="btn btn--outline" onClick={() => setShowHotelForm(false)}>Hủy</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Room Form Modal ── */}
        {showRoomForm && (
          <div className="qr-modal-overlay" onClick={() => setShowRoomForm(false)}>
            <div className="qr-modal" style={{ maxWidth: 500, maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
              <button className="qr-modal-close" onClick={() => setShowRoomForm(false)}>
                <i className="fas fa-times"></i>
              </button>
              <h3 style={{ marginBottom: 20 }}>{editingRoom ? '✏️ Sửa phòng' : '➕ Thêm phòng mới'}</h3>
              <form onSubmit={handleRoomSubmit}>
                <div className="form-group">
                  <label>Khách sạn *</label>
                  <select
                    value={roomForm.hotelId}
                    onChange={e => setRoomForm({ ...roomForm, hotelId: e.target.value })}
                    required
                    disabled={!!editingRoom}
                  >
                    <option value="">Chọn khách sạn...</option>
                    {hotels.map(h => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Loại phòng *</label>
                  <input
                    type="text"
                    value={roomForm.type}
                    onChange={e => setRoomForm({ ...roomForm, type: e.target.value })}
                    placeholder="VD: Deluxe King, Suite Ocean View..."
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Giá/đêm (VND) *</label>
                    <input
                      type="number"
                      value={roomForm.price}
                      onChange={e => setRoomForm({ ...roomForm, price: e.target.value })}
                      min={0}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Sức chứa (người)</label>
                    <input
                      type="number"
                      value={roomForm.capacity}
                      onChange={e => setRoomForm({ ...roomForm, capacity: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Số lượng phòng</label>
                  <input
                    type="number"
                    value={roomForm.quantity}
                    onChange={e => setRoomForm({ ...roomForm, quantity: parseInt(e.target.value) })}
                    min={1}
                  />
                </div>
                <div className="form-group">
                  <label>Mô tả</label>
                  <textarea
                    rows={3}
                    value={roomForm.description}
                    onChange={e => setRoomForm({ ...roomForm, description: e.target.value })}
                    placeholder="Mô tả phòng..."
                  />
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                  <button type="submit" className="btn btn--primary">{editingRoom ? 'Lưu thay đổi' : 'Thêm mới'}</button>
                  <button type="button" className="btn btn--outline" onClick={() => setShowRoomForm(false)}>Hủy</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;