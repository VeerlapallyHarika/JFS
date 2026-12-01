import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { AuthSession, LoginRequest, RegisterRequest, User, Role, PatientProfile } from "@/types";
import { saveSession, clearSession, saveCachedUser } from "@/lib/session";
import { db, setCurrentUserId, delay, currentUserId, saveMockUsers, saveMockProfiles } from "./mock/db";
import { DEMO_PASSWORD } from "./mock/fixtures/users";

/**
 * Securely hash passwords in client/mock mode using standard Web Crypto SHA-256.
 * Prefix hash with `sha256:` so cleartext passwords (like legacy seed accounts) can be checked and upgraded.
 */
async function hashPassword(plain: string): Promise<string> {
  const enc = new TextEncoder().encode(plain);
  const hashBuf = await crypto.subtle.digest("SHA-256", enc);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return "sha256:" + hashArr.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyPassword(inputPassword: string, storedPasswordHash: string): Promise<boolean> {
  if (storedPasswordHash.startsWith("sha256:")) {
    const computed = await hashPassword(inputPassword);
    return computed === storedPasswordHash;
  }
  // Fallback for plain demo password
  return inputPassword === storedPasswordHash;
}

/**
 * Authentication service.
 *
 * Mock mode issues a clearly fake token and stores the demo user locally.
 * Real mode targets `POST /api/v1/auth/login` and `POST /api/v1/auth/register`
 * on the Spring Boot backend, which issues a signed JWT.
 */

function fakeJwt(sub: string, role: Role): string {
  // btoa only handles Latin1, so encode the JSON as UTF-8 bytes first.
  const enc = (obj: unknown) =>
    btoa(
      encodeURIComponent(JSON.stringify(obj)).replace(
        /%([0-9A-F]{2})/g,
        (_m, hex: string) => String.fromCharCode(parseInt(hex, 16)),
      ),
    )
      .replace(/=+$/, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  const header = enc({ alg: "none", typ: "JWT", demo: true });
  const payload = enc({ sub, role, note: "DEMO TOKEN - NOT A REAL JWT" });
  return `${header}.${payload}.demo-signature`;
}

function toSession(user: User): AuthSession {
  return {
    accessToken: fakeJwt(user.id, user.role),
    tokenType: "Bearer",
    expiresIn: 8 * 60 * 60,
    user,
  };
}

function persist(session: AuthSession): AuthSession {
  saveSession(session.accessToken, session.expiresIn);
  saveCachedUser(JSON.stringify(session.user));
  setCurrentUserId(session.user.id);
  return session;
}

export async function login(credentials: LoginRequest): Promise<AuthSession> {
  if (IS_MOCK) {
    await delay(600);
    const email = credentials.email.trim().toLowerCase();
    const match = db.users.find((u) => u.email.toLowerCase() === email);

    const isMatchValid = match ? await verifyPassword(credentials.password, match.password) : false;

    if (!match || !isMatchValid) {
      const error = new Error("That email and password combination was not recognised.") as Error & {
        status: number;
        code: string;
      };
      error.status = 401;
      error.code = "INVALID_CREDENTIALS";
      throw error;
    }

    const { password: _ignored, ...safeUser } = match;
    return persist(toSession(safeUser));
  }

  const session = await http.post<AuthSession>("/auth/login", credentials, { anonymous: true });
  return persist(session);
}

export async function register(input: RegisterRequest): Promise<AuthSession> {
  if (IS_MOCK) {
    await delay(700);
    const email = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      const error = new Error("An account already exists for that email address.") as Error & {
        status: number;
        code: string;
      };
      error.status = 409;
      error.code = "EMAIL_TAKEN";
      throw error;
    }

    const passwordHash = await hashPassword(input.password);
    const userId = `user-${Date.now()}`;
    const user: User & { password: string } = {
      id: userId,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone,
      role: "PATIENT",
      createdAt: new Date().toISOString(),
      emailVerified: false,
      password: passwordHash,
    };
    db.users.push(user);
    saveMockUsers(db.users);

    // Create corresponding patient profile
    const patientProfile: PatientProfile = {
      id: `pat-${Date.now()}`,
      userId,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      createdAt: user.createdAt,
    };
    db.patientProfiles[userId] = patientProfile;
    saveMockProfiles(db.patientProfiles);

    const { password: _ignored, ...safeUser } = user;
    return persist(toSession(safeUser));
  }

  const session = await http.post<AuthSession>("/auth/register", input, { anonymous: true });
  return persist(session);
}

export async function fetchMe(): Promise<User> {
  if (IS_MOCK) {
    await delay(250);
    const id = currentUserId;
    const match = db.users.find((u) => u.id === id);
    if (!match) throw new Error("No active session.");
    const { password: _ignored, ...safeUser } = match;
    return safeUser;
  }
  return http.get<User>("/patients/me");
}

export function logout(): void {
  clearSession();
  setCurrentUserId(null);
}

/** Home route for each role — used by the router after sign-in. */
export const ROLE_HOME: Record<Role, string> = {
  PATIENT: "/patient",
  DOCTOR: "/doctor",
  HOSPITAL_ADMIN: "/admin/hospital",
  PLATFORM_ADMIN: "/admin/platform",
};
