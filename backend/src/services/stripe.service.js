import Stripe from 'stripe';

// Initialize Stripe with secret key from environment variables
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'dummy_stripe_key');

/**
 * Create a Stripe Checkout Session for subscription upgrade
 * @param {Object} options 
 * @param {string} options.userId - User ID making the payment
 * @param {string} options.email - User email
 * @param {string} options.plan - Plan name ('pro' or 'enterprise')
 * @param {number} options.amount - Amount in smallest currency unit (e.g. paise / cents)
 * @returns {Promise<Object>} - Stripe checkout session object
 */
export const createStripeCheckoutSession = async ({ userId, email, plan, amount }) => {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: {
              name: `SynthoAI ${plan.toUpperCase()} Plan`,
              description: `Upgrade your account to ${plan} tier for extended AI tokens limit.`,
            },
            unit_amount: amount * 100, // Amount in paise
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard?payment=success&plan=${plan}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/pricing?payment=cancelled`,
      metadata: {
        userId: userId.toString(),
        plan,
      },
    });

    return session;
  } catch (error) {
    console.error('Stripe Service Error:', error);
    throw new Error(`Stripe session creation failed: ${error.message}`);
  }
};