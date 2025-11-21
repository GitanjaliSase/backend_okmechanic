// services/payuService.js
const crypto = require('crypto');
const axios = require('axios');

class PayUService {
  constructor() {
    this.merchantKey = process.env.PAYU_MERCHANT_KEY;
    this.salt = process.env.PAYU_SALT;
    this.baseUrl = process.env.PAYU_BASE_URL || 'https://test.payu.in'; // Use production URL for live
  }

  generateTxnId() {
    return `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;
  }

  generateHash(params) {
    const { key, txnid, amount, productinfo, firstname, email, phone, surl, furl } = params;
    
    const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${phone}|${surl}|${furl}|||||||${this.salt}`;
    
    return crypto.createHash('sha512').update(hashString).digest('hex');
  }

  async verifyPayment(payuResponse) {
    const { mihpayid, status, txnid, amount, hash } = payuResponse;
    
    // Verify payment using PayU's verify API
    const verifyData = {
      key: this.merchantKey,
      command: 'verify_payment',
      var1: txnid,
      hash: this.generateVerifyHash(txnid)
    };

    try {
      const response = await axios.post(`${this.baseUrl}/merchant/postservice.php?form=2`, verifyData);
      return {
        isValid: response.data.status === 1,
        details: response.data
      };
    } catch (error) {
      console.error('Payment verification failed:', error);
      return { isValid: false, error: error.message };
    }
  }

  generateVerifyHash(txnid) {
    const hashString = `${this.merchantKey}|verify_payment|${txnid}|${this.salt}`;
    return crypto.createHash('sha512').update(hashString).digest('hex');
  }
}

module.exports = PayUService;
