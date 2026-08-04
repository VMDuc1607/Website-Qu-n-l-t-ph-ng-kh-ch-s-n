import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection';
import DestinationCard from '../components/DestinationCard';
import PromoCard from '../components/PromoCard';
import HotelCard from '../components/HotelCard';
import TestimonialSlider from '../components/TestimonialSlider';
import { hotelAPI, promoAPI, testimonialAPI } from '../services/api';
import './HomePage.css';

function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [destinations, setDestinations] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [featuredHotels, setFeaturedHotels] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  const heroSlides = [
    { title: 'Khám phá kỳ nghỉ tuyệt vời', desc: 'Đặt phòng khách sạn với giá tốt nhất tại hơn 10,000 điểm đến trên toàn quốc', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600' },
    { title: 'Trải nghiệm đẳng cấp', desc: 'Hơn 5,000 khách sạn 5 sao với dịch vụ cao cấp đang chờ đón bạn', image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1600' },
    { title: 'Tiết kiệm hơn với eHotel', desc: 'Giảm đến 50% cho các đặt phòng sớm. Ưu đãi độc quyền mỗi ngày', image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1600' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [destRes, promoRes, hotelRes, testimonialRes] = await Promise.all([
          hotelAPI.getDestinations(),
          promoAPI.getAll(),
          hotelAPI.getFeatured(),
          testimonialAPI.getAll(),
        ]);
        if (destRes.data.success) setDestinations(destRes.data.data);
        if (promoRes.data.success) setPromotions(promoRes.data.data);
        if (hotelRes.data.success) setFeaturedHotels(hotelRes.data.data);
        if (testimonialRes.data.success) setTestimonials(testimonialRes.data.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '100vh', paddingTop: 72 }}></div>;
  }

  return (
    <div className="home-page">
      <HeroSection slides={heroSlides} currentSlide={currentSlide} setCurrentSlide={setCurrentSlide} />

      {/* Destinations Section */}
      <section className="section destinations">
        <div className="container">
          <div className="section__header">
            <h2>Điểm đến phổ biến</h2>
            <p>Khám phá những điểm đến được yêu thích nhất tại Việt Nam</p>
          </div>
          <div className="destinations__grid">
            {destinations.map((dest) => (
              <DestinationCard key={dest.id} destination={dest} />
            ))}
          </div>
        </div>
      </section>

      {/* Promotions Section */}
      <section id="promotions" className="section promotions">
        <div className="container">
          <div className="section__header">
            <h2>Ưu đãi đặc biệt</h2>
            <p>Những khuyến mãi hấp dẫn chỉ có tại eHotel.vn</p>
          </div>
          <div className="promotions__grid">
            {promotions.map((promo) => (
              <PromoCard key={promo.id} promo={promo} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="section featured">
        <div className="container">
          <div className="section__header">
            <h2>Khách sạn nổi bật</h2>
            <p>Những khách sạn được khách hàng đánh giá cao nhất</p>
          </div>
          <div className="featured__grid">
            {featuredHotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>
          <div className="text-center" style={{ marginTop: 40, textAlign: 'center' }}>
            <Link to="/hotels" className="btn btn--primary" style={{ padding: '12px 40px', fontSize: 16 }}>
              Xem tất cả khách sạn
            </Link>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="services">
        <div className="container">
          <div className="section__header">
            <h2>Tại sao chọn eHotel.vn?</h2>
            <p>Chúng tôi mang đến trải nghiệm đặt phòng tốt nhất cho bạn</p>
          </div>
          <div className="services__grid">
            {[
              { icon: 'fa-tag', title: 'Giá tốt nhất', desc: 'Cam kết hoàn tiền chênh lệch nếu bạn tìm thấy giá rẻ hơn' },
              { icon: 'fa-shield-alt', title: 'Thanh toán an toàn', desc: 'Bảo mật thông tin tuyệt đối với mã hóa SSL 256-bit' },
              { icon: 'fa-headset', title: 'Hỗ trợ 24/7', desc: 'Đội ngũ hỗ trợ khách hàng luôn sẵn sàng giúp đỡ bạn' },
              { icon: 'fa-check-circle', title: 'Đặt phòng dễ dàng', desc: 'Quy trình đặt phòng nhanh chóng chỉ với vài cú nhấp chuột' },
            ].map((svc, i) => (
              <div key={i} className="service-card">
                <div className="service-card__icon"><i className={`fas ${svc.icon}`}></i></div>
                <h3>{svc.title}</h3>
                <p>{svc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials from database */}
      {testimonials.length > 0 && (
        <section className="section testimonials">
          <div className="container">
            <div className="section__header">
              <h2>Khách hàng nói gì về chúng tôi</h2>
              <p>Những đánh giá chân thực từ khách hàng đã sử dụng dịch vụ</p>
            </div>
            <TestimonialSlider testimonials={testimonials} />
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="newsletter">
        <div className="container">
          <div className="newsletter__wrapper">
            <div className="newsletter__content">
              <h2>Đăng ký nhận ưu đãi</h2>
              <p>Nhận thông tin khuyến mãi và ưu đãi đặc biệt qua email</p>
            </div>
            <form className="newsletter__form" onSubmit={(e) => { e.preventDefault(); alert('Đăng ký thành công!'); }}>
              <input type="email" placeholder="Nhập email của bạn..." required />
              <button type="submit">Đăng ký</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;