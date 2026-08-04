import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hotelAPI, bookingAPI, vnpayAPI, momoAPI } from '../services/api';
import './BookingPage.css';

function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [hotel, setHotel] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [preselectedRoomId, setPreselectedRoomId] = useState(searchParams.get('roomId') || null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showVNPayQR, setShowVNPayQR] = useState(false);
  const [showMoMoQR, setShowMoMoQR] = useState(false);
  const [showCashConfirm, setShowCashConfirm] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [paymentUrl, setPaymentUrl] = useState('');
  const [momoPaymentUrl, setMoMoPaymentUrl] = useState('');
  const [momoOrderId, setMoMoOrderId] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    note: '',
    paymentMethod: 'vnpay',
  });

  useEffect(() => {
    const fetchHotel = async () => {
      try {
        const res = await hotelAPI.getById(id);
        if (res.data.success) {
          setHotel(res.data.data);
          if (res.data.data.rooms && res.data.data.rooms.length > 0) {
            // Nếu có roomId từ URL, chọn phòng đó; ngược lại chọn phòng đầu tiên
            const roomFromUrl = res.data.data.rooms.find(r => r.id === parseInt(preselectedRoomId));
            setSelectedRoom(roomFromUrl || res.data.data.rooms[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch hotel:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHotel();
  }, [id]);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        fullName: user.fullName || prev.fullName,
        email: user.email || prev.email,
        phone: user.phone || prev.phone,
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const calculateNights = () => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  const calculateTotal = () => {
    const nights = calculateNights();
    const price = selectedRoom ? selectedRoom.price : (hotel ? hotel.price : 0);
    return nights * price;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRoom) {
      alert('Vui lòng chọn phòng');
      return;
    }
    if (!checkIn || !checkOut) {
      alert('Vui lòng chọn ngày nhận và trả phòng');
      return;
    }
    if (calculateNights() <= 0) {
      alert('Ngày trả phòng phải sau ngày nhận phòng');
      return;
    }
    if (!user) {
      alert('Vui lòng đăng nhập để đặt phòng');
      navigate('/login');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingAPI.create({
        roomId: selectedRoom.id,
        checkIn,
        checkOut,
        guestName: formData.fullName,
        guestEmail: formData.email,
        guestPhone: formData.phone,
        totalPrice: calculateTotal(),
        paymentMethod: formData.paymentMethod,
        note: formData.note,
      });
      if (res.data.success) {
        setBookingId(res.data.bookingId);
        
        // Hiển thị modal thanh toán tương ứng với phương thức đã chọn
        if (formData.paymentMethod === 'vnpay') {
          // Tạo URL thanh toán VNPay
          try {
            const vnpayRes = await vnpayAPI.createPayment({
              bookingId: res.data.bookingId,
              amount: calculateTotal(),
              orderInfo: `Thanh toan dat phong #${res.data.bookingId}`,
            });
            if (vnpayRes.data.success) {
              setPaymentUrl(vnpayRes.data.data.paymentUrl);
              setShowVNPayQR(true);
            } else {
              alert('Không thể tạo yêu cầu thanh toán VNPay. Vui lòng thử lại.');
            }
          } catch (err) {
            console.error('VNPay create payment error:', err);
            alert('Không thể kết nối đến cổng thanh toán. Vui lòng thử lại sau.');
          }
        } else if (formData.paymentMethod === 'momo') {
          // Tạo URL thanh toán MoMo
          try {
            const momoRes = await momoAPI.createPayment({
              bookingId: res.data.bookingId,
              amount: calculateTotal(),
              orderInfo: `Thanh toan dat phong #${res.data.bookingId}`,
            });
            if (momoRes.data.success) {
              setMoMoPaymentUrl(momoRes.data.data.paymentUrl);
              setMoMoOrderId(momoRes.data.data.orderId);
              setShowMoMoQR(true);
            } else {
              alert('Không thể tạo yêu cầu thanh toán MoMo. Vui lòng thử lại.');
            }
          } catch (err) {
            console.error('MoMo create payment error:', err);
            alert('Không thể kết nối đến cổng thanh toán MoMo. Vui lòng thử lại sau.');
          }
        } else if (formData.paymentMethod === 'cash') {
          setShowCashConfirm(true);
        }
      } else {
        alert(res.data.message || 'Đặt phòng thất bại');
      }
    } catch (err) {
      if (err.response?.status === 401) {
        alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        navigate('/login');
      } else {
        alert(err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Poll VNPay transaction status every 5 seconds while modal is open
  useEffect(() => {
    if (!showVNPayQR || !paymentUrl) return;
    
    // Extract txnRef from paymentUrl
    const url = new URL(paymentUrl);
    const txnRef = url.searchParams.get('vnp_TxnRef');
    if (!txnRef) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await vnpayAPI.queryTransaction({ txnRef });
        if (res.data.success && res.data.data.status === 'success') {
          clearInterval(pollInterval);
          setShowVNPayQR(false);
          alert('✅ Thanh toán thành công! Đặt phòng của bạn đã được xác nhận.');
          navigate('/account');
        }
      } catch (err) {
        // Silent fail - keep polling
        console.log('Polling VNPay status...');
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [showVNPayQR, paymentUrl, navigate]);

  const handleVNPayDone = () => {
    setShowVNPayQR(false);
    alert('Cảm ơn bạn! Đặt phòng thành công. Vui lòng chờ xác nhận từ hệ thống.');
    navigate('/account');
  };

  // Poll MoMo transaction status every 5 seconds while modal is open
  useEffect(() => {
    if (!showMoMoQR || !momoOrderId) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await momoAPI.queryTransaction({ orderId: momoOrderId });
        if (res.data.success && res.data.data.status === 'success') {
          clearInterval(pollInterval);
          setShowMoMoQR(false);
          alert('✅ Thanh toán MoMo thành công! Đặt phòng của bạn đã được xác nhận.');
          navigate('/account');
        }
      } catch (err) {
        // Silent fail - keep polling
        console.log('Polling MoMo status...');
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [showMoMoQR, momoOrderId, navigate]);

  const handleMoMoDone = () => {
    setShowMoMoQR(false);
    alert('Cảm ơn bạn! Đặt phòng thành công. Vui lòng chờ xác nhận từ hệ thống.');
    navigate('/account');
  };

  const handleCashDone = () => {
    setShowCashConfirm(false);
    alert('Cảm ơn bạn! Đặt phòng thành công. Vui lòng thanh toán khi nhận phòng.');
    navigate('/account');
  };

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '50vh', paddingTop: 200 }}></div>;
  }

  if (!hotel) {
    return (
      <div className="booking-page" style={{ textAlign: 'center', paddingTop: 200 }}>
        <h2>Không tìm thấy khách sạn</h2>
        <Link to="/hotels" className="btn btn--primary" style={{ marginTop: 20 }}>Quay lại danh sách</Link>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <div className="page-banner">
        <div className="container">
          <h1>Đặt phòng</h1>
          <p>Hoàn tất thông tin để đặt phòng khách sạn</p>
        </div>
      </div>

      <div className="container">
        <div className="booking__content">
          <div className="booking__form">
            <h2>Thông tin khách hàng</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Họ và tên</label>
                  <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Nhập họ và tên" required />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Nhập email" required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Số điện thoại</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="Nhập số điện thoại" required />
                </div>
                <div className="form-group">
                  <label>Phương thức thanh toán</label>
                  <select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange}>
                    <option value="vnpay">VNPay</option>
                    <option value="momo">Ví MoMo</option>
                    <option value="cash">Thanh toán tại khách sạn</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nhận phòng</label>
                  <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Trả phòng</label>
                  <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
                </div>
              </div>
              {hotel.rooms && hotel.rooms.length > 0 && (
                <div className="form-group">
                  <label>Chọn loại phòng</label>
                  <div className="rooms-list">
                    {hotel.rooms.map((room) => (
                      <div
                        key={room.id}
                        className={`room-card ${selectedRoom && selectedRoom.id === room.id ? 'selected' : ''}`}
                        onClick={() => setSelectedRoom(room)}
                      >
                        <div className="room-card__info">
                          <h3>{room.type}</h3>
                          <p><i className="fas fa-user"></i> Tối đa {room.capacity} người</p>
                        </div>
                        <div className="room-card__price">
                          <span className="amount">{parseInt(room.price).toLocaleString('vi-VN')}₫</span>
                          <span className="night">/ đêm</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="form-group">
                <label>Ghi chú</label>
                <textarea name="note" rows="4" value={formData.note} onChange={handleChange} placeholder="Yêu cầu đặc biệt (nếu có)"></textarea>
              </div>
              <button type="submit" className="btn btn--primary submit-btn" disabled={submitting}>
                {submitting ? 'Đang xử lý...' : 'Xác nhận đặt phòng'}
              </button>
            </form>
          </div>

          {/* VNPay QR Code Modal */}
          {showVNPayQR && (
            <div className="qr-modal-overlay" onClick={() => setShowVNPayQR(false)}>
              <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
                <button className="qr-modal-close" onClick={() => setShowVNPayQR(false)}>
                  <i className="fas fa-times"></i>
                </button>
                <div className="qr-modal__header">
                  <i className="fas fa-check-circle qr-modal__success-icon"></i>
                  <h3>Đặt phòng thành công!</h3>
                  <p className="qr-modal__booking-id">Mã đặt phòng: <strong>#{bookingId}</strong></p>
                </div>
                <p className="qr-modal-amount">
                  Số tiền cần thanh toán: <strong>{calculateTotal().toLocaleString('vi-VN')}₫</strong>
                </p>
                <div className="qr-modal__vnpay-label">
                  <img 
                    src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-VNPay.png" 
                    alt="VNPay" 
                    className="vnpay-logo"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                  <span>Quét mã QR để thanh toán qua VNPay</span>
                </div>
                <div className="qr-modal-image">
                  <img
                    src={`https://img.vietqr.io/image/vietcombank-12345678901-qr_only.png?amount=${calculateTotal()}&addInfo=Dat%20phong%20%23${bookingId}%20${encodeURIComponent(hotel?.name || '')}&accountName=Cty%20CP%20eHotel`}
                    alt="Mã QR VNPay"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.style.display = 'none';
                      document.getElementById('qr-vnpay-fallback').style.display = 'block';
                    }}
                  />
                  <div id="qr-vnpay-fallback" className="qr-fallback" style={{ display: 'none' }}>
                    <i className="fas fa-qrcode"></i>
                    <p>Không thể tải mã QR. Vui lòng thử lại sau.</p>
                  </div>
                </div>
                <div className="qr-modal-info">
                  <p><i className="fas fa-university"></i> Ngân hàng: <strong>Vietcombank</strong></p>
                  <p><i className="fas fa-user"></i> Chủ tài khoản: <strong>Công ty CP eHotel</strong></p>
                  <p><i className="fas fa-credit-card"></i> Số tài khoản: <strong>1234 5678 9012</strong></p>
                  <p><i className="fas fa-comment"></i> Nội dung CK: <strong>Dat phong #{bookingId} {hotel?.name || ''}</strong></p>
                </div>
                {paymentUrl && (
                  <a
                    href={paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--outline"
                    style={{ width: '100%', marginBottom: 10 }}
                  >
                    <i className="fas fa-external-link-alt"></i> Mở cổng thanh toán VNPay
                  </a>
                )}
                <div className="qr-modal__actions">
                  <button className="btn btn--primary" onClick={handleVNPayDone}>
                    <i className="fas fa-check"></i> Đã thanh toán xong
                  </button>
                  <button className="btn btn--outline" onClick={() => { setShowVNPayQR(false); navigate('/account'); }}>
                    Thanh toán sau
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MoMo Payment Modal */}
          {showMoMoQR && (
            <div className="qr-modal-overlay" onClick={() => setShowMoMoQR(false)}>
              <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
                <button className="qr-modal-close" onClick={() => setShowMoMoQR(false)}>
                  <i className="fas fa-times"></i>
                </button>
                <div className="qr-modal__header">
                  <i className="fas fa-check-circle qr-modal__success-icon"></i>
                  <h3>Đặt phòng thành công!</h3>
                  <p className="qr-modal__booking-id">Mã đặt phòng: <strong>#{bookingId}</strong></p>
                </div>
                <p className="qr-modal-amount">
                  Số tiền cần thanh toán: <strong>{calculateTotal().toLocaleString('vi-VN')}₫</strong>
                </p>
                <div className="qr-modal__vnpay-label">
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png" 
                    alt="MoMo" 
                    className="vnpay-logo"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                  <span>Thanh toán qua Ví MoMo</span>
                </div>
                <div className="momo-payment-content">
                  <div className="momo-payment-icon">
                    <i className="fas fa-mobile-alt"></i>
                  </div>
                  <p className="momo-payment-desc">
                    Nhấn nút bên dưới để mở ứng dụng MoMo và hoàn tất thanh toán
                  </p>
                  {momoPaymentUrl && (
                    <a
                      href={momoPaymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--primary"
                      style={{ width: '100%', marginBottom: 10 }}
                    >
                      <i className="fas fa-external-link-alt"></i> Mở MoMo App
                    </a>
                  )}
                </div>
                <div className="qr-modal-info">
                  <p><i className="fas fa-wallet"></i> Ví MoMo: <strong>0901 234 567</strong></p>
                  <p><i className="fas fa-user"></i> Chủ tài khoản: <strong>Công ty CP eHotel</strong></p>
                  <p><i className="fas fa-hashtag"></i> Mã đơn hàng: <strong>{momoOrderId}</strong></p>
                </div>
                <div className="qr-modal__actions">
                  <button className="btn btn--primary" onClick={handleMoMoDone}>
                    <i className="fas fa-check"></i> Đã thanh toán xong
                  </button>
                  <button className="btn btn--outline" onClick={() => { setShowMoMoQR(false); navigate('/account'); }}>
                    Thanh toán sau
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Cash Payment Confirmation Modal */}
          {showCashConfirm && (
            <div className="qr-modal-overlay" onClick={() => setShowCashConfirm(false)}>
              <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
                <button className="qr-modal-close" onClick={() => setShowCashConfirm(false)}>
                  <i className="fas fa-times"></i>
                </button>
                <div className="qr-modal__header">
                  <i className="fas fa-check-circle qr-modal__success-icon"></i>
                  <h3>Đặt phòng thành công!</h3>
                  <p className="qr-modal__booking-id">Mã đặt phòng: <strong>#{bookingId}</strong></p>
                </div>
                <div className="cash-payment-icon">
                  <i className="fas fa-money-bill-wave"></i>
                </div>
                <p className="qr-modal-amount">
                  Số tiền cần thanh toán: <strong>{calculateTotal().toLocaleString('vi-VN')}₫</strong>
                </p>
                <div className="cash-payment-info">
                  <p><i className="fas fa-hotel"></i> Thanh toán trực tiếp tại quầy lễ tân khi nhận phòng</p>
                  <p><i className="fas fa-clock"></i> Giờ nhận phòng: <strong>14:00</strong> - Giờ trả phòng: <strong>12:00</strong></p>
                  <p><i className="fas fa-id-card"></i> Vui lòng mang theo CMND/CCCD khi nhận phòng</p>
                  <p><i className="fas fa-info-circle"></i> Đặt phòng sẽ được giữ đến <strong>18:00</strong> ngày nhận phòng</p>
                </div>
                <div className="qr-modal__actions">
                  <button className="btn btn--primary" onClick={handleCashDone}>
                    <i className="fas fa-check"></i> Xác nhận
                  </button>
                  <button className="btn btn--outline" onClick={() => { setShowCashConfirm(false); navigate('/account'); }}>
                    Xem đơn đặt phòng
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="booking__summary">
            <h3>Chi tiết đặt phòng</h3>
            <div className="summary-card">
              <img src={hotel.image} alt={hotel.name} />
              <div className="summary-info">
                <h4>{hotel.name}</h4>
                <p><i className="fas fa-map-marker-alt"></i> {hotel.location}, {hotel.city}</p>
                <div className="summary-dates">
                  <div>
                    <span className="label">Nhận phòng</span>
                    <span className="value">{checkIn || 'Chưa chọn'}</span>
                  </div>
                  <div>
                    <span className="label">Trả phòng</span>
                    <span className="value">{checkOut || 'Chưa chọn'}</span>
                  </div>
                </div>
                <div className="summary-room">
                  <span className="label">Phòng</span>
                  <span className="value">{selectedRoom ? selectedRoom.type : 'Chưa chọn'} - {calculateNights()} đêm</span>
                </div>
                <div className="summary-total">
                  <span>Tổng cộng</span>
                  <span className="total-price">{calculateTotal().toLocaleString('vi-VN')}₫</span>
                </div>
              </div>
            </div>
            <div className="summary-note">
              <i className="fas fa-info-circle"></i>
              <div className="summary-note__content">
                <h4>Lưu ý khi đặt phòng</h4>
                <ul>
                  <li>Hủy phòng miễn phí trước <strong>24h</strong> nhận phòng</li>
                  <li>Giờ nhận phòng: <strong>14:00</strong> - Giờ trả phòng: <strong>12:00</strong></li>
                  <li>Vui lòng mang theo <strong>CMND/CCCD</strong> khi nhận phòng</li>
                  <li>Đặt phòng sẽ được giữ đến <strong>18:00</strong> ngày nhận phòng</li>
                  <li>Thanh toán qua VNPay/MoMo hoặc trực tiếp tại khách sạn</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookingPage;