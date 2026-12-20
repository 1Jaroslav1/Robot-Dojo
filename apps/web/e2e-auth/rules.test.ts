import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-robot-dojo",
    firestore: { rules: readFileSync(join(__dirname, "..", "..", "..", "firestore.rules"), "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const db = (uid: string, verified = true) => env.authenticatedContext(uid, { email_verified: verified }).firestore();
const record = () => ({ data: "{}", version: 1, updatedAt: serverTimestamp() });
const own = (uid: string, verified = true) => doc(db(uid, verified), "progress", "alice");

describe("progress/{uid}", () => {
  it("lets a verified learner write, read and delete their own record", async () => {
    await assertSucceeds(setDoc(own("alice"), record()));
    await assertSucceeds(getDoc(own("alice")));
    await assertSucceeds(deleteDoc(own("alice")));
  });

  it("keeps others out", async () => {
    await assertSucceeds(setDoc(own("alice"), record()));
    await assertFails(getDoc(own("bob")));
    await assertFails(setDoc(own("bob"), record()));
    await assertFails(deleteDoc(own("bob")));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "progress", "alice")));
  });

  it("requires a verified email address", async () => {
    await assertFails(setDoc(own("alice", false), record()));
    await assertFails(getDoc(own("alice", false)));
  });

  it("accepts only the expected shape and size", async () => {
    await assertFails(setDoc(own("alice"), { ...record(), extra: 1 }));
    await assertFails(setDoc(own("alice"), { data: "{}", version: 1 }));
    await assertFails(setDoc(own("alice"), { ...record(), data: { a: 1 } }));
    await assertFails(setDoc(own("alice"), { ...record(), data: "x".repeat(900_001) }));
  });

  it("has no other collections", async () => {
    await assertFails(setDoc(doc(db("alice"), "other", "alice"), record()));
  });
});
