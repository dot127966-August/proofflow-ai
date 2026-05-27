import { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";
import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";

import { getProofNetworkConfig } from "@/lib/proof-network";

export type ProofAnchorResult =
  | {
      status: "disabled";
      reason: string;
      packageId: string | null;
      sender: string | null;
    }
  | {
      status: "submitted";
      packageId: string;
      sender: string;
      digest: string;
      checkpoint: string | null;
      objectChangesCount: number;
    }
  | {
      status: "failed";
      packageId: string | null;
      sender: string | null;
      reason: string;
    };

function getClient() {
  const { suiRpcUrl } = getProofNetworkConfig();

  return new SuiJsonRpcClient({
    network: "testnet",
    url: suiRpcUrl,
  });
}

function getEd25519Keypair(encoded: string) {
  const decoded = decodeSuiPrivateKey(encoded);

  if (decoded.scheme !== "ED25519") {
    throw new Error(`Expected ED25519 private key, got ${decoded.scheme}.`);
  }

  return Ed25519Keypair.fromSecretKey(decoded.secretKey);
}

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function anchorProofOnSui(input: {
  contentHash: string;
  blobId: string;
  blobObjectId?: string | null;
  scenarioId: string;
  verifierSig: string;
}): Promise<ProofAnchorResult> {
  const config = getProofNetworkConfig();

  if (!config.proofAnchorPackageId) {
    return {
      status: "disabled",
      reason: "PROOFFLOW_ANCHOR_PACKAGE_ID is not configured.",
      packageId: null,
      sender: null,
    };
  }

  if (!config.proofAnchorPrivateKey) {
    return {
      status: "disabled",
      reason: "PROOFFLOW_TESTNET_PRIVATE_KEY is not configured.",
      packageId: config.proofAnchorPackageId,
      sender: null,
    };
  }

  try {
    const keypair = getEd25519Keypair(config.proofAnchorPrivateKey);
    const sender = keypair.toSuiAddress();
    const client = getClient();
    let lastError: string | null = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const tx = new Transaction();

        tx.moveCall({
          target: `${config.proofAnchorPackageId}::proof_anchor::anchor`,
          arguments: [
            tx.pure.string(input.scenarioId),
            tx.pure.string(input.contentHash),
            tx.pure.string(input.blobId),
            tx.pure.string(input.blobObjectId || ""),
            tx.pure.string(input.verifierSig),
          ],
        });

        const result = await client.signAndExecuteTransaction({
          signer: keypair,
          transaction: tx,
          options: {
            showObjectChanges: true,
          },
        });

        await client.waitForTransaction({
          digest: result.digest,
          options: {
            showObjectChanges: true,
          },
        });

        let checkpoint: string | null = null;
        try {
          const transactionBlock = await client.getTransactionBlock({
            digest: result.digest,
            options: {
              showEffects: true,
            },
          });

          checkpoint = transactionBlock.checkpoint || null;
        } catch {
          checkpoint = null;
        }

        return {
          status: "submitted",
          packageId: config.proofAnchorPackageId,
          sender,
          digest: result.digest,
          checkpoint,
          objectChangesCount: result.objectChanges?.length || 0,
        };
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Unknown anchor error.";

        if (attempt < 2) {
          await pause(1400 * (attempt + 1));
          continue;
        }
      }
    }

    return {
      status: "failed",
      packageId: config.proofAnchorPackageId,
      sender: null,
      reason: lastError || "Unknown anchor error.",
    };
  } catch (error) {
    return {
      status: "failed",
      packageId: config.proofAnchorPackageId,
      sender: null,
      reason: error instanceof Error ? error.message : "Unknown anchor error.",
    };
  }
}
