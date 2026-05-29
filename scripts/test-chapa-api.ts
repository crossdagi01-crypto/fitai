import { getChapa } from '../src/lib/chapa/client';
import dotenv from 'dotenv';
dotenv.config(); // Load .env environment variables

async function run() {
  const chapa = getChapa();
  console.log("Secret key in env:", process.env.CHAPA_SECRET_KEY);
  console.log("Is Mock Mode in client:", (chapa as any).isMockMode);

  try {
    console.log("Fetching balance...");
    const balance = await chapa.getBalance();
    console.log("CHAPA LIVE BALANCE:", balance);
  } catch (err) {
    console.error("Failed to fetch Chapa balance:", err);
  }

  try {
    console.log("Fetching transactions...");
    const txs = await chapa.getTransactions();
    console.log("CHAPA LIVE TRANSACTIONS:", JSON.stringify(txs, null, 2));
  } catch (err) {
    console.error("Failed to fetch Chapa transactions:", err);
  }
}
run();
