import React, { useState } from 'react';
import { contactAPI } from '../services/api';
import './ContactPage.css';

function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await contactAPI.submit(form);
      if (res.data.success) {
        alert(res.data.message || 'Gửi tin nhắn thành công!');
        setForm({ name: '', email: '', phone: '', message: '' });
      }
    } catch (err) {
      alert('Có lỗi xảy ra. Vui lòng thử lại sau.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="contact-page">
      <div className="page-banner">
        <div className="container">
          <h1>Liên hệ</h1>
          <p>Chúng tôi luôn sẵn sàng hỗ trợ bạn 24/7</p>
        </div>
      </div>

      <div className="container">
        <div className="contact__content">
          <div className="contact__info">
            <h2>Thông tin liên hệ</h2>
            <div className="contact__cards">
              <div className="contact-card">
                <i className="fas fa-phone-alt"></i>
                <h3>Hotline</h3>
                <p>1900 1234 5678</p>
                <span>Hỗ trợ 24/7</span>
              </div>
              <div className="contact-card">
                <i className="fas fa-envelope"></i>
                <h3>Email</h3>
                <p>info@ehotel.vn</p>
                <span>Phản hồi trong 2h</span>
              </div>
              <div className="contact-card">
                <i className="fas fa-map-marker-alt"></i>
                <h3>Địa chỉ</h3>
                <p>123 Nguyễn Huệ</p>
                <span>Quận 1, TP. Hồ Chí Minh</span>
              </div>
              <div className="contact-card">
                <i className="fas fa-clock"></i>
                <h3>Giờ làm việc</h3>
                <p>24/7</p>
                <span>Tất cả các ngày</span>
              </div>
            </div>
          </div>

          <div className="contact__form-wrapper">
            <h2>Gửi tin nhắn cho chúng tôi</h2>
            <form onSubmit={handleSubmit} className="contact__form">
              <div className="form-row">
                <div className="form-group">
                  <label>Họ và tên</label>
                  <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Nhập họ tên" required />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="Nhập email" required />
                </div>
              </div>
              <div className="form-group">
                <label>Số điện thoại</label>
                <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="Nhập số điện thoại" />
              </div>
              <div className="form-group">
                <label>Nội dung</label>
                <textarea name="message" rows="5" value={form.message} onChange={handleChange} placeholder="Nhập nội dung tin nhắn..." required></textarea>
              </div>
              <button type="submit" className="btn btn--primary submit-btn">Gửi tin nhắn</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ContactPage;