/**
 * Utility tạo chuỗi VietQR chuẩn NAPAS/EMVCo
 * Dùng để tạo mã QR thanh toán qua ngân hàng (VNPay QR, Banking QR)
 */

// Bảng mã ngân hàng NAPAS thông dụng
const BANK_CODES = {
  'VISA': '970436',
  'vietcombank': '970436',
  'VCB': '970436',
  'vietinbank': '970415',
  'bidv': '970418',
  'techcombank': '970407',
  'vpbank': '970432',
  'mbbank': '970422',
  'acb': '970416',
  'sacombank': '970403',
  'dongabank': '970406',
  'tpb': '970423',
  'shb': '970443',
  'vib': '970441',
  'hdbank': '970437',
  'ocb': '970448',
  'msb': '970426',
  'namabank': '970428',
  'pvb': '970419',
  'seabank': '970440',
  'agribank': '970405',
  'eximbank': '970431',
  'lienvietpostbank': '970449',
  'wlp': '970457',
  'pgbank': '970438',
  'vietcapitalbank': '970424',
  'kienlongbank': '970425',
  'bacabank': '970433',
  'banviet': '970427',
  'vietbank': '970434',
  'vietABank': '970417',
  'gpbank': '970408',
  'oceanbank': '970414',
  'cbbank': '970444',
  'saigonbank': '970400',
  'ncb': '970419',
  'vrbank': '970452',
  'uob': '970446',
  'hsbc': '458761',
  'citibank': '533948',
  'standard': '970442',
};

/**
 * Lấy mã NAPAS bank code từ tên ngân hàng
 */
function getBankCode(bankName) {
  const normalized = (bankName || '').toLowerCase().trim();
  return BANK_CODES[normalized] || BANK_CODES[bankName] || bankName || '970436';
}

/**
 * Tính CRC16/CCITT-FALSE checksum (chuẩn EMVCo)
 */
function crc16(data) {
  let crc = 0xFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Mã hóa một field EMVCo: id (2 số) + length (2 số) + value
 */
function encodeField(id, value) {
  const str = String(value);
  const len = str.length.toString().padStart(2, '0');
  return `${id}${len}${str}`;
}

/**
 * Tạo chuỗi VietQR chuẩn NAPAS
 * 
 * @param {Object} options
 * @param {string} options.bankCode - Mã NAPAS bank (vd: 970436 cho Vietcombank)
 * @param {string} options.accountNo - Số tài khoản thụ hưởng
 * @param {string} options.accountName - Tên chủ tài khoản
 * @param {number} options.amount - Số tiền (VND)
 * @param {string} options.note - Nội dung chuyển khoản
 * @param {boolean} options.optional - Không bắt buộc chỉ định ngân hàng (default true)
 */
function generateVietQR({ bankCode, accountNo, accountName, amount, note }) {
  const napasBankCode = getBankCode(bankCode);
  const content = (note || '').substring(0, 25);

  let payload = '';

  // 00 - Payload Format Indicator
  payload += encodeField('00', '01');

  // 01 - Point of Initiation Method (11 = static QR, 12 = dynamic QR)
  payload += encodeField('01', '12');

  // 38 - Merchant Account Information (NAPAS)
  const merchantId = `A000000727`;
  const merchantBankCode = `01${encodeField(01, napasBankCode.slice(-7))}`;
  const merchantAccount = `02${encodeField(02, accountNo)}`;

  let merchantAccountInfo = '';
  merchantAccountInfo += encodeField('00', merchantId);
  merchantAccountInfo += encodeField('01', napasBankCode);
  merchantAccountInfo += encodeField('02', accountNo);
  payload += encodeField('38', merchantAccountInfo);

  // 52 - Merchant Category Code (5311 = Travel Lodging)
  payload += encodeField('52', '5311');

  // 53 - Transaction Currency (704 = VND)
  payload += encodeField('53', '704');

  // 54 - Transaction Amount
  if (amount && amount > 0) {
    const amountStr = Number(amount).toFixed(0);
    payload += encodeField('54', amountStr);
  }

  // 58 - Country Code
  payload += encodeField('58', 'VN');

  // 59 - Merchant Name
  payload += encodeField('59', (accountName || 'eHotel').substring(0, 25));

  // 60 - Merchant City
  payload += encodeField('60', 'HO CHI MINH');

  // 62 - Additional Data (Bill Number / Content)
  let additionalData = '';
  if (content) {
    additionalData += encodeField('08', content);
  }
  if (additionalData) {
    payload += encodeField('62', additionalData);
  }

  // 63 - CRC16 Checksum
  const crc = crc16(payload + '6304');
  payload += `6304${crc}`;

  return payload;
}

module.exports = { generateVietQR, getBankCode, crc16 };