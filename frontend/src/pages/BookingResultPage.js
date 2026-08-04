import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { vnpayAPI } from '../services/api';
import './BookingResultPage.css';

function BookingResultPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const success = searchParams.get('success') === 'true';
  const txnRef = searchParams.get('txnRef');
  const responseCode = searchParams.get('responseCode');

  useEffect(() => {
    if (txnRef) {
      // Tra cứu trạng thái giao dịch từ backend
      const checkTransaction = async () => {
        try {
          const res = await vnpayAPI.queryTransaction({ txnRef });
          if (res.data.success) {
            setResult(res.data.data);
          }
        } catch (err) {
          console.error('Query transaction error:', err);
          setError('Không thể tra cứu trạng thái giao dịch');
        } finally {
          setLoading(false);
        }
      };
      checkTransaction();
    } else {
      setLoading(false);
      setError('Không tìm thấy thông tin giao dịch');
    }
  }, [txnRef]);

  const getMessage = () => {
    if (loading) return '';
    if (success) return 'Thanh toán thành công!';
    if (responseCode === '24') return 'Giao dịch đã bị hủy.';
    return 'Thanh toán thất bại. Vui lòng thử lại.';
  };

  const getIcon = () => {
    if (loading) return 'fas fa-spinner fa-spin';
    if (success) return 'fas fa-check-circle';
    return 'fas fa-times-circle';
  };

  const getIconClass = () => {
    if (loading) return 'icon-loading';
    if (success) return 'icon-success';
    return 'icon-fail';
  };

  return (
    <div className="booking-result-page">
      <div className="container">
        <div className="booking-result-card">
          <div className={`result-icon ${getIconClass()}`}>
            <i className={getIcon()}></i>
          </div>

          <h1>{getMessage()}</h1>

          {loading && <p>Đang kiểm tra trạng thái giao dịch...</p>}

          {!loading && result && (
            <div className="result-details">
              <div className="detail-row">
                <span className="label">Mã giao dịch</span>
                <span className="value">{result.txn_ref}</span>
              </div>
              <div className="detail-row">
                <span className="label">Số tiền</span>
                <span className="value">{parseInt(result.amount).toLocaleString('vi-VN')}₫</span>
              </div>
              {result.transaction_no && (
                <div className="detail-row">
                  <span className="label">Mã giao dịch VNPay</span>
                  <span className="value">{result.transaction_no}</span>
                </div>
              )}
              {result.bank_code && (
                <div className="detail-row">
                  <span className="label">Ngân hàng</span>
                  <span className="value">{result.bank_code}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="label">Trạng thái</span>
                <span className={`value status-${result.status}`}>
                  {result.status === 'success' ? 'Thành công' : result.status === 'pending' ? 'Đang xử lý' : 'Thất bại'}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Trạng thái đặt phòng</span>
                <span className={`value status-${result.bookingStatus}`}>
                  {result.bookingStatus === 'confirmed' ? 'Đã xác nhận' : 
                   result.bookingStatus === 'pending' ? 'Chờ xử lý' : 
                   result.bookingStatus === 'cancelled' ? 'Đã hủy' : result.bookingStatus}
                </span>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="result-error">
              <i className="fas fa-exclamation-triangle"></i>
              <p>{error}</p>
              {success && (
                <p className="text-muted">
                  Giao dịch có vẻ đã thành công. Vui lòng kiểm tra trong <Link to="/account">tài khoản</Link> của bạn.
                </p>
              )}
            </div>
          )}

          <div className="result-actions">
            <Link to="/account" className="btn btn--primary">
              <i className="fas fa-user"></i> Xem đơn đặt phòng
            </Link>
            <Link to="/" className="btn btn--outline">
              <i className="fas fa-home"></i> Về trang chủ
            </Link>
            {!success && responseCode !== '24' && (
              <button className="btn btn--outline" onClick={() => navigate(-1)}>
                <i className="fas fa-redo"></i> Thử lại
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookingResultPage;