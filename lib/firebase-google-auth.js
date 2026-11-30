import { GoogleAuthProvider, getRedirectResult, signInWithPopup, signInWithRedirect } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase-client";

function createGoogleProvider() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return provider;
}

/**
 * Attempt Google sign-in via popup and automatically fall back to redirect
 * when a browser or embedded webview blocks window.open().
 */
export async function signInWithGooglePopupOrRedirect() {
    const auth = getFirebaseAuth();
    const provider = createGoogleProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        return result.user;
    }
    catch (error) {
        if (typeof error === "object" && error && "code" in error && error.code === "auth/popup-blocked") {
            await signInWithRedirect(auth, provider);
            return null;
        }
        throw error;
    }
}

export async function consumeGoogleRedirectResult() {
    let auth;
    try {
        auth = getFirebaseAuth();
    }
    catch {
        return null;
    }
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
}

export async function exchangeFirebaseSession(user, nextPath = "/dashboard") {
    const response = await fetch("/api/auth/firebase/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: await user.getIdToken(true) }),
    });
    const data = await response.json();
    if (data.requiresProfile) {
        const target = nextPath === "/report"
            ? `/complete-profile?next=${encodeURIComponent(nextPath)}`
            : "/complete-profile";
        return { destination: target, refresh: false };
    }
    if (!response.ok)
        throw new Error(data.error || "Unable to start your session.");
    return { destination: nextPath, refresh: true };
}

export function googleSignInMessage(error) {
    const code = typeof error === "object" && error && "code" in error ? error.code : "";
    if (code === "auth/operation-not-allowed")
        return "Google sign-in has not been enabled for this Firebase project yet.";
    if (code === "auth/unauthorized-domain")
        return "This website address is not authorised for Google sign-in in Firebase yet.";
    if (code === "auth/popup-blocked")
        return "Your browser blocked the Google sign-in pop-up. Allow pop-ups for this site or sign in with email.";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request")
        return "Google sign-in was cancelled before finishing.";
    if (code === "auth/internal-error")
        return "Google sign-in could not finish. Please try again.";
    return error instanceof Error ? error.message.replace("Firebase: ", "") : "Google sign-in failed.";
}
