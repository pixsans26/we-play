import { initializeApp, getApps, cert, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import fs from "fs";
import path from "path";

let initialized = false;
let initAttempted = false;

function ensureFirebaseAdmin(): boolean {
  if (initialized || getApps().length > 0) {
    initialized = true;
    return true;
  }
  if (initAttempted) return false;
  initAttempted = true;

  try {
    // 1. JSON string in env var (e.g. Easypanel / Docker)
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      initializeApp({
        credential: cert(serviceAccount),
      });
      initialized = true;
      console.log("[FirebaseAdmin] Initialized from FIREBASE_SERVICE_ACCOUNT_JSON");
      return true;
    }

    // 2. Individual env vars
    if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
      });
      initialized = true;
      console.log("[FirebaseAdmin] Initialized from FIREBASE_* env vars");
      return true;
    }

    // 3. Local service account file if present
    const localKeyPath = path.resolve(process.cwd(), "firebase-service-account.json");
    if (fs.existsSync(localKeyPath)) {
      const serviceAccount = JSON.parse(fs.readFileSync(localKeyPath, "utf-8"));
      initializeApp({
        credential: cert(serviceAccount),
      });
      initialized = true;
      console.log("[FirebaseAdmin] Initialized from firebase-service-account.json");
      return true;
    }

    // 4. GOOGLE_APPLICATION_CREDENTIALS
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      initializeApp({
        credential: applicationDefault(),
      });
      initialized = true;
      console.log("[FirebaseAdmin] Initialized from GOOGLE_APPLICATION_CREDENTIALS");
      return true;
    }

    console.warn("[FirebaseAdmin] No credentials configured — Firebase Auth user deletion is disabled until FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_* env vars are set.");
    return false;
  } catch (err) {
    console.error("[FirebaseAdmin] Initialization failed:", err);
    return false;
  }
}

export async function deleteFirebaseAuthUser(
  uid: string
): Promise<{ deleted: boolean; message: string }> {
  if (!ensureFirebaseAdmin()) {
    return {
      deleted: false,
      message: "Firebase Admin credentials not configured on server",
    };
  }

  try {
    await getAuth().deleteUser(uid);
    return { deleted: true, message: "Deleted from Firebase Auth" };
  } catch (err: any) {
    if (err?.code === "auth/user-not-found") {
      return {
        deleted: true,
        message: "User already absent in Firebase Auth",
      };
    }
    console.error(`[FirebaseAdmin] Failed to delete user ${uid}:`, err);
    return {
      deleted: false,
      message: err?.message || "Failed to delete user from Firebase Auth",
    };
  }
}
