import "server-only";

import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

const RECEIPT_BUCKET = "uploads";
const STORAGE_OPERATION_TIMEOUT_MS = 15_000;

function getFiles() {
  return new Files({ adapter: neon({ bucket: RECEIPT_BUCKET }), timeout: STORAGE_OPERATION_TIMEOUT_MS });
}

export function hasPrivateStorageConfiguration() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_REGION,
  );
}

export async function uploadPrivateObject(key: string, bytes: Uint8Array, contentType: string) {
  if (!hasPrivateStorageConfiguration()) throw new Error("Private object storage is not configured");
  return getFiles().upload(key, bytes, { contentType, cacheControl: "no-store" });
}

export async function downloadPrivateObject(key: string) {
  if (!hasPrivateStorageConfiguration()) throw new Error("Private object storage is not configured");
  const file = await getFiles().download(key);
  return { bytes: new Uint8Array(await file.arrayBuffer()), contentType: file.contentType };
}

export async function deletePrivateObject(key: string) {
  if (!hasPrivateStorageConfiguration()) return;
  await getFiles().delete(key);
}

export async function getPrivateObjectUrl(key: string, expiresIn = 300) {
  if (!hasPrivateStorageConfiguration()) throw new Error("Private object storage is not configured");
  return getFiles().url(key, { expiresIn, responseContentDisposition: "inline" });
}
