import { Client, Account, Databases, ID } from 'appwrite';

const client = new Client();

client
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1')
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6925f7e8003628848504');

export const account = new Account(client);
export const databases = new Databases(client);

export const DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '6925f91b000dc1b43405';
export const INVOICES_COLLECTION_ID = process.env.NEXT_PUBLIC_APPWRITE_INVOICES_COLLECTION_ID || 'invoices';
export const USERS_COLLECTION_ID = process.env.NEXT_PUBLIC_APPWRITE_USERS_COLLECTION_ID || '';

export { ID };

/**
 * Turns Appwrite SDK errors into messages a person can act on.
 * "Network request failed" / "Failed to fetch" almost always means the browser
 * blocked the call (CORS) because the current hostname is not registered as a
 * Web platform in the Appwrite project, or the project ID / endpoint is wrong.
 */
export function getAppwriteErrorMessage(error: any, fallback = 'Something went wrong. Please try again.'): string {
  const msg: string = error?.message || '';
  const isNetwork =
    !error?.code &&
    /network|failed to fetch|load failed|cors/i.test(msg || 'network');
  if (isNetwork) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this site';
    console.error(
      `[Appwrite] Network error. Add "${host}" as a Web platform in Appwrite Console -> Overview -> Add platform -> Web. ` +
        `Endpoint: ${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1'}`
    );
    return `Cannot reach the server. If you are the developer: register "${host}" as a Web platform in your Appwrite project and check the project ID/endpoint.`;
  }
  if (error?.code === 409) return 'An account with this email already exists. Please sign in.';
  if (error?.code === 429) return 'Too many attempts. Please wait a minute and try again.';
  return msg || fallback;
}

export default client;