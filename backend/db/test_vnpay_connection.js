require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const https = require('https');

console.log('🔌 Kiểm tra kết nối VNPay Sandbox...\n');

const vnpUrl = process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const vnpApi = process.env.VNP_API_URL || 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction';

// Kiểm tra VNP config
const config = {
  VNP_TMN_CODE: process.env.VNP_TMN_CODE,
  VNP_HASH_SECRET: process.env.VNP_HASH_SECRET ? process.env.VNP_HASH_SECRET.substring(0, 5) + '...' : null,
  VNP_URL: vnpUrl,
  VNP_RETURN_URL: process.env.VNP_RETURN_URL,
  VNP_IPN_URL: process.env.VNP_IPN_URL,
  FRONTEND_URL: process.env.FRONTEND_URL,
};

console.log('📋 Cấu hình VNPay hiện tại:');
Object.entries(config).forEach(([key, val]) => {
  console.log(`  ${key}: ${val || '❌ CHƯA CẤU HÌNH'}`);
});

// Kiểm tra kết nối mạng
function checkUrl(url, name) {
  return new Promise((resolve) => {
    const req = https.get(url, { timeout: 5000 }, (res) => {
      console.log(`  ${name}: ✅ Kết nối được (HTTP ${res.statusCode})`);
      resolve(true);
    });
    req.on('error', (err) => {
      console.log(`  ${name}: ❌ Lỗi kết nối - ${err.message}`);
      resolve(false);
    });
    req.on('timeout', () => {
      console.log(`  ${name}: ⏰ Timeout (5s)`);
      req.destroy();
      resolve(false);
    });
  });
}

(async () => {
  console.log('\n🌐 Kiểm tra kết nối mạng:');
  await checkUrl('https://sandbox.vnpayment.vn', 'VNPay Sandbox');
  await checkUrl('https://img.vietqr.io', 'VietQR API');
  
  console.log('\n📌 Kiểm tra backend API...');
  try {
    const http = require('http');
    const backendUrl = new URL(`http://localhost:${process.env.PORT || 5002}/api/health`);
    
    const result = await new Promise((resolve) => {
      const req = http.get(backendUrl, { timeout: 3000 }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ success: true, data }));
      });
      req.on('error', (err) => resolve({ success: false, error: err.message }));
      req.on('timeout', () => { req.destroy(); resolve({ success: false, error: 'timeout' }); });
    });
    
    if (result.success) {
      console.log('  Backend API: ✅ Đang chạy -', result.data);
    } else {
      console.log('  Backend API: ❌ Không chạy -', result.error);
    }
  } catch (e) {
    console.log('  Backend API: ❌', e.message);
  }

  if (!process.env.VNP_TMN_CODE || process.env.VNP_TMN_CODE === 'YOUR_TMN_CODE') {
    console.log('\n⚠️  CẦN CẤU HÌNH VNPAY:');
    console.log('   1. Truy cập https://sandbox.vnpayment.vn');
    console.log('   2. Đăng ký tài khoản merchant (miễn phí)');
    console.log('   3. Lấy VNP_TMN_CODE và VNP_HASH_SECRET');
    console.log('   4. Cập nhật vào file backend/.env');
    console.log('\n   Hoặc dùng thông tin test mặc định (tham khảo):');
    console.log('   VNP_TMN_CODE = 2QXU4B6M');
    console.log('   VNP_HASH_SECRET = https://sandbox.vnpayment.vn/apis/docs/');
  }

  console.log('\n💡 Sau khi cấu hình, chạy backend và đặt phòng để test VNPay:');
  console.log('   1. cd backend && npm start');
  console.log('   2. Đặt phòng trên website với phương thức VNPay');
  console.log('   3. Backend sẽ redirect sang cổng thanh toán VNPay Sandbox');
  console.log('   4. Dùng thẻ test: Ngân hàng NCB, số 9704198526191432198, OTP 123456');
})();