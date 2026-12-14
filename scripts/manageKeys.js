import { authService } from '../src/services/authService.js';
import { closeDb } from '../src/providers/db.js';

const [, , command, ...args] = process.argv;

async function main() {
  if (command === 'seed') {
    const defaults = [
      { keyId: 'hr_key', rawKey: process.env.SEED_HR_KEY || 'hr_key', team: 'hr' },
      { keyId: 'finance_key', rawKey: process.env.SEED_FINANCE_KEY || 'finance_key', team: 'finance' },
      { keyId: 'general_key', rawKey: process.env.SEED_GENERAL_KEY || 'general_key', team: 'general' },
    ];
    for (const item of defaults) {
      await authService.upsertKey(item);
      console.log(`Upserted active key: ${item.keyId} (team=${item.team})`);
    }
  } else if (command === 'upsert') {
    const [keyId, rawKey, team] = args;
    if (!keyId || !rawKey || !team) {
      console.error('Usage: node scripts/manageKeys.js upsert <keyId> <rawKey> <hr|finance|general>');
      process.exitCode = 1;
      return;
    }
    await authService.upsertKey({ keyId, rawKey, team, status: 'active' });
    console.log(`Upserted active key: ${keyId} (team=${team})`);
  } else if (command === 'revoke') {
    const [keyId] = args;
    if (!keyId) {
      console.error('Usage: node scripts/manageKeys.js revoke <keyId>');
      process.exitCode = 1;
      return;
    }
    const ok = await authService.revokeKey(keyId);
    console.log(ok ? `Revoked key: ${keyId}` : `Key not found: ${keyId}`);
  } else if (command === 'list') {
    const keys = await authService.listKeys();
    console.table(keys);
  } else {
    console.log('Commands: seed | upsert <keyId> <rawKey> <team> | revoke <keyId> | list');
  }
}

try {
  await main();
} finally {
  await closeDb();
}
