import React from 'react';
import './PromoCard.css';

function PromoCard({ promo }) {
  const formatPrice = (price) => {
    return parseInt(price).toLocaleString('vi-VN') + '₫';
  };

  return (
    <div className="promo-card">
      <div className="promo-card__image">
        <img src={promo.image} alt={promo.title} />
      </div>
      <div className="promo-card__body">
        <span className="promo-card__tag">{promo.tag}</span>
        <h3>{promo.title}</h3>
        <p>{promo.description}</p>
        <div className="promo-card__price">
          <span className="promo-card__old-price">{formatPrice(promo.oldPrice)}</span>
          <span className="promo-card__new-price">{formatPrice(promo.newPrice)}</span>
        </div>
        <a href="#!" className="promo-card__link">
          Đặt ngay <i className="fas fa-arrow-right"></i>
        </a>
      </div>
    </div>
  );
}

export default PromoCard;