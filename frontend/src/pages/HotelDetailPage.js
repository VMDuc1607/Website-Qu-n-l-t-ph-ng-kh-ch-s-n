import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { hotelAPI } from '../services/api';
import './HotelDetailPage.css';

function HotelDetailPage() {
  const { id } = useParams();
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [mainImage, setMainImage] = useState(0);

  useEffect(() => {
    const fetchHotel = async () => {
      try {
        const res = await hotelAPI.getById(id);
        if (res.data.success) {
          setHotel(res.data.data);
          if (res.data.data.rooms && res.data.data.rooms.length > 0) {
            setSelectedRoom(res.data.data.rooms[0]);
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

  const formatPrice = (price) => parseInt(price).toLocaleString('vi-VN') + '₫';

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

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '50vh', paddingTop: 200 }}></div>;
  }

  if (!hotel) {
    return (
      <div className="hotel-detail-page" style={{ textAlign: 'center', paddingTop: 200 }}>
        <h2>Không tìm thấy khách sạn</h2>
        <Link to="/hotels" className="btn btn--primary" style={{ marginTop: 20 }}>Quay lại danh sách</Link>
      </div>
    );
  }

  // Parse amenities
  let amenities = hotel.amenities || [];
  if (typeof amenities === 'string') {
    try { amenities = JSON.parse(amenities); } catch (e) { amenities = []; }
  }

  const images = hotel.images && hotel.images.length > 0
    ? hotel.images.map(img => img.imageUrl || img)
    : [hotel.image];

  return (
    <div className="hotel-detail-page">
      <div className="container">
        {/* Gallery */}
        <div className="hotel-detail__gallery">
          <div className="gallery-main">
            <img src={images[mainImage]} alt={hotel.name} />
          </div>
          <div className="gallery-thumbs">
            {images.map((img, i) => (
              <img key={i} src={img} alt="" className={i === mainImage ? 'active' : ''} onClick={() => setMainImage(i)} />
            ))}
          </div>
        </div>

        <div className="hotel-detail__content">
          <div className="hotel-detail__info">
            <div className="hotel-detail__header">
              <div>
                <h1>{hotel.name}</h1>
                <p className="hotel-detail__location">
                  <i className="fas fa-map-marker-alt"></i> {hotel.location}, {hotel.city}
                </p>
                <div className="hotel-card__stars">
                  {[...Array(parseInt(hotel.stars) || 0)].map((_, i) => (<i key={i} className="fas fa-star"></i>))}
                </div>
              </div>
              <div className="hotel-detail__rating">
                <span className="rating-badge">{hotel.rating}</span>
                <span>Tuyệt vời</span>
              </div>
            </div>

            <div className="hotel-detail__desc">
              <h2>Giới thiệu</h2>
              <p>{hotel.description}</p>
            </div>

            <div className="hotel-detail__amenities">
              <h2>Tiện nghi</h2>
              <div className="amenities-list">
                {amenities.map((a, i) => (
                  <span key={i}><i className="fas fa-check-circle"></i> {a}</span>
                ))}
              </div>
            </div>

            {/* Room Selection */}
            {hotel.rooms && hotel.rooms.length > 0 && (
              <div className="hotel-detail__rooms">
                <h2>Chọn loại phòng</h2>
                <div className="rooms-list">
                  {hotel.rooms.map((room, i) => (
                    <div key={i} className={`room-card ${selectedRoom && selectedRoom.id === room.id ? 'selected' : ''}`} onClick={() => setSelectedRoom(room)}>
                      <div className="room-card__info">
                        <h3>{room.type}</h3>
                        <p><i className="fas fa-user"></i> Tối đa {room.capacity} người</p>
                      </div>
                      <div className="room-card__price">
                        <span className="amount">{formatPrice(room.price)}</span>
                        <span className="night">/ đêm</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Booking Sidebar */}
          <div className="hotel-detail__booking">
            <div className="booking-sidebar">
              <h3>{formatPrice(selectedRoom ? selectedRoom.price : hotel.price)} <span>/ đêm</span></h3>
              
              <div className="booking-dates">
                <div className="date-field">
                  <label>Nhận phòng</label>
                  <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
                </div>
                <div className="date-field">
                  <label>Trả phòng</label>
                  <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
                </div>
              </div>

              <div className="booking-total">
                <span>Tổng tiền ({calculateNights()} đêm)</span>
                <span className="total-amount">
                  {calculateNights() > 0
                    ? formatPrice(calculateTotal())
                    : formatPrice(selectedRoom ? selectedRoom.price : hotel.price)}
                </span>
              </div>

              <Link
                to={`/booking/${hotel.id}?checkIn=${checkIn || ''}&checkOut=${checkOut || ''}&roomId=${selectedRoom?.id || ''}`}
                className="btn btn--primary booking-btn"
              >
                Đặt phòng ngay
              </Link>
              <p className="booking-note">Bạn sẽ không bị tính phí ngay</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HotelDetailPage;