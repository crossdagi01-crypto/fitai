import crypto from 'crypto';
import { Chapa, SplitType, verifyWebhookSignature } from 'chapa-nodejs';
import { prisma } from '@/lib/prisma';

// Type definitions
export type ChapaPaymentMethod = 'card' | 'mobile_money' | 'bank_transfer' | 'wallet';
export type ChapaCurrency = 'ETB' | 'USD' | 'KES';
export type ChapaPaymentType = 'subscription' | 'usage_based' | 'payout';

export interface ChapaSubaccountPayload {
  business_name: string;
  account_name: string;
  bank_code: string;
  account_number: string;
  split_type: 'percentage' | 'flat';
  split_value: number;
}

export interface ChapaInitializePayload {
  amount: number;
  currency: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  tx_ref: string;
  callback_url: string;
  return_url: string;
  customization?: {
    title?: string;
    description?: string;
    logo?: string;
  };
  subaccounts?: Array<{
    subaccount: string;
    split_type?: 'percentage' | 'flat';
    split_value?: number;
  }>;
  meta?: Record<string, any>;
}

export interface ChapaVerifyResponse {
  message: string;
  status: string;
  data: {
    first_name: string;
    last_name: string;
    email: string;
    phone_number: string;
    amount: number;
    charge: number;
    currency: string;
    status: 'success' | 'failed' | 'pending';
    reference: string;
    tx_ref: string;
    meta?: Record<string, any>;
  };
}

export interface ChapaBank {
  id: string;
  name: string;
  code: string;
}

