import dotenv from 'dotenv';
dotenv.config();

import { getChapa } from '../src/lib/chapa/client';

async function main() {
  if (!process.env.CHAPA_SECRET_KEY) {
    console.error('ERROR: CHAPA_SECRET_KEY is not set in environment variables.');
    console.error('Create a .env file with CHAPA_SECRET_KEY=your-key or set it in your shell.');
    process.exit(1);
  }

  const chapa = getChapa();
  const banks = await chapa.getBanks();
  console.log('BANKS:', JSON.stringify(banks, null, 2));
  console.log(`Total: ${banks.length} banks`);
}

main().catch(console.error);
