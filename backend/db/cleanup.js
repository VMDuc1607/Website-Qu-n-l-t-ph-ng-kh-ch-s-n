require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '167205',
      port: parseInt(process.env.DB_PORT) || 3306,
    });

    await conn.query(`USE \`${process.env.DB_NAME || 'ehotel_db'}\``);

    console.log('🔍 Đang kiểm tra và dọn dẹp dữ liệu trùng lặp...\n');

    // 1. Xóa tất cả references trước (hotel_images, rooms)
    const [hotelImages] = await conn.query('SELECT COUNT(*) as cnt FROM hotel_images');
    console.log(`hotel_images: ${hotelImages[0].cnt} rows`);

    const [rooms] = await conn.query('SELECT COUNT(*) as cnt FROM rooms');
    console.log(`rooms: ${rooms[0].cnt} rows`);

    const [hotels] = await conn.query('SELECT COUNT(*) as cnt FROM hotels');
    console.log(`hotels: ${hotels[0].cnt} rows`);

    const [promotions] = await conn.query('SELECT COUNT(*) as cnt FROM promotions');
    console.log(`promotions: ${promotions[0].cnt} rows`);

    const [destinations] = await conn.query('SELECT COUNT(*) as cnt FROM destinations');
    console.log(`destinations: ${destinations[0].cnt} rows`);

    const [testimonials] = await conn.query('SELECT COUNT(*) as cnt FROM testimonials');
    console.log(`testimonials: ${testimonials[0].cnt} rows`);

    const [users] = await conn.query('SELECT COUNT(*) as cnt FROM users');
    console.log(`users: ${users[0].cnt} rows (giữ nguyên)`);

    const [bookings] = await conn.query('SELECT COUNT(*) as cnt FROM bookings');
    console.log(`bookings: ${bookings[0].cnt} rows (giữ nguyên)`);

    // Lấy các hotel ID thực tế đang được bookings reference qua rooms
    const [usedRoomIds] = await conn.query('SELECT DISTINCT roomId FROM bookings');
    const usedRoomIdSet = new Set(usedRoomIds.map(r => r.roomId));

    console.log(`\n📌 Bookings đang reference room IDs: [${[...usedRoomIdSet].join(', ')}]`);

    // Lấy room IDs và hotel IDs thực tế đang dùng
    const [usedRooms] = await conn.query('SELECT id, hotelId FROM rooms WHERE id IN (?)', [[...usedRoomIdSet]]);
    const usedHotelIdSet = new Set(usedRooms.map(r => r.hotelId));
    console.log(`📌 Các hotel đang được dùng: [${[...usedHotelIdSet].join(', ')}]`);

    // Giữ lại các hotel đang được dùng + 9 hotels seed mới nhất (id lớn nhất)
    const [allHotels] = await conn.query('SELECT id FROM hotels ORDER BY id DESC');
    const keepHotelIds = new Set();
    
    // Thêm các hotel đang được bookings reference
    for (const h of usedHotelIdSet) keepHotelIds.add(h);
    
    // Thêm 9 hotels mới nhất (1 batch seed hoàn chỉnh)
    const latestHotels = allHotels.slice(0, 9).map(h => h.id);
    for (const id of latestHotels) keepHotelIds.add(id);
    
    console.log(`📌 Sẽ giữ lại hotel IDs: [${[...keepHotelIds].sort((a,b)=>a-b).join(', ')}]`);

    // Xóa hotels không cần thiết
    const deleteHotelIds = allHotels.map(h => h.id).filter(id => !keepHotelIds.has(id));
    
    if (deleteHotelIds.length > 0) {
      console.log(`\n🗑️ Đang xóa ${deleteHotelIds.length} hotels không cần thiết...`);
      
      // Xóa hotel_images của các hotel này
      await conn.query('DELETE FROM hotel_images WHERE hotelId IN (?)', [deleteHotelIds]);
      
      // Xóa rooms của các hotel này (nếu không được bookings reference)
      for (const hId of deleteHotelIds) {
        const [hRooms] = await conn.query('SELECT id FROM rooms WHERE hotelId = ?', [hId]);
        for (const room of hRooms) {
          if (!usedRoomIdSet.has(room.id)) {
            await conn.query('DELETE FROM rooms WHERE id = ?', [room.id]);
          }
        }
      }
      
      // Xóa hotels
      await conn.query('DELETE FROM hotels WHERE id IN (?)', [deleteHotelIds]);
    }

    // Xóa hotel_images trùng (giữ 6 ảnh gần nhất cho 3 hotels đầu)
    const [imgRows] = await conn.query('SELECT id FROM hotel_images ORDER BY id');
    if (imgRows.length > 6) {
      const deleteImgIds = imgRows.slice(6).map(r => r.id);
      await conn.query('DELETE FROM hotel_images WHERE id IN (?)', [deleteImgIds]);
      console.log(`✅ Đã xóa ${deleteImgIds.length} hotel_images trùng`);
    }

    // Xóa rooms không được reference và không thuộc hotels được giữ
    const [allRooms] = await conn.query('SELECT id, hotelId FROM rooms');
    for (const room of allRooms) {
      if (!usedRoomIdSet.has(room.id) && !keepHotelIds.has(room.hotelId)) {
        await conn.query('DELETE FROM rooms WHERE id = ?', [room.id]);
      }
    }
    // Giữ chỉ 12 rooms cho 9 hotels (mỗi hotel 1-2 rooms)
    const [roomCount] = await conn.query('SELECT COUNT(*) as cnt FROM rooms');
    if (roomCount[0].cnt > 12) {
      const [extraRooms] = await conn.query('SELECT id FROM rooms ORDER BY id DESC');
      const keepRoomIds = new Set([...usedRoomIdSet]);
      const deleteRoomIds = extraRooms.map(r => r.id).filter(id => !keepRoomIds.has(id));
      // Chỉ giữ tối đa 12 rooms
      if (deleteRoomIds.length > 0) {
        const toDelete = deleteRoomIds.slice(12);
        if (toDelete.length > 0) {
          await conn.query('DELETE FROM rooms WHERE id IN (?)', [toDelete]);
          console.log(`✅ Đã xóa ${toDelete.length} rooms trùng`);
        }
      }
    }

    // Xóa promotions trùng (giữ 3 bản ghi cuối)
    const [promoRows] = await conn.query('SELECT id FROM promotions ORDER BY id');
    if (promoRows.length > 3) {
      const deletePromoIds = promoRows.slice(0, -3).map(r => r.id);
      await conn.query('DELETE FROM promotions WHERE id IN (?)', [deletePromoIds]);
      console.log(`✅ Đã xóa ${deletePromoIds.length} promotions trùng`);
    }

    // Xóa destinations trùng (giữ 6 bản ghi cuối)
    const [destRows] = await conn.query('SELECT id FROM destinations ORDER BY id');
    if (destRows.length > 6) {
      const deleteDestIds = destRows.slice(0, -6).map(r => r.id);
      await conn.query('DELETE FROM destinations WHERE id IN (?)', [deleteDestIds]);
      console.log(`✅ Đã xóa ${deleteDestIds.length} destinations trùng`);
    }

    // Xóa testimonials trùng (giữ 3 bản ghi cuối)
    const [testRows] = await conn.query('SELECT id FROM testimonials ORDER BY id');
    if (testRows.length > 3) {
      const deleteTestIds = testRows.slice(0, -3).map(r => r.id);
      await conn.query('DELETE FROM testimonials WHERE id IN (?)', [deleteTestIds]);
      console.log(`✅ Đã xóa ${deleteTestIds.length} testimonials trùng`);
    }

    console.log('\n📊 Kết quả sau cleanup:');
    for (const table of ['hotels', 'hotel_images', 'rooms', 'promotions', 'destinations', 'testimonials', 'users', 'bookings', 'vnpay_transactions']) {
      const [cnt] = await conn.query(`SELECT COUNT(*) as c FROM \`${table}\``);
      console.log(`  ${table}: ${cnt[0].c} rows`);
    }

    await conn.end();
    console.log('\n🎉 Dọn dẹp hoàn tất!');
  } catch (e) {
    console.error('❌ Error:', e.message);
  }
})();