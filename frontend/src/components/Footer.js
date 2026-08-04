import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__col">
            <div className="footer__brand">
              <i className="fas fa-hotel"></i>
              <span>eHotel.vn</span>
            </div>
            <p>eHotel.vn là nền tảng đặt phòng khách sạn trực tuyến hàng đầu Việt Nam, với hơn 10,000 khách sạn đối tác trên toàn quốc.</p>
            <div className="footer__social">
              <a href="#"><i className="fab fa-facebook-f"></i></a>
              <a href="#"><i className="fab fa-instagram"></i></a>
              <a href="#"><i className="fab fa-youtube"></i></a>
              <a href="#"><i className="fab fa-tiktok"></i></a>
            </div>
          </div>
          <div className="footer__col">
            <h4>Khám phá</h4>
            <ul>
              <li><Link to="/hotels">Khách sạn</Link></li>
              <li><a href="#">Resort</a></li>
              <li><a href="#">Homestay</a></li>
              <li><a href="#">Villa</a></li>
              <li><a href="#">Tour du lịch</a></li>
            </ul>
          </div>
          <div className="footer__col">
            <h4>Hỗ trợ</h4>
            <ul>
              <li><a href="#">Trung tâm trợ giúp</a></li>
              <li><a href="#">Chính sách hủy phòng</a></li>
              <li><a href="#">Điều khoản sử dụng</a></li>
              <li><a href="#">Chính sách bảo mật</a></li>
              <li><a href="#">Câu hỏi thường gặp</a></li>
            </ul>
          </div>
          <div className="footer__col">
            <h4>Liên hệ</h4>
            <ul className="footer__contact">
              <li><i className="fas fa-map-marker-alt"></i> 123 Nguyễn Huệ, Quận 1, TP.HCM</li>
              <li><i className="fas fa-phone-alt"></i> 1900 1234 5678</li>
              <li><i className="fas fa-envelope"></i> info@ehotel.vn</li>
              <li><i className="fas fa-clock"></i> 24/7 tất cả các ngày</li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <p>&copy; 2026 eHotel.vn. Tất cả quyền được bảo lưu.</p>
          <div className="footer__payments">
            <i className="fab fa-cc-visa"></i>
            <i className="fab fa-cc-mastercard"></i>
            <i className="fab fa-cc-paypal"></i>
            <i className="fab fa-cc-amazon-pay"></i>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;