async function fetchWithTimeout(url: string, options: any, timeoutMs = 2000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

class ChapaClient {
  private secretKey: string;
  private webhookSecret: string;
  private sdk: Chapa | null = null;

  constructor() {
    this.secretKey = process.env.CHAPA_SECRET_KEY || process.env.CHAPA_API_KEY || '';
    this.webhookSecret = process.env.CHAPA_WEBHOOK_SECRET || '';

    if (!this.secretKey) {
      throw new Error(
        'CHAPA_SECRET_KEY or CHAPA_API_KEY is required. Payments cannot be processed without a valid Chapa secret key. ' +
          'Set the environment variable in your deployment configuration.'
      );
    }

    this.sdk = new Chapa({
      secretKey: this.secretKey,
      webhookSecret: this.webhookSecret || undefined
    });
  }

  async initializeTransaction(
    payload: ChapaInitializePayload
  ): Promise<{ checkout_url: string; status: string }> {
    try {
      const userId = payload.meta?.userId;
      if (userId) {
        const paymentType = payload.meta?.type || payload.meta?.paymentType || 'subscription';
        await prisma.chapaPayment.upsert({
          where: { tx_ref: payload.tx_ref },
          update: {},
          create: {
            userId,
            reference: payload.tx_ref,
            tx_ref: payload.tx_ref,
            amount: payload.amount,
            currency: payload.currency || 'ETB',
            paymentType,
            status: 'pending'
          }
        });
      }
    } catch (dbErr) {
      console.error('[ChapaClient] Failed to log pending ChapaPayment:', dbErr);
    }

    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const subaccounts = payload.subaccounts?.map((sub) => ({
        id: sub.subaccount,
        split_type: sub.split_type === 'percentage' ? SplitType.PERCENTAGE : SplitType.FLAT,
        split_value: sub.split_value
      }));

      const response = await this.sdk.initialize({
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        phone_number: payload.phone_number,
        currency: payload.currency,
        amount: String(payload.amount),
        tx_ref: payload.tx_ref,
        callback_url: payload.callback_url,
        return_url: payload.return_url,
        customization: payload.customization,
        subaccounts
      });

      return {
        checkout_url: response.data?.checkout_url || '',
        status: response.status
      };
    } catch (error) {
      console.error('[Chapa SDK Error] initializeTransaction failed:', error);
      throw error;
    }
  }

  async verifyTransaction(txRef: string): Promise<ChapaVerifyResponse> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await this.sdk.verify({ tx_ref: txRef });
      return {
        message: response.message,
        status: response.status,
        data: {
          first_name: response.data.first_name,
          last_name: response.data.last_name,
          email: response.data.email,
          phone_number: (response.data as any).phone_number || '',
          amount: Number(response.data.amount),
          charge: Number(response.data.charge),
          currency: response.data.currency,
          status: response.data.status as 'success' | 'failed' | 'pending',
          reference: response.data.reference,
          tx_ref: response.data.tx_ref,
          meta: (response.data.meta as Record<string, any>) || {}
        }
      };
    } catch (error) {
      console.error('[Chapa SDK Error] verifyTransaction failed:', error);
      throw error;
    }
  }

  async initiateTransfer(payload: {
    amount: number;
    currency: string;
    account_name: string;
    bank_code: number;
    account_number: string;
    reference: string;
  }): Promise<{ status: string; message: string; data: any }> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await this.sdk.transfer({
        account_name: payload.account_name,
        account_number: payload.account_number,
        amount: String(payload.amount),
        currency: payload.currency,
        reference: payload.reference,
        bank_code: Number(payload.bank_code)
      });

      return {
        status: response.status,
        message: response.message,
        data: { reference: response.data }
      };
    } catch (error) {
      console.error('[Chapa SDK Error] initiateTransfer failed:', error);
      throw error;
    }
  }

  async verifyTransfer(reference: string): Promise<{ status: string; message: string; data: any }> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await fetchWithTimeout(
        `https://api.chapa.co/v1/transfers/verify/${reference}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.secretKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Chapa transfer verification API returned ${response.status}`);
      }

      const json = await response.json();
      return {
        status: json.status,
        message: json.message,
        data: json.data
      };
    } catch (error) {
      console.error('[Chapa SDK Error] verifyTransfer failed:', error);
      throw error;
    }
  }

  async createSubaccount(
    payload: ChapaSubaccountPayload
  ): Promise<{ subaccount_id: string; status: string }> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await this.sdk.createSubaccount({
        business_name: payload.business_name,
        account_name: payload.account_name,
        bank_code: Number(payload.bank_code),
        account_number: payload.account_number,
        split_type: payload.split_type === 'percentage' ? SplitType.PERCENTAGE : SplitType.FLAT,
        split_value: payload.split_value
      });

      return {
        subaccount_id: response.data,
        status: response.status
      };
    } catch (error) {
      console.error('[Chapa SDK Error] createSubaccount failed:', error);
      throw error;
    }
  }

  async getBanks(): Promise<ChapaBank[]> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await this.sdk.getBanks();
      const rawBanks = response.data || [];
      return rawBanks.map((bank: any) => ({
        id: String(bank.id),
        name: bank.name,
        code: String(bank.id)
      }));
    } catch (error) {
      console.error('[Chapa SDK Error] getBanks failed:', error);
      throw error;
    }
  }

  async getBalance(): Promise<{ balance: number; currency: string }> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await fetchWithTimeout('https://api.chapa.co/v1/balances', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Chapa balance API returned ${response.status}`);
      }

      const json = await response.json();
      const balances = Array.isArray(json.data) ? json.data : [];
      const etbBalance = balances.find((b: any) => b.currency === 'ETB') || balances[0];

      return {
        balance: Number(etbBalance?.available_balance || 0),
        currency: etbBalance?.currency || 'ETB'
      };
    } catch (error) {
      console.error('[Chapa SDK Error] getBalance failed:', error);
      throw error;
    }
  }

  async getTransactions(): Promise<any> {
    if (!this.sdk) {
      throw new Error('Chapa SDK not initialized. Check CHAPA_SECRET_KEY configuration.');
    }

    try {
      const response = await fetchWithTimeout('https://api.chapa.co/v1/transactions', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Chapa transactions API returned ${response.status}`);
      }

      const json = await response.json();
      if (json.data && Array.isArray(json.data.transactions)) {
        json.data.transactions = json.data.transactions.map((tx: any) => ({
          ...tx,
          customer: tx.customer || {
            first_name: tx.first_name || 'Guest',
            last_name: tx.last_name || 'User',
            email: tx.email || 'no-email@example.com',
            mobile: tx.mobile || ''
          }
        }));
      }
      return json;
    } catch (error) {
      console.error('[Chapa SDK Error] getTransactions failed:', error);
      throw error;
    }
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const webhookSecret = this.webhookSecret || this.secretKey;
    if (!webhookSecret) {
      throw new Error(
        'Chapa webhook secret not configured. Set CHAPA_WEBHOOK_SECRET or CHAPA_SECRET_KEY.'
      );
    }

    try {
      return verifyWebhookSignature(rawBody, signature, webhookSecret);
    } catch (error) {
      console.warn('[Chapa SDK Webhook signature error] Fallback to manual check:', error);
      const hash = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
      return hash === signature;
    }
  }
}

