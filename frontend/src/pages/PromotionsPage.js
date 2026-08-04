import React, { useState, useEffect } from 'react';
import { promoAPI } from '../services/api';
import PromoCard from '../components/PromoCard';
import './PromotionsPage.css';

function PromotionsPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPromotions = async () => {
      try {
        const res = await promoAPI.getAll();
        if (res.data.success) {
          setPromotions(res.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch promotions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPromotions();
  }, []);

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '50vh', paddingTop: 200 }}></div>;
  }

  return (
    <div className="promotions-page">
      <div className="page-banner">
        <div className="container">
          <h1>Ưu đãi đặc biệt</h1>
          <p>Những khuyến mãi hấp dẫn chỉ có tại eHotel.vn</p>
        </div>
      </div>

      <div className="container">
        {promotions.length === 0 ? (
          <div className="promotions-empty">
            <i className="fas fa-tag"></i>
            <h3>Hiện chưa có ưu đãi nào</h3>
            <p>Vui lòng quay lại sau để xem các chương trình khuyến mãi mới nhất.</p>
          </div>
        ) : (
          <div className="promotions-page__grid">
            {promotions.map((promo) => (
              <PromoCard key={promo.id} promo={promo} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PromotionsPage;