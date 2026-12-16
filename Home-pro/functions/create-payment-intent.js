//Some Stripe API Tests

// domain/.netlify/functions/create-payment-intent
require('dotenv').config()

// Prices and shipping are set here, on the server, so a shopper cannot change them.
// All amounts are in cents, e.g. 2599 is $25.99.
// Payments stay turned off until PRICES has entries and SHIPPING_FEE is a number.
const PRICES = {
  // 'product id': 2599,
}
const SHIPPING_FEE = null
const MAX_QUANTITY = 100

const reply = (statusCode, body) => ({
  statusCode,
  body: JSON.stringify(body),
})

// returns the total in cents, or null if the cart is not valid
const calculateOrderAmount = (cart, prices, shippingFee) => {
  if (!Array.isArray(cart) || cart.length === 0) return null
  let total = shippingFee
  for (const item of cart) {
    const { productId, amount } = item || {}
    if (!Object.prototype.hasOwnProperty.call(prices, productId)) return null
    if (!Number.isInteger(amount) || amount < 1 || amount > MAX_QUANTITY) {
      return null
    }
    total += prices[productId] * amount
  }
  return total
}

exports.handler = async function (event, context) {
  if (event.body) {
    const secretKey = process.env.STRIPE_SECRET_KEY
    if (
      !secretKey ||
      !Number.isInteger(SHIPPING_FEE) ||
      Object.keys(PRICES).length === 0
    ) {
      return reply(503, { msg: 'Payments are not available' })
    }

    let cart
    try {
      cart = JSON.parse(event.body).cart
    } catch (error) {
      return reply(400, { msg: 'Invalid request' })
    }

    const amount = calculateOrderAmount(cart, PRICES, SHIPPING_FEE)
    if (amount === null) {
      return reply(400, { msg: 'Invalid cart' })
    }

    try {
      const stripe = require('stripe')(secretKey)
      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency: 'usd',
      })
      return reply(200, { clientSecret: paymentIntent.client_secret, amount })
    } catch (error) {
      console.error(error)
      return reply(500, { msg: 'Unable to start the payment' })
    }
  }
  return {
    statusCode: 200,
    body: 'Create Payment Intent',
  }
}
