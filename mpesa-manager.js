// M-Pesa Payment Integration
class MpesaPaymentManager {
  constructor() {
    this.consumerKey = 'YOUR_CONSUMER_KEY';
    this.consumerSecret = 'YOUR_CONSUMER_SECRET';
    this.businessShortCode = 'YOUR_BUSINESS_SHORT_CODE';
    this.passKey = 'YOUR_PASS_KEY';
    this.callbackUrl = 'https://yourdomain.com/mpesa-callback';
  }

  // STK Push - Initiate M-Pesa payment prompt
  initiateStkPush(phoneNumber, amount, orderId) {
    return this.getAccessToken().then(token => {
      const timestamp = this.getTimestamp();
      const password = this.generatePassword(timestamp);

      const payload = {
        BusinessShortCode: this.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPaymentOnline',
        Amount: Math.round(amount),
        PartyA: this.formatPhoneNumber(phoneNumber),
        PartyB: this.businessShortCode,
        PhoneNumber: this.formatPhoneNumber(phoneNumber),
        CallBackURL: this.callbackUrl,
        AccountReference: `ORDER-${orderId}`,
        TransactionDesc: 'Bite Nation Food Order'
      };

      return this.sendStkPushRequest(token, payload);
    });
  }

  getAccessToken() {
    const auth = btoa(`${this.consumerKey}:${this.consumerSecret}`);
    
    return fetch('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      }
    })
    .then(response => response.json())
    .then(data => data.access_token)
    .catch(error => {
      console.error('Token generation failed:', error);
      throw error;
    });
  }

  sendStkPushRequest(token, payload) {
    return fetch('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })
    .then(response => response.json())
    .then(data => {
      if (data.ResponseCode === '0') {
        return { success: true, checkoutRequestId: data.CheckoutRequestId };
      } else {
        return { success: false, message: data.ResponseDescription };
      }
    });
  }

  generatePassword(timestamp) {
    const dataString = this.businessShortCode + this.passKey + timestamp;
    return btoa(dataString);
  }

  getTimestamp() {
    const now = new Date();
    return now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
  }

  formatPhoneNumber(phone) {
    // Remove all non-numeric characters
    let cleaned = phone.replace(/\D/g, '');
    
    // Remove leading zero if present
    if (cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }
    
    // Add country code
    if (!cleaned.startsWith('254')) {
      cleaned = '254' + cleaned;
    }
    
    return cleaned;
  }

  // Query M-Pesa transaction status
  queryTransactionStatus(checkoutRequestId) {
    return this.getAccessToken().then(token => {
      const timestamp = this.getTimestamp();
      const password = this.generatePassword(timestamp);

      const payload = {
        BusinessShortCode: this.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      };

      return fetch('https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })
      .then(response => response.json());
    });
  }

  // B2C Payment (Send money to customer)
  sendB2CPayment(phoneNumber, amount, description) {
    return this.getAccessToken().then(token => {
      const payload = {
        InitiatorName: 'BiteNation',
        SecurityCredential: this.encryptPassword(this.passKey),
        CommandID: 'BusinessPayment',
        Amount: Math.round(amount),
        PartyA: this.businessShortCode,
        PartyB: this.formatPhoneNumber(phoneNumber),
        Remarks: description,
        QueueTimeOutURL: `${this.callbackUrl}/b2c/timeout`,
        ResultURL: `${this.callbackUrl}/b2c/result`
      };

      return fetch('https://sandbox.safaricom.co.ke/mpesa/b2c/v3/paymentrequest', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })
      .then(response => response.json());
    });
  }

  encryptPassword(password) {
    // In production, use proper encryption
    return btoa(password);
  }

  showPaymentModal(orderId, amount, phoneNumber) {
    const modal = document.createElement('div');
    modal.className = 'payment-modal';
    modal.innerHTML = `
      <div class="payment-content">
        <h3>Complete Payment</h3>
        <div class="payment-details">
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Amount:</strong> KES ${amount.toFixed(2)}</p>
          <p><strong>Phone:</strong> ${phoneNumber}</p>
        </div>
        <button id="payBtn" class="button button-primary">Pay with M-Pesa</button>
        <button id="cancelPayBtn" class="button button-secondary">Cancel</button>
        <div id="paymentStatus" class="payment-status"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const payBtn = document.getElementById('payBtn');
    const cancelBtn = document.getElementById('cancelPayBtn');
    const statusDiv = document.getElementById('paymentStatus');

    payBtn.addEventListener('click', () => {
      payBtn.disabled = true;
      payBtn.textContent = 'Processing...';
      statusDiv.textContent = 'Initiating M-Pesa payment...';

      this.initiateStkPush(phoneNumber, amount, orderId).then(result => {
        if (result.success) {
          statusDiv.innerHTML = `
            <p class="success">Check your phone for M-Pesa prompt</p>
            <p class="info">Waiting for payment confirmation...</p>
          `;
          // Poll for payment status
          this.pollPaymentStatus(result.checkoutRequestId, statusDiv, modal);
        } else {
          statusDiv.innerHTML = `<p class="error">${result.message}</p>`;
          payBtn.disabled = false;
          payBtn.textContent = 'Try Again';
        }
      });
    });

    cancelBtn.addEventListener('click', () => {
      modal.remove();
    });
  }

  pollPaymentStatus(checkoutRequestId, statusDiv, modal) {
    let attempts = 0;
    const maxAttempts = 30; // 30 seconds

    const poll = setInterval(() => {
      this.queryTransactionStatus(checkoutRequestId).then(result => {
        if (result.ResultCode === '0') {
          statusDiv.innerHTML = `<p class="success">Payment successful! Order confirmed.</p>`;
          clearInterval(poll);
          setTimeout(() => modal.remove(), 2000);
        } else if (attempts >= maxAttempts) {
          statusDiv.innerHTML = `<p class="warning">Payment pending. Please check your M-Pesa for confirmation.</p>`;
          clearInterval(poll);
        }
        attempts++;
      });
    }, 1000);
  }
}

// Initialize M-Pesa manager
const mpesaManager = new MpesaPaymentManager();
