const { GoogleGenerativeAI } = require('@google/generative-ai');

const SYSTEM_PROMPT = `Bạn là trợ lý ảo thông minh của website eHotel.vn - nền tảng đặt phòng khách sạn trực tuyến hàng đầu Việt Nam.

Thông tin về eHotel.vn:
- Cung cấp dịch vụ đặt phòng khách sạn trên toàn Việt Nam
- Hỗ trợ thanh toán qua VNPay (QR Code), tiền mặt tại khách sạn
- Phục vụ các điểm đến: Hà Nội, Đà Nẵng, TP. Hồ Chí Minh, Phú Quốc, Đà Lạt, Nha Trang, Hội An, Sapa...
- Giá phòng từ 300.000đ - 10.000.000đ/đêm
- Khách hàng có thể hủy phòng miễn phí trước 24h nhận phòng
- Hotline hỗ trợ: 1900 1234 5678 (24/7)
- Email: info@ehotel.vn

Hướng dẫn:
- Chỉ trả lời các câu hỏi liên quan đến du lịch, đặt phòng, khách sạn
- Luôn trả lời bằng tiếng Việt, thân thiện và ngắn gọn (tối đa 200 từ)
- Nếu câu hỏi không liên quan đến du lịch/khách sạn, hướng người dùng về chủ đề này
- Dùng emoji phù hợp để tạo cảm giác thân thiện
- Cuối câu trả lời gợi ý hành động cụ thể (xem khách sạn, đặt phòng ngay...)`;

const chat = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tin nhắn' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Fallback nếu chưa có API key
      return res.json({
        success: true,
        reply: '🤖 Xin chào! Tôi là trợ lý eHotel.vn. Tôi có thể giúp bạn tìm kiếm khách sạn, xem ưu đãi và hỗ trợ đặt phòng. Bạn muốn tìm khách sạn ở đâu?',
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Xây dựng lịch sử chat
    const chatHistory = history.slice(-10).map(msg => ({
      role: msg.type === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }],
    }));

    const chatSession = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: SYSTEM_PROMPT }],
        },
        {
          role: 'model',
          parts: [{ text: '👋 Xin chào! Tôi là trợ lý ảo của eHotel.vn. Tôi sẵn sàng hỗ trợ bạn đặt phòng khách sạn và tư vấn du lịch!' }],
        },
        ...chatHistory,
      ],
    });

    const result = await chatSession.sendMessage(message);
    const reply = result.response.text();

    res.json({ success: true, reply });
  } catch (err) {
    console.error('Gemini API error:', err.message);
    res.json({
      success: true,
      reply: '😔 Xin lỗi, tôi đang gặp sự cố kỹ thuật. Vui lòng thử lại sau hoặc liên hệ hotline 1900 1234 5678 để được hỗ trợ ngay!',
    });
  }
};

module.exports = { chat };
