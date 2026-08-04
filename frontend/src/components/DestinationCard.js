import React from 'react';
import { Link } from 'react-router-dom';
import './DestinationCard.css';

function DestinationCard({ destination }) {
  return (
    <Link to={`/hotels?city=${destination.name}`} className="destination-card">
      <img src={destination.image} alt={destination.name} className="destination-card__image" />
      <div className="destination-card__overlay">
        <h3>{destination.name}</h3>
        <p>{(destination.hotelCount || 0).toLocaleString()} khách sạn</p>
      </div>
    </Link>
  );
}

export default DestinationCard;