// Singleton helper
let chapaInstance: ChapaClient | null = null;
export function getChapa(): ChapaClient {
  if (!chapaInstance) {
    chapaInstance = new ChapaClient();
  }
  return chapaInstance;
}

// ─────────────────────────────────────────────────────────────────────────────
// BACKWARD-COMPATIBILITY EXPORTS (Formerly from @/lib/chapa-payments)
// ─────────────────────────────────────────────────────────────────────────────

async function processSuccessfulPayment(
  userId: string,
  paymentType: ChapaPaymentType,
  amount: number
) {
  if (paymentType === 'subscription') {
    let plan: 'ESSENTIAL' | 'PRO' | 'ELITE' = 'ESSENTIAL';
    if (amount >= 1000) plan = 'ELITE';
    else if (amount >= 500) plan = 'PRO';
    await prisma.user.update({ where: { id: userId }, data: { plan } });
  }
}

/** Initialize Chapa payment */
export async function initiateChapaPayment(
  userId: string,
  amount: number,
  currency: ChapaCurrency = 'ETB',
  paymentType: ChapaPaymentType = 'subscription',
  _metadata?: any
): Promise<any> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true }
  });
  if (!user) throw new Error('User not found');

  const chapa = getChapa();
  const txRef = `fitlife-${userId}-${Date.now()}`;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://fitness.gnexuset.com';

  const checkoutData = await chapa.initializeTransaction({
    amount,
    currency,
    email: user.email,
    first_name: user.name?.split(' ')[0] ?? 'User',
    last_name: user.name?.split(' ')[1] ?? 'FitLife',
    tx_ref: txRef,
    callback_url: `${baseUrl}/api/chapa/webhook`,
    return_url: `${baseUrl}/dashboard/billing?success=1&tx_ref=${txRef}`,
    customization: { title: 'FitLife AI', description: `Payment for ${paymentType}` },
    meta: {
      userId,
      paymentType,
      plan:
        paymentType === 'subscription'
          ? amount >= 1000
            ? 'ELITE'
            : amount >= 500
              ? 'PRO'
              : 'ESSENTIAL'
          : undefined
    }
  });

  await prisma.chapaPayment.create({
    data: {
      userId,
      reference: txRef,
      tx_ref: txRef,
      amount,
      currency,
      paymentType,
      status: 'pending',
      chapaResponse: checkoutData as any
    }
  });

  return {
    status: checkoutData.status,
    message: 'Transaction initialized',
    data: { checkout_url: checkoutData.checkout_url, auth_code: '' }
  };
}

/** Verify Chapa payment */
export async function verifyChapaPayment(txRef: string): Promise<any> {
  const chapa = getChapa();
  const data = await chapa.verifyTransaction(txRef);

  const payment = await prisma.chapaPayment.findUnique({ where: { tx_ref: txRef } });
  if (payment) {
    await prisma.chapaPayment.update({
      where: { id: payment.id },
      data: { status: data.data.status, verifiedAt: new Date(), chapaResponse: data as any }
    });

    if (data.data.status === 'success') {
      const { finalizeVerifiedChapaTransaction } = await import('@/lib/payments/chapa-service');
      await finalizeVerifiedChapaTransaction(txRef, data.data, 'verify');
    }
  }

  return data;
}

