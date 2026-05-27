import { createHash } from "node:crypto";

import { getProofNetworkConfig } from "@/lib/proof-network";

type WalrusCreateResponse = {
  newlyCreated?: {
    blobObject: {
      id: string;
      registeredEpoch: number;
      blobId: string;
      size: number;
      encodingType: string;
      certifiedEpoch: number | null;
      storage: {
        id: string;
        startEpoch: number;
        endEpoch: number;
        storageSize: number;
      };
      deletable: boolean;
    };
    resourceOperation: {
      registerFromScratch?: {
        encodedLength: number;
        epochsAhead: number;
      };
    };
    cost: number;
  };
  alreadyCertified?: {
    blobId: string;
    event: {
      txDigest: string;
      eventSeq: string;
    };
    endEpoch: number;
  };
};

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function sha256Hex(input: string) {
  return createHash("sha256").update(input).digest("hex");
}

export type WalrusReadbackResult = {
  aggregatorUrl: string;
  readbackStatus: number | null;
  readbackPath: "blobId" | "objectId" | null;
  readbackHash: string | null;
  uploadVerified: boolean;
};

export type WalrusUploadResult = {
  publisherUrl: string;
  aggregatorUrl: string;
  blobId: string;
  blobObjectId: string | null;
  storageObjectId: string | null;
  registeredEpoch: number | null;
  certifiedEpoch: number | null;
  storageStartEpoch: number | null;
  storageEndEpoch: number | null;
  storageCost: number | null;
  responseKind: "newlyCreated" | "alreadyCertified";
  uploadVerified: boolean;
  readbackStatus: number | null;
  readbackPath: "blobId" | "objectId" | null;
  readbackHash: string | null;
  contentHash: string;
};

async function readWalrusText(url: string) {
  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
    });

    return {
      status: response.status,
      ok: response.ok,
      text: response.ok ? await response.text() : null,
    };
  } catch {
    return {
      status: null,
      ok: false,
      text: null,
    };
  }
}

export async function verifyWalrusReadback(input: {
  blobId: string;
  blobObjectId?: string | null;
  expectedContentHash: string;
}): Promise<WalrusReadbackResult> {
  const config = getProofNetworkConfig();
  let readbackStatus: number | null = null;
  let readbackHash: string | null = null;
  let readbackPath: "blobId" | "objectId" | null = null;

  for (let attempt = 0; attempt < config.walrusReadbackRetries; attempt += 1) {
    const byBlob = await readWalrusText(
      `${config.walrusAggregatorUrl}/v1/blobs/${input.blobId}`
    );

    readbackStatus = byBlob.status;

    if (byBlob.ok && byBlob.text !== null) {
      readbackHash = sha256Hex(byBlob.text);
      readbackPath = "blobId";
      break;
    }

    if (input.blobObjectId) {
      const byObject = await readWalrusText(
        `${config.walrusAggregatorUrl}/v1/blobs/by-object-id/${input.blobObjectId}`
      );

      readbackStatus = byObject.status;

      if (byObject.ok && byObject.text !== null) {
        readbackHash = sha256Hex(byObject.text);
        readbackPath = "objectId";
        break;
      }
    }

    if (attempt < config.walrusReadbackRetries - 1) {
      await pause(config.walrusReadbackDelayMs);
    }
  }

  return {
    aggregatorUrl: config.walrusAggregatorUrl,
    readbackStatus,
    readbackPath,
    readbackHash,
    uploadVerified: readbackHash === input.expectedContentHash,
  };
}

export async function uploadProofToWalrus(payload: string): Promise<WalrusUploadResult> {
  const config = getProofNetworkConfig();
  const contentHash = sha256Hex(payload);

  const uploadResponse = await fetch(
    `${config.walrusPublisherUrl}/v1/blobs?epochs=${config.walrusEpochs}`,
    {
      method: "PUT",
      headers: {
        "content-type": "application/json",
      },
      body: payload,
      cache: "no-store",
    }
  );

  if (!uploadResponse.ok) {
    const text = await uploadResponse.text();
    throw new Error(`Walrus upload failed with ${uploadResponse.status}: ${text}`);
  }

  const result = (await uploadResponse.json()) as WalrusCreateResponse;
  const created = result.newlyCreated?.blobObject;
  const certified = result.alreadyCertified;
  const blobId = created?.blobId || certified?.blobId;

  if (!blobId) {
    throw new Error("Walrus upload succeeded but no blob ID was returned.");
  }

  const readback = await verifyWalrusReadback({
    blobId,
    blobObjectId: created?.id || null,
    expectedContentHash: contentHash,
  });

  return {
    publisherUrl: config.walrusPublisherUrl,
    aggregatorUrl: config.walrusAggregatorUrl,
    blobId,
    blobObjectId: created?.id || null,
    storageObjectId: created?.storage.id || null,
    registeredEpoch: created?.registeredEpoch ?? null,
    certifiedEpoch: created?.certifiedEpoch ?? null,
    storageStartEpoch: created?.storage.startEpoch ?? null,
    storageEndEpoch: created?.storage.endEpoch ?? certified?.endEpoch ?? null,
    storageCost: result.newlyCreated?.cost ?? null,
    responseKind: created ? "newlyCreated" : "alreadyCertified",
    uploadVerified: readback.uploadVerified,
    readbackStatus: readback.readbackStatus,
    readbackPath: readback.readbackPath,
    readbackHash: readback.readbackHash,
    contentHash,
  };
}
