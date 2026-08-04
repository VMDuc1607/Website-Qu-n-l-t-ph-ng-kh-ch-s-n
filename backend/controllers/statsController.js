const { sequelize } = require('../config/database');

/**
 * Thống kê tổng quan doanh thu
 * GET /api/stats/overview
 */
const getOverview = async (req, res, next) => {
  try {
    // Tổng doanh thu (chỉ tính booking đã confirmed hoặc đã thanh toán)
    const [revenueResult] = await sequelize.query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'confirmed' OR status = 'completed' THEN totalPrice ELSE 0 END), 0) as totalRevenue,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN totalPrice ELSE 0 END), 0) as completedRevenue,
        COUNT(*) as totalBookings,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingBookings,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmedBookings,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelledBookings
      FROM bookings
    `);

    // Doanh thu theo tháng (7 tháng gần nhất)
    const [monthlyRevenue] = await sequelize.query(`
      SELECT 
        DATE_FORMAT(createdAt, '%Y-%m') as month,
        SUM(totalPrice) as revenue,
        COUNT(*) as bookingCount
      FROM bookings
      WHERE status IN ('confirmed', 'completed')
        AND createdAt >= DATE_SUB(NOW(), INTERVAL 7 MONTH)
      GROUP BY DATE_FORMAT(createdAt, '%Y-%m')
      ORDER BY month ASC
    `);

    // Top 5 khách sạn theo doanh thu
    const [topHotels] = await sequelize.query(`
      SELECT 
        h.name,
        h.city,
        COUNT(b.id) as bookingCount,
        SUM(b.totalPrice) as revenue
      FROM hotels h
      JOIN rooms r ON r.hotelId = h.id
      JOIN bookings b ON b.roomId = r.id
      WHERE b.status IN ('confirmed', 'completed')
      GROUP BY h.id, h.name, h.city
      ORDER BY revenue DESC
      LIMIT 5
    `);

    // Đếm tổng số users
    const [userResult] = await sequelize.query('SELECT COUNT(*) as totalUsers FROM users');

    // Tỷ lệ lấp đầy phòng (occupancy rate)
    const [occupancyResult] = await sequelize.query(`
      SELECT 
        COUNT(DISTINCT roomId) as bookedRooms,
        (SELECT COUNT(*) FROM rooms) as totalRooms
      FROM bookings
      WHERE status IN ('confirmed', 'completed')
        AND checkIn <= CURDATE()
        AND checkOut >= CURDATE()
    `);

    const totalRooms = occupancyResult[0]?.totalRooms || 0;
    const bookedRooms = occupancyResult[0]?.bookedRooms || 0;

    res.json({
      success: true,
      data: {
        revenue: revenueResult[0] || {},
        monthlyRevenue: monthlyRevenue || [],
        topHotels: topHotels || [],
        totalUsers: userResult[0]?.totalUsers || 0,
        occupancyRate: totalRooms > 0 ? Math.round((bookedRooms / totalRooms) * 100) : 0,
      },
    });
  } catch (err) { next(err); }
};

/**
 * Doanh thu theo khoảng thời gian
 * GET /api/stats/revenue?period=day|week|month
 */
const getRevenue = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    
    let dateFormat = '%Y-%m-%d';
    let dateCondition = 'DATE_SUB(NOW(), INTERVAL 30 DAY)';
    
    if (period === 'week') {
      dateFormat = '%Y-%m-%d';
      dateCondition = 'DATE_SUB(NOW(), INTERVAL 7 DAY)';
    } else if (period === 'month') {
      dateFormat = '%Y-%m';
      dateCondition = 'DATE_SUB(NOW(), INTERVAL 6 MONTH)';
    } else if (period === 'year') {
      dateFormat = '%Y';
      dateCondition = 'DATE_SUB(NOW(), INTERVAL 5 YEAR)';
    }

    const [revenue] = await sequelize.query(`
      SELECT 
        DATE_FORMAT(createdAt, '${dateFormat}') as period,
        SUM(totalPrice) as revenue,
        COUNT(*) as bookingCount
      FROM bookings
      WHERE status IN ('confirmed', 'completed')
        AND createdAt >= ${dateCondition}
      GROUP BY period
      ORDER BY period ASC
    `);

    res.json({ success: true, data: revenue || [] });
  } catch (err) { next(err); }
};

module.exports = { getOverview, getRevenue };