const API_URL = 'http://localhost:5002/api';

(async () => {
  try {
    // 1. Đăng nhập admin
    console.log('=== 1. Đăng nhập admin ===');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin123' })
    });
    const loginData = await loginRes.json();
    console.log('Login response:', loginData.success ? '✅ Success' : '❌ Failed');
    if (!loginData.success) {
      console.log('Message:', loginData.message);
      return;
    }
    const token = loginData.token;
    console.log('Token:', token ? '✅ Got token' : '❌ No token');

    // 2. Lấy profile
    console.log('\n=== 2. Lấy profile ===');
    const profileRes = await fetch(`${API_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const profileData = await profileRes.json();
    console.log('User:', profileData.user?.fullName, '| Role:', profileData.user?.role);

    // 3. Lấy tất cả bookings
    console.log('\n=== 3. Lấy tất cả bookings ===');
    const bookingsRes = await fetch(`${API_URL}/bookings/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const bookingsData = await bookingsRes.json();
    console.log('Success:', bookingsData.success);
    console.log('Số bookings:', bookingsData.data?.length);
    if (bookingsData.data?.length > 0) {
      bookingsData.data.forEach(b => {
        console.log(`  #${b.id} | ${b.guestName} | ${b.hotelName} | ${b.roomType} | ${b.status} | ${b.totalPrice}₫`);
      });
    }

    // 4. Lấy tất cả hotels
    console.log('\n=== 4. Lấy tất cả hotels ===');
    const hotelsRes = await fetch(`${API_URL}/hotels`);
    const hotelsData = await hotelsRes.json();
    console.log('Success:', hotelsData.success);
    console.log('Số hotels:', hotelsData.data?.length);

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
})();