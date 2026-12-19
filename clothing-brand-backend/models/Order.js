import mongoose from 'mongoose';

const orderSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    orderItems: [
      {
        name: { type: String, required: true },
        qty: { type: Number, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        selectedSize: { type: String },
        selectedColor: { type: String },
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: 'Product',
        },
      },
    ],
    shippingAddress: {
      name: { type: String },
      email: { type: String },
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
      phoneNumber: { type: String },
      // Wholesale buyers: their shop and GST number, both optional
      businessName: { type: String },
      gstin: { type: String },
    },
    paymentMethod: {
      type: String,
      required: true,
    },
    paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String },
    },
    taxPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    shippingPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    discountAmount: {
      type: Number,
      default: 0.0,
    },
    couponCode: {
      type: String,
    },
    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    isPaid: {
      type: Boolean,
      required: true,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    isDelivered: {
      type: Boolean,
      required: true,
      default: false,
    },
    deliveredAt: {
      type: Date,
    },
    status: {
      type: String,
      required: true,
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      default: 'unpaid',
    },
    orderStatus: {
      type: String,
      default: 'processing',
    },
    razorpayOrderId: {
      type: String,
    },
    razorpayPaymentId: {
      type: String,
    },
    razorpaySignature: {
      type: String,
    },
    awbNumber: {
      type: String,
    },
    courierName: {
      type: String,
    },
    trackingUrl: {
      type: String,
    },
    labelPdf: {
      type: String,
    },
    // Hash of the checkout token the buyer's browser holds (see utils/orderAccess.js)
    checkoutTokenHash: {
      type: String,
      select: false,
    },
    // Size exchange requested by the customer from My Account (7-day exchange policy)
    exchangeRequest: {
      reason: { type: String },
      preferredSize: { type: String },
      details: { type: String },
      status: { type: String, enum: ['requested', 'approved', 'rejected', 'completed'] },
      requestedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

// The checkout token hash is only for access checks and never leaves the server
orderSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.checkoutTokenHash;
    return ret;
  },
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
