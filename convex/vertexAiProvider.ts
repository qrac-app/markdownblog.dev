"use node";
import { createVertex } from '@ai-sdk/google-vertex';

export interface GoogleServiceAccountCredentials {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  client_x509_cert_url: string;
}

export function decodeGoogleCredentials(base64String: string): GoogleServiceAccountCredentials {
  try {
    const jsonString = Buffer.from(base64String, 'base64').toString('utf-8');
    const credentials = JSON.parse(jsonString);
    if (credentials.type !== 'service_account') {
      throw new Error('Expected service_account credentials');
    }
    const hasClientEmail = typeof credentials.client_email === 'string' && credentials.client_email.length > 0;
    const hasPrivateKey = typeof credentials.private_key === 'string' && credentials.private_key.length > 0;
    const hasProjectId = typeof credentials.project_id === 'string' && credentials.project_id.length > 0;
    if (!hasClientEmail || !hasPrivateKey || !hasProjectId) {
      throw new Error('Missing required fields in credentials');
    }
    return credentials as GoogleServiceAccountCredentials;
  } catch {
    throw new Error('Failed to decode Google credentials from base64');
  }
}

export function createVertexProvider() {
  const project = process.env.GOOGLE_VERTEX_PROJECT;
  const location = process.env.GOOGLE_VERTEX_LOCATION || 'us-central1';
  if (!project) {
    throw new Error('GOOGLE_VERTEX_PROJECT is required');
  }
  const base64Credentials = process.env.GOOGLE_APPLICATION_CREDENTIALS_BASE64;
  if (!base64Credentials) {
    throw new Error('GOOGLE_APPLICATION_CREDENTIALS_BASE64 is required for Convex functions');
  }
  const credentials = decodeGoogleCredentials(base64Credentials);
  return createVertex({
    project,
    location,
    googleAuthOptions: {
      credentials: {
        client_email: credentials.client_email,
        private_key: credentials.private_key,
        project_id: credentials.project_id,
      },
    },
  });
}
