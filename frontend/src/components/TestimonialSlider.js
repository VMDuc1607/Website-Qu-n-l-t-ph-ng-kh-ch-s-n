import React, { useState } from 'react';
import './TestimonialSlider.css';

function TestimonialSlider({ testimonials }) {
  const [current, setCurrent] = useState(0);

  const next = () => setCurrent((prev) => (prev + 1) % testimonials.length);
  const prev = () => setCurrent((prev) => (prev - 1 + testimonials.length) % testimonials.length);

  const t = testimonials[current];

  return (
    <div className="testimonials__wrapper">
      <div className="testimonial-card active">
        <div className="testimonial-card__avatar">
          <img src={t.avatar} alt={t.name} />
        </div>
        <div className="testimonial-card__stars">
          {[...Array(5)].map((_, i) => (
            <i key={i} className={`fas fa-star${i < t.rating ? '' : ' far'}`}></i>
          ))}
        </div>
        <blockquote>"{t.text}"</blockquote>
        <p className="testimonial-card__name">{t.name}</p>
        <p className="testimonial-card__info">{t.info}</p>
      </div>
      <div className="testimonials__controls">
        <button className="testimonial-btn" onClick={prev}><i className="fas fa-chevron-left"></i></button>
        <div className="testimonials__dots">
          {testimonials.map((_, i) => (
            <span key={i} className={i === current ? 'active' : ''} onClick={() => setCurrent(i)} />
          ))}
        </div>
        <button className="testimonial-btn" onClick={next}><i className="fas fa-chevron-right"></i></button>
      </div>
    </div>
  );
}

export default TestimonialSlider;