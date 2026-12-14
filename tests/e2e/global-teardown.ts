import { cleanupTestUsers } from "./cleanup";

export default async function globalTeardown() {
  await cleanupTestUsers();
}
