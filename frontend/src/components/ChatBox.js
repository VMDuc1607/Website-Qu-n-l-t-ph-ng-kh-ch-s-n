import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { chatAPI } from '../services/api';
import './ChatBox.css';

const quickSuggestions = [
  'Tìm khách sạn',
  'Ưu đãi hiện tại',
  'Cách đặt phòng',
  'Hủy đặt phòng',
  'Hỗ trợ thanh toán',
];

// Xử lý các quick replies có hành động điều hướng
const ACTION_REPLIES = {
  'Xem khách sạn': '/hotels',
  'Xem ưu đãi': '/promotions',
  'Đến tài khoản': '/account',
  'Đăng nhập': '/login',
  'Đăng ký': '/register',
  'Đặt phòng ngay': '/hotels',
  'Liên hệ hỗ trợ': '/contact',
};

function ChatBox() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 0,
      type: 'bot',
      text: '👋 Xin chào! Tôi là trợ lý AI của **eHotel.vn**, được hỗ trợ bởi Google Gemini.\n\nTôi có thể giúp bạn tìm kiếm khách sạn, tư vấn điểm đến, và hướng dẫn đặt phòng. Bạn cần hỗ trợ gì hôm nay?',
      time: new Date(),
      quickReplies: quickSuggestions.slice(0, 4),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = async (text) => {
    const userMessage = text || input.trim();
    if (!userMessage) return;

    setInput('');

    const userMsg = {
      id: Date.now(),
      type: 'user',
      text: userMessage,
      time: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      // Lấy lịch sử chat để gửi context cho AI
      const history = messages.map(m => ({ type: m.type, text: m.text }));

      // Gọi API Gemini AI thật
      const res = await chatAPI.send(userMessage, history);
      const reply = res.data.reply || 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại!';

      const botMsg = {
        id: Date.now() + 1,
        type: 'bot',
        text: reply,
        time: new Date(),
        quickReplies: extractQuickReplies(reply),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const botMsg = {
        id: Date.now() + 1,
        type: 'bot',
        text: '😔 Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại sau hoặc liên hệ hotline **1900 1234 5678**.',
        time: new Date(),
        quickReplies: ['Tìm khách sạn', 'Liên hệ hỗ trợ'],
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  // Tự động gợi ý quick replies thông minh dựa vào nội dung AI trả về
  const extractQuickReplies = (text) => {
    const t = text.toLowerCase();
    if (t.includes('khách sạn') || t.includes('phòng')) return ['Xem khách sạn', 'Ưu đãi hiện tại'];
    if (t.includes('thanh toán') || t.includes('vnpay')) return ['Đặt phòng ngay', 'Liên hệ hỗ trợ'];
    if (t.includes('hủy') || t.includes('cancel')) return ['Đến tài khoản', 'Liên hệ hỗ trợ'];
    if (t.includes('đăng nhập') || t.includes('tài khoản')) return ['Đăng nhập', 'Đăng ký'];
    return ['Tìm khách sạn', 'Ưu đãi hiện tại', 'Liên hệ hỗ trợ'];
  };

  const handleQuickReply = (reply) => {
    if (ACTION_REPLIES[reply]) {
      navigate(ACTION_REPLIES[reply]);
      setIsOpen(false);
      return;
    }
    handleSend(reply);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Format text: **bold** → <strong>
  const formatText = (text) => {
    return text.split('\n').map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p key={i}>
          {parts.map((part, j) =>
            part.startsWith('**') && part.endsWith('**')
              ? <strong key={j}>{part.slice(2, -2)}</strong>
              : part
          )}
        </p>
      );
    });
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        className="chatbox-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Mở chat hỗ trợ AI"
      >
        {isOpen ? (
          <i className="fas fa-times"></i>
        ) : (
          <>
            <i className="fas fa-robot"></i>
            <span className="notification-dot"></span>
          </>
        )}
      </button>

      {/* Chat Widget */}
      {isOpen && (
        <div className="chatbox-widget">
          {/* Header */}
          <div className="chatbox-header">
            <div className="chatbox-header__avatar">
              <i className="fas fa-robot"></i>
            </div>
            <div className="chatbox-header__info">
              <h4>Trợ lý AI eHotel</h4>
              <p>
                <span className="online-dot"></span>
                Powered by Gemini AI
              </p>
            </div>
            <button
              className="chatbox-header__close"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng chat"
            >
              <i className="fas fa-minus"></i>
            </button>
          </div>

          {/* Quick Suggestions */}
          <div className="chatbox-suggestions">
            {quickSuggestions.map((s, i) => (
              <button
                key={i}
                className="suggestion-chip"
                onClick={() => handleSend(s)}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="chatbox-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`message message--${msg.type}`}>
                <div className="message__avatar">
                  <i className={`fas ${msg.type === 'bot' ? 'fa-robot' : 'fa-user'}`}></i>
                </div>
                <div className="message__content">
                  {formatText(msg.text)}
                  {msg.quickReplies && msg.quickReplies.length > 0 && (
                    <div className="quick-replies">
                      {msg.quickReplies.map((reply, i) => (
                        <button
                          key={i}
                          className="quick-reply-btn"
                          onClick={() => handleQuickReply(reply)}
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                  <span className="message__time">
                    {msg.time.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="message message--bot">
                <div className="message__avatar">
                  <i className="fas fa-robot"></i>
                </div>
                <div className="message__content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chatbox-input">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Hỏi AI bất cứ điều gì..."
              disabled={isTyping}
            />
            <button
              className="chatbox-input__send"
              onClick={() => handleSend()}
              disabled={isTyping || !input.trim()}
              aria-label="Gửi tin nhắn"
            >
              <i className="fas fa-paper-plane"></i>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ChatBox;