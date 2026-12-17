let razorpayScriptPromise = null;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable'));
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => {
        razorpayScriptPromise = null;
        reject(new Error('Failed to load Razorpay Checkout SDK'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Unable to load Razorpay Checkout SDK. Check your internet connection.'));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export async function openRazorpayCheckout({
  keyId,
  orderId,
  amountPaise,
  currency = 'INR',
  name = 'EventHub',
  description = 'Payment',
  prefill = {},
  notes = {},
}) {
  await loadRazorpayScript();

  const resolvedKeyId = keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
  if (!resolvedKeyId) {
    throw new Error('Razorpay Key ID is missing.');
  }

  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout SDK could not be initialized.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: resolvedKeyId,
      amount: amountPaise,
      currency,
      name,
      description,
      order_id: orderId,
      prefill,
      notes,
      theme: { color: '#FF6B00' },
      handler: (response) => {
        resolve({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: () => {
          reject(new Error('Payment cancelled before completion.'));
        },
      },
    });

    rzp.on('payment.failed', (failure) => {
      const msg =
        failure?.error?.description ||
        failure?.error?.reason ||
        'Razorpay payment failed. Please try again.';
      reject(new Error(msg));
    });

    rzp.open();
  });
}
