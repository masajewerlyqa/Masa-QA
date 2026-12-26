import "server-only";
import { createSign } from "crypto";

const APPLE_AUDIENCE = "https://appleid.apple.com";

type AppleConfig = { teamId: string; keyId: string; clientId: string; privateKey: string };

function readConfig(): AppleConfig | null {
  const teamId = process.env.APPLE_TEAM_ID;
  const keyId = process.env.APPLE_KEY_ID;
  const clientId = process.env.APPLE_CLIENT_ID ?? "com.masajewelry.app";
  const privateKey = process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!teamId || !keyId || !privateKey) return null;
  return { teamId, keyId, clientId, privateKey };
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export function buildAppleClientSecret(config: AppleConfig, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const header = base64url(JSON.stringify({ alg: "ES256", kid: config.keyId }));
  const payload = base64url(
    JSON.stringify({
      iss: config.teamId,
      iat: nowSeconds,
      exp: nowSeconds + 300,
      aud: APPLE_AUDIENCE,
      sub: config.clientId,
    })
  );
  const signer = createSign("SHA256");
  signer.update(`${header}.${payload}`);
  const signature = signer.sign({ key: config.privateKey, dsaEncoding: "ieee-p1363" });
  return `${header}.${payload}.${base64url(signature)}`;
}

export type AppleRevokeResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "exchange_failed" | "revoke_failed" };

/** Apple Guideline 5.1.1(v): revoke Sign in with Apple tokens when the account is deleted. */
export async function revokeAppleAuthorization(authorizationCode: string): Promise<AppleRevokeResult> {
  const config = readConfig();
  if (!config) return { ok: false, reason: "not_configured" };

  const clientSecret = buildAppleClientSecret(config);
  const tokenResponse = await fetch(`${APPLE_AUDIENCE}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: clientSecret,
      code: authorizationCode,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return { ok: false, reason: "exchange_failed" };
  const tokens = (await tokenResponse.json()) as { refresh_token?: string; access_token?: string };
  const token = tokens.refresh_token ?? tokens.access_token;
  if (!token) return { ok: false, reason: "exchange_failed" };

  const revokeResponse = await fetch(`${APPLE_AUDIENCE}/auth/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: clientSecret,
      token,
      token_type_hint: tokens.refresh_token ? "refresh_token" : "access_token",
    }),
  });
  return revokeResponse.ok ? { ok: true } : { ok: false, reason: "revoke_failed" };
}
