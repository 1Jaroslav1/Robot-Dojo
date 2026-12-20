"use client";
import { create } from "zustand";

export interface SessionUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  /** how the account proves who it is; decides how to sign in again before deleting it */
  method: "google" | "password";
}

export type Session =
  | { status: "loading" }
  /** no Firebase config: the site has no accounts */
  | { status: "disabled" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: SessionUser };

export const useSession = create<{ session: Session }>()(() => ({ session: { status: "loading" } }));

export const setSession = (session: Session) => useSession.setState({ session });
