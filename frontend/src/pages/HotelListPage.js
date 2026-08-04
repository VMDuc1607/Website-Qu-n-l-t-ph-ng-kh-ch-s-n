import React, { useState, useEffect } from 'react';
import HotelCard from '../components/HotelCard';
import { hotelAPI } from '../services/api';
import './HotelListPage.css';

function HotelListPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [priceFilter, setPriceFilter] = useState('all');
  const [starFilter, setStarFilter] = useState('all');
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHotels = async () => {
      try {
        const res = await hotelAPI.getAll({});
        if (res.data.success) setHotels(res.data.data);
      } catch (err) {
        console.error('Failed to fetch hotels:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHotels();
  }, []);

  const filteredHotels = hotels.filter((hotel) => {
    const matchSearch = hotel.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        hotel.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStar = starFilter === 'all' || parseInt(hotel.stars) === parseInt(starFilter);
    const matchPrice = priceFilter === 'all' ||
      (priceFilter === '1' && hotel.price < 1000000) ||
      (priceFilter === '2' && hotel.price >= 1000000 && hotel.price < 3000000) ||
      (priceFilter === '3' && hotel.price >= 3000000);
    return matchSearch && matchStar && matchPrice;
  });

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '50vh', paddingTop: 200 }}></div>;
  }

  return (
    <div className="hotel-list-page">
      <div className="page-banner">
        <div className="container">
          <h1>Danh sách khách sạn</h1>
          <p>Tìm kiếm và đặt phòng khách sạn phù hợp với bạn</p>
        </div>
      </div>

      <div className="container">
        <div className="hotel-list__filters">
          <div className="filter-group">
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="Tìm kiếm khách sạn..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select value={starFilter} onChange={(e) => setStarFilter(e.target.value)}>
              <option value="all">Tất cả sao</option>
              <option value="5">5 sao</option>
              <option value="4">4 sao</option>
              <option value="3">3 sao</option>
            </select>
          </div>
          <div className="filter-group">
            <select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)}>
              <option value="all">Tất cả giá</option>
              <option value="1">Dưới 1 triệu</option>
              <option value="2">1 - 3 triệu</option>
              <option value="3">Trên 3 triệu</option>
            </select>
          </div>
        </div>

        <div className="hotel-list__results">
          <p className="hotel-list__count">{filteredHotels.length} khách sạn được tìm thấy</p>
          <div className="featured__grid">
            {filteredHotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>
          {filteredHotels.length === 0 && (
            <div className="no-results">
              <i className="fas fa-search"></i>
              <h3>Không tìm thấy kết quả</h3>
              <p>Vui lòng thử lại với từ khóa khác</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default HotelListPage;