import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingAPI } from '../services/api';
import './UserDashboard.css';

function UserDashboard() {
  const { user, logout } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await bookingAPI.getMyBookings();
        if (res.data.success) {
          setBookings(res.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch bookings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Bạn có chắc muốn hủy đặt phòng này?')) return;
    setCancellingId(id);
    try {
      await bookingAPI.cancel(id);
      setBookings(bookings.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
      alert('Đã hủy đặt phòng');
    } catch (err) {
      alert(err.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="user-page">
      <div className="page-banner">
        <div className="container">
          <h1>Tài khoản của tôi</h1>
          <p>Quản lý đặt phòng và thông tin cá nhân</p>
        </div>
      </div>

      <div className="container">
        <div className="user__header">
          <div className="user__info">
            <h2>Xin chào, {user?.fullName}</h2>
            <p>{user?.email}</p>
          </div>
          <button onClick={logout} className="btn btn--outline">Đăng xuất</button>
        </div>

        <div className="user__bookings">
          <h2>Đặt phòng của tôi</h2>
          {loading ? (
            <div className="loading-spinner" style={{ minHeight: 200 }}></div>
          ) : bookings.length === 0 ? (
            <div className="no-data">
              <i className="fas fa-calendar-times"></i>
              <h3>Bạn chưa có đặt phòng nào</h3>
              <p>Hãy đặt phòng khách sạn để bắt đầu</p>
              <Link to="/hotels" className="btn btn--primary">Tìm khách sạn</Link>
            </div>
          ) : (
            <div className="bookings-list">
              {bookings.map((booking) => (
                <div key={booking.id} className="booking-item">
                  <div className="booking-item__image">
                    <img src={booking.image} alt={booking.hotelName} />
                  </div>
                  <div className="booking-item__info">
                    <h3>{booking.hotelName}</h3>
                    <p><i className="fas fa-map-marker-alt"></i> {booking.location}</p>
                    <p><i className="fas fa-bed"></i> {booking.roomType}</p>
                    <div className="booking-item__dates">
                      <div>
                        <span className="label">Nhận phòng</span>
                        <span className="value">{booking.checkIn}</span>
                      </div>
                      <div>
                        <span className="label">Trả phòng</span>
                        <span className="value">{booking.checkOut}</span>
                      </div>
                    </div>
                  </div>
                  <div className="booking-item__price">
                    <span className="amount">{parseInt(booking.totalPrice).toLocaleString('vi-VN')}₫</span>
                    <span className={`status-badge status-${booking.status}`}>
                      {booking.status === 'pending' && 'Chờ xác nhận'}
                      {booking.status === 'confirmed' && 'Đã xác nhận'}
                      {booking.status === 'cancelled' && 'Đã hủy'}
                      {booking.status === 'completed' && 'Hoàn thành'}
                    </span>
                    <span className={`payment-badge payment-${booking.payment_status || 'pending'}`}>
                      {booking.paymentMethod === 'vnpay' && 'VNPay'}
                      {booking.paymentMethod === 'momo' && 'MoMo'}
                      {booking.paymentMethod === 'cash' && 'Tiền mặt'}
                      {!booking.paymentMethod && 'Chưa chọn'}
                      {' - '}
                      {booking.payment_status === 'paid' && 'Đã thanh toán'}
                      {booking.payment_status === 'pending' && 'Chưa thanh toán'}
                      {booking.payment_status === 'failed' && 'Thanh toán thất bại'}
                      {booking.payment_status === 'refunded' && 'Đã hoàn tiền'}
                    </span>
                    {booking.status === 'pending' && (
                      <button
                        className="btn btn--cancel"
                        onClick={() => handleCancel(booking.id)}
                        disabled={cancellingId === booking.id}
                        style={{ marginTop: 8 }}
                      >
                        {cancellingId === booking.id ? 'Đang xử lý...' : 'Hủy đặt phòng'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserDashboard;