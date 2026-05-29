// Direct fetch using the real Chapa secret key
process.env.CHAPA_SECRET_KEY = 'CHASECK-08jFCTebs51ulFuSxnHGDGsMOF8jNEVx';

import { getChapa } from '../src/lib/chapa/client';

async function main() {
  const chapa = getChapa();
  const banks = await chapa.getBanks();
  console.log('BANKS:', JSON.stringify(banks, null, 2));
  console.log(`Total: ${banks.length} banks`);
}

main().catch(console.error);