/** Create Chapa transfer for partner payouts */
export async function createChapaTransfer(
  partnerId: string,
  amount: number,
  currency: ChapaCurrency = 'ETB'
) {
  const partner = await prisma.partner.findUnique({
    where: { id: partnerId },
    select: { payoutDetails: true, name: true }
  });
  if (!partner) throw new Error('Partner not found');

  const payoutDetails = partner.payoutDetails as any;
  if (!payoutDetails?.accountNumber) throw new Error('Partner account details not configured');

  const chapa = getChapa();
  const txRef = `fitlife-payout-${partnerId}-${Date.now()}`;
  const data = await chapa.initiateTransfer({
    account_number: payoutDetails.accountNumber,
    amount,
    currency,
    account_name: partner.name || payoutDetails.accountName || 'FitLife Partner',
    bank_code: Number(payoutDetails.bankCode || 1),
    reference: txRef
  });

  await prisma.chapaTransfer.create({
    data: {
      partnerId,
      amount,
      currency,
      recipientAccount: payoutDetails.accountNumber,
      recipientBank: payoutDetails.bankName ?? 'Unknown',
      status: 'pending',
      chapaTransferId: data.data?.reference || txRef
    }
  });

  return data;
}

/** Handle Chapa webhook */
export async function handleChapaWebhook(payload: any): Promise<void> {
  const chapa = getChapa();

  await prisma.chapaWebhook.create({
    data: {
      eventType: payload.event || 'charge.success',
      txRef: payload.tx_ref,
      status: payload.status,
      amount: Number(payload.amount || 0),
      payload
    }
  });

  if (payload.event === 'charge.success') {
    await verifyChapaPayment(payload.tx_ref);
  } else if (payload.event === 'charge.failed') {
    const payment = await prisma.chapaPayment.findUnique({ where: { tx_ref: payload.tx_ref } });
    if (payment) {
      await prisma.chapaPayment.update({ where: { id: payment.id }, data: { status: 'failed' } });
    }
  }
}

/** Get payment history */
export async function getPaymentHistory(userId: string, limit = 50) {
  return prisma.chapaPayment.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit
  });
}

/** Get transfer history */
export async function getTransferHistory(partnerId: string, limit = 50) {
  return prisma.chapaTransfer.findMany({
    where: { partnerId },
    orderBy: { createdAt: 'desc' },
    take: limit
  });
}

/** Get payment status */
export async function getPaymentStatus(txRef: string) {
  return prisma.chapaPayment.findUnique({ where: { tx_ref: txRef } });
}

export function convertUsdToEtb(usdAmount: number, rate = 115): number {
  return Math.round(usdAmount * rate * 100) / 100;
}

export function getChapaPaymentMethods() {
  return [
    {
      id: 'card' as ChapaPaymentMethod,
      name: 'Card Payment',
      description: 'Visa, Mastercard, Amex',
      icon: 'credit-card'
    },
    {
      id: 'mobile_money' as ChapaPaymentMethod,
      name: 'Mobile Money',
      description: 'Telebirr, M-Pesa, Airtel',
      icon: 'smartphone'
    },
    {
      id: 'bank_transfer' as ChapaPaymentMethod,
      name: 'Bank Transfer',
      description: 'Direct bank deposit',
      icon: 'building'
    },
    {
      id: 'wallet' as ChapaPaymentMethod,
      name: 'Chapa Wallet',
      description: 'Instant wallet payment',
      icon: 'wallet'
    }
  ];
}

export function getChapaPricingTiers() {
  return {
    ESSENTIAL: {
      name: 'Essential',
      etbPrice: 250,
      usdPrice: 2.17,
      features: ['7-day meal plan', 'Basic workout tracking', 'Coach messages']
    },
    PRO: {
      name: 'Pro',
      etbPrice: 500,
      usdPrice: 4.35,
      features: [
        'Everything in Essential',
        '4-week training program',
        'Progress analytics',
        'Priority support'
      ]
    },
    ELITE: {
      name: 'Elite',
      etbPrice: 1000,
      usdPrice: 8.7,
      features: [
        'Everything in Pro',
        '1-on-1 AI coach chat',
        'Custom meal planning',
        'Partner discounts'
      ]
    }
  };
}

export function validateChapaPaymentRequest(
  amount: number,
  currency: ChapaCurrency,
  email: string
) {
  const errors: string[] = [];
  if (amount <= 0) errors.push('Amount must be greater than 0');
  if (!['ETB', 'USD', 'KES'].includes(currency)) errors.push('Invalid currency');
  if (!email?.includes('@')) errors.push('Invalid email address');
  return { valid: errors.length === 0, errors };
}
