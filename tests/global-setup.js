// No MongoMemoryServer - use Atlas test DB instead (fast, no 740MB download)
export default async function setup() {
  console.log('Using Atlas test DB for tests - skipping MongoMemoryServer download');
  return async () => {};
}