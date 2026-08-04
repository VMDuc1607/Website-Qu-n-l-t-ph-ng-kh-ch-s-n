import React from 'react';
import { Link } from 'react-router-dom';
import './HotelCard.css';

function HotelCard({ hotel }) {
  const formatPrice = (price) => {
    return parseInt(price).toLocaleString('vi-VN') + '₫';
  };

  // Parse amenities if it's a JSON string from the database
  let amenities = hotel.amenities;
  if (typeof amenities === 'string') {
    try {
      amenities = JSON.parse(amenities);
    } catch (e) {
      amenities = [];
    }
  }

  return (
    <div className="hotel-card">
      <div className="hotel-card__image">
        <img src={hotel.image} alt={hotel.name} />
        <span className="hotel-card__rating">
          <i className="fas fa-star"></i> {hotel.rating}
        </span>
        <button className="hotel-card__wishlist">
          <i className="far fa-heart"></i>
        </button>
      </div>
      <div className="hotel-card__body">
        <p className="hotel-card__location">
          <i className="fas fa-map-marker-alt"></i> {hotel.location}
        </p>
        <h3>{hotel.name}</h3>
        <div className="hotel-card__stars">
          {[...Array(parseInt(hotel.stars) || 0)].map((_, i) => (
            <i key={i} className="fas fa-star"></i>
          ))}
        </div>
        <div className="hotel-card__amenities">
          {amenities.map((a, i) => (
            <span key={i}>{a}</span>
          ))}
        </div>
        <div className="hotel-card__footer">
          <div className="hotel-card__price">
            <span className="from">Chỉ từ</span>
            <span className="amount">{formatPrice(hotel.price)}</span>
            <span className="night">/ đêm</span>
          </div>
          <Link to={`/hotels/${hotel.id}`} className="hotel-card__btn">
            Đặt ngay
          </Link>
        </div>
      </div>
    </div>
  );
}

export default HotelCard;