import dotenv from 'dotenv';
dotenv.config();

import { getChapa } from '../src/lib/chapa/client';

async function run() {
  if (!process.env.CHAPA_SECRET_KEY) {
    console.error('ERROR: CHAPA_SECRET_KEY is not set. Set it in .env or environment.');
    process.exit(1);
  }

  const chapa = getChapa();
  console.log('Chapa client initialized with configured secret key.');

  try {
    console.log('Fetching balance...');
    const balance = await chapa.getBalance();
    console.log('CHAPA LIVE BALANCE:', balance);
  } catch (err) {
    console.error('Failed to fetch Chapa balance:', err);
  }

  try {
    console.log('Fetching transactions...');
    const txs = await chapa.getTransactions();
    console.log('CHAPA LIVE TRANSACTIONS:', JSON.stringify(txs, null, 2));
  } catch (err) {
    console.error('Failed to fetch Chapa transactions:', err);
  }
}
run();
