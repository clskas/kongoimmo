import { initTestDatabase, getTestDatabaseUrl } from '../tests/helpers/db';

async function main(): Promise<void> {
  console.log(`Initialisation base de test : ${getTestDatabaseUrl()}`);
  await initTestDatabase();
  console.log('Base de test prête.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
