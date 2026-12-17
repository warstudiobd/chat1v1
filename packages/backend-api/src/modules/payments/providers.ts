/**
 * Web payment provider adapter. Pick one with PAYMENT_PROVIDER and implement it here.
 * Until one is configured, coin purchases are disabled and return 503.
 *
 * Rules for every provider:
 * - Credit coins only from a verified webhook, never from the browser's redirect.
 * - parseWebhook must check the provider's signature against the raw request body.
 */
export interface CheckoutInput {
  orderId: string;
  userId: string;
  usdCents: number;
  description: string;
  successUrl: string;
  cancelUrl: string;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CheckoutInput): Promise<{ providerRef: string; checkoutUrl: string }>;
  /** Returns the provider reference and outcome, or null when the signature is invalid. */
  parseWebhook(
    headers: Record<string, string | string[] | undefined>,
    rawBody: Buffer,
  ): { providerRef: string; outcome: 'PAID' | 'FAILED' } | null;
}

export function getPaymentProvider(): PaymentProvider | null {
  const name = process.env.PAYMENT_PROVIDER?.trim();
  if (!name) return null;
  // Register real adapters here, e.g. if (name === 'stripe') return new StripeProvider();
  return null;
}
