// server.js
const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const BASE_URL = 'https://cybqa.pesapal.com/pesapalv3/api'; 


app.post('/auth-token', async (req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/Auth/RequestToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        consumer_key: process.env.CONSUMER_KEY,
        consumer_secret: process.env.CONSUMER_SECRET
      })
    });
    const json = await response.json();
    res.json(json);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit order
app.post('/submit-order', async (req, res) => {
  try {
    const tokenResp = await fetch(`${BASE_URL}/Auth/RequestToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        consumer_key: process.env.CONSUMER_KEY,
        consumer_secret: process.env.CONSUMER_SECRET
      })
    });
    const tokenJson = await tokenResp.json();
    const token = tokenJson.token;

    const { orderReference, amount, currency, description, callbackUrl, cancellationUrl, billingAddress } = req.body;

    const payload = {
      id: orderReference,
      amount,
      currency,
      description,
      callback_url: callbackUrl,
      cancellation_url: cancellationUrl,
      merchant_reference: orderReference,
      billing_address: billingAddress
    };

    const response = await fetch(`${BASE_URL}/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    const json = await response.json();
    res.json(json);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

app.get('/', (req, res) => {
  res.send('Tivee backend is running!');
});
app.get('/payment-success', (req, res) => {
  res.send(`<h2>Payment Successful!</h2><p>Thank you for your purchase. You may close this page.</p>`);
});

app.get('/payment-cancelled', (req, res) => {
  res.send(`<h2>Payment Cancelled</h2><p>Your payment was not completed. You may try again.</p>`);
});
app.post('/ipn', async (req, res) => {
  try {
    const { orderTrackingId } = req.body;

    // Query PesaPal API to check payment status
    const tokenResp = await fetch(`${BASE_URL}/Auth/RequestToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        consumer_key: process.env.CONSUMER_KEY,
        consumer_secret: process.env.CONSUMER_SECRET
      })
    });
    const tokenJson = await tokenResp.json();
    const token = tokenJson.token;

    const statusResp = await fetch(`${BASE_URL}/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const statusJson = await statusResp.json();

    console.log("IPN status:", statusJson);

    // TODO: Update your database with the transaction status

    res.status(200).send("IPN received");
  } catch (err) {
    console.error(err);
    res.status(500).send("IPN error");
  }
});
