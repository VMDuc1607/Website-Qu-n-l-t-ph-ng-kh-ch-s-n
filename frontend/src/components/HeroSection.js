import React from 'react';
import './HeroSection.css';

function HeroSection({ slides, currentSlide, setCurrentSlide }) {
  return (
    <section className="hero">
      <div className="hero__slider">
        {slides.map((slide, index) => (
          <div
            key={index}
            className={`hero__slide ${index === currentSlide ? 'active' : ''}`}
            style={{
              backgroundImage: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url(${slide.image})`,
            }}
          >
            <div className="container">
              <div className="hero__content">
                <h1>{slide.title}</h1>
                <p>{slide.desc}</p>
              </div>
            </div>
          </div>
        ))}
        <div className="hero__dots">
          {slides.map((_, index) => (
            <span
              key={index}
              className={index === currentSlide ? 'active' : ''}
              onClick={() => setCurrentSlide(index)}
            />
          ))}
        </div>
      </div>

      {/* Search Form */}
      <div className="search-box">
        <div className="container">
          <form className="search-form" onSubmit={(e) => { e.preventDefault(); window.location.href = '/hotels'; }}>
            <div className="search-form__group">
              <label><i className="fas fa-map-marker-alt"></i> Điểm đến</label>
              <input type="text" placeholder="Nhập thành phố, khách sạn..." />
            </div>
            <div className="search-form__group">
              <label><i className="fas fa-calendar-check"></i> Nhận phòng</label>
              <input type="date" />
            </div>
            <div className="search-form__group">
              <label><i className="fas fa-calendar-times"></i> Trả phòng</label>
              <input type="date" />
            </div>
            <div className="search-form__group">
              <label><i className="fas fa-users"></i> Khách</label>
              <select className="search-form__select">
                <option>1 người lớn</option>
                <option selected>2 người lớn</option>
                <option>3 người lớn</option>
                <option>4 người lớn</option>
              </select>
            </div>
            <button type="submit" className="search-form__submit">
              <i className="fas fa-search"></i> Tìm kiếm
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;