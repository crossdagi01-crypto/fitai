const { reconcileUserWallet } = require('../src/lib/security');

async function run() {
  try {
    const result = await reconcileUserWallet('cmpglqx4y0000gdlo5zuk75rd');
    console.log("RECONCILIATION RESULT:", result);
  } catch (err) {
    console.error("Error in reconciliation:", err);
  }
}
run();
