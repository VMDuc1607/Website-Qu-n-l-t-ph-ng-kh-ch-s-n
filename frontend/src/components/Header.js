import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Header.css';

function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container">
        <div className="header__wrapper">
          <Link to="/" className="header__logo">
            <i className="fas fa-hotel"></i>
            <span>eHotel.vn</span>
          </Link>

          <nav className={`header__nav ${menuOpen ? 'open' : ''}`}>
            <ul className="header__menu">
              <li><Link to="/" className={location.pathname === '/' ? 'active' : ''}>Trang chủ</Link></li>
              <li><Link to="/hotels" className={location.pathname.includes('/hotels') ? 'active' : ''}>Khách sạn</Link></li>
              <li><Link to="/promotions" className={location.pathname === '/promotions' ? 'active' : ''}>Khuyến mãi</Link></li>
              <li><Link to="/contact" className={location.pathname === '/contact' ? 'active' : ''}>Liên hệ</Link></li>
              {isAdmin && <li><Link to="/admin" className={location.pathname === '/admin' ? 'active' : ''}>Admin</Link></li>}
            </ul>
          </nav>

          <div className="header__actions">
            {user ? (
              <>
                <span className="header__user">
                  <i className="fas fa-user-circle"></i> {user.fullName}
                </span>
                {isAdmin ? (
                  <Link to="/admin" className="btn btn--outline">Admin</Link>
                ) : (
                  <Link to="/account" className="btn btn--outline">Tài khoản</Link>
                )}
                <button onClick={handleLogout} className="btn btn--primary">Đăng xuất</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--outline">Đăng nhập</Link>
                <Link to="/register" className="btn btn--primary">Đăng ký</Link>
              </>
            )}
            <button className="header__toggle" onClick={() => setMenuOpen(!menuOpen)}>
              <i className={`fas ${menuOpen ? 'fa-times' : 'fa-bars'}`}></i>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;