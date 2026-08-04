import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import './LoginPage.css';

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: nhập email, 2: nhập mã + mật khẩu mới
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendCode = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword(email);
      if (res.data.success) {
        // Trong demo, hiển thị mã ở console + response
        if (res.data.demoResetCode) {
          setDemoCode(res.data.demoResetCode);
        }
        setSuccess(res.data.message);
        setStep(2);
      } else {
        setError(res.data.message || 'Có lỗi xảy ra');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.resetPassword({ email, resetCode, newPassword });
      if (res.data.success) {
        setSuccess(res.data.message);
        setTimeout(() => navigate('/login'), 1500);
      } else {
        setError(res.data.message || 'Có lỗi xảy ra');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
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
            <h2>{step === 1 ? 'Quên mật khẩu' : 'Đặt lại mật khẩu'}</h2>
            <p>{step === 1 ? 'Nhập email để nhận mã xác nhận' : 'Nhập mã xác nhận và mật khẩu mới'}</p>
          </div>

          {error && <div className="auth-error"><i className="fas fa-exclamation-circle"></i> {error}</div>}
          {success && <div className="auth-success"><i className="fas fa-check-circle"></i> {success}</div>}

          {demoCode && (
            <div className="auth-demo">
              <p><strong>Demo Mode:</strong> Mã xác nhận của bạn là <code>{demoCode}</code></p>
              <p className="auth-hint">(Trong production, mã sẽ được gửi qua email)</p>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleSendCode} className="auth-form">
              <div className="form-group">
                <label><i className="fas fa-envelope"></i> Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email đã đăng ký"
                  required
                />
              </div>
              <button type="submit" className="btn btn--primary auth-btn" disabled={loading}>
                {loading ? 'Đang gửi...' : 'Gửi mã xác nhận'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="auth-form">
              <div className="form-group">
                <label><i className="fas fa-key"></i> Mã xác nhận</label>
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Nhập mã 6 chữ số"
                  required
                  maxLength={6}
                />
              </div>
              <div className="form-group">
                <label><i className="fas fa-lock"></i> Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                  required
                  minLength={6}
                />
              </div>
              <div className="form-group">
                <label><i className="fas fa-lock"></i> Xác nhận mật khẩu</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                  minLength={6}
                />
              </div>
              <button type="submit" className="btn btn--primary auth-btn" disabled={loading}>
                {loading ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
              </button>
              <button type="button" className="btn btn--outline auth-btn" style={{ marginTop: 10 }} onClick={() => { setStep(1); setSuccess(''); setDemoCode(''); }}>
                <i className="fas fa-arrow-left"></i> Quay lại
              </button>
            </form>
          )}

          <div className="auth-footer">
            <p>Nhớ mật khẩu? <Link to="/login">Đăng nhập</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;