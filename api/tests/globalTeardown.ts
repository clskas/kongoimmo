import { closeTestApp } from './helpers/app';

export default async function globalTeardown(): Promise<void> {
  await closeTestApp();
}
