export default async function globalSetup() {
  // Preview environments take a moment to come up after deploy.
  await new Promise((resolve) => setTimeout(resolve, 5000));
}
