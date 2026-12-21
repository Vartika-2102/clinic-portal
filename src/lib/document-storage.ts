
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Private directory outside the Next.js project.
// Never place patient files inside public/.
const STORAGE_DIR = path.resolve(
  process.cwd(),
  "..",
  "clinic-portal-private-uploads",
);

function getSafePath(storageKey: string) {
  // Only UUID storage keys are accepted. This prevents path traversal.
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      storageKey,
    )
  ) {
    throw new Error("Invalid document storage key");
  }

  return path.join(STORAGE_DIR, storageKey);
}

export async function savePrivateDocument(
  buffer: Buffer,
): Promise<string> {
  await mkdir(STORAGE_DIR, { recursive: true });

  const storageKey = randomUUID();
  const filePath = getSafePath(storageKey);

  // wx prevents overwriting an existing file.
  await writeFile(filePath, buffer, { flag: "wx", mode: 0o600 });

  return storageKey;
}

export async function readPrivateDocument(
  storageKey: string,
): Promise<Buffer> {
  return readFile(getSafePath(storageKey));
}

export async function deletePrivateDocument(
  storageKey: string,
): Promise<void> {
  try {
    await unlink(getSafePath(storageKey));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}
