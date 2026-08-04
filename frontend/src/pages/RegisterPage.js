import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './RegisterPage.css';

function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await register(form.fullName, form.email, form.password, form.phone);
      if (result.success) {
        alert('Đăng ký thành công! Vui lòng đăng nhập.');
        navigate('/login');
      } else {
        setError(result.message || 'Đăng ký thất bại');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="auth-logo">
              <i className="fas fa-hotel"></i> eHotel.vn
            </Link>
            <h2>Đăng ký</h2>
            <p>Tạo tài khoản mới</p>
          </div>

          {error && <div className="auth-error"><i className="fas fa-exclamation-circle"></i> {error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label><i className="fas fa-user"></i> Họ và tên</label>
              <input type="text" name="fullName" value={form.fullName} onChange={handleChange} placeholder="Nhập họ và tên" required />
            </div>
            <div className="form-group">
              <label><i className="fas fa-envelope"></i> Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="Nhập email" required />
            </div>
            <div className="form-group">
              <label><i className="fas fa-phone"></i> Số điện thoại</label>
              <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="Nhập số điện thoại" />
            </div>
            <div className="form-group">
              <label><i className="fas fa-lock"></i> Mật khẩu</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} placeholder="Tạo mật khẩu" required minLength="6" />
            </div>
            <button type="submit" className="btn btn--primary auth-btn" disabled={loading}>
              {loading ? 'Đang xử lý...' : 'Đăng ký'}
            </button>
          </form>

          <div className="auth-footer">
            <p>Đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;