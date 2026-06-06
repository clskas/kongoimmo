import { initTestDatabase } from './helpers/db';

export default async function globalSetup(): Promise<void> {
  await initTestDatabase();
}
