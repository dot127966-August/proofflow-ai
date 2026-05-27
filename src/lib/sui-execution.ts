import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";

import { getProofNetworkConfig } from "@/lib/proof-network";

export type SuiExecutionResult =
  | {
      status: "disabled";
      reason: string;
      sender: string | null;
      recipient: string | null;
      amountMist: number | null;
    }
  | {
      status: "submitted";
      sender: string;
      recipient: string;
      amountMist: number;
      digest: string;
      checkpoint: string | null;
      executedAt: string;
    }
  | {
      status: "failed";
      sender: string | null;
      recipient: string | null;
      amountMist: number | null;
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

export async function executeCanaryTransferOnSui(): Promise<SuiExecutionResult> {
  const config = getProofNetworkConfig();

  if (!config.executionPrivateKey) {
    return {
      status: "disabled",
      reason: "PROOFFLOW_EXECUTION_PRIVATE_KEY is not configured.",
      sender: null,
      recipient: config.executionRecipient,
      amountMist: config.executionAmountMist,
    };
  }

  if (!config.executionRecipient) {
    return {
      status: "disabled",
      reason: "PROOFFLOW_EXECUTION_RECIPIENT is not configured.",
      sender: null,
      recipient: null,
      amountMist: config.executionAmountMist,
    };
  }

  let lastError: string | null = null;

  try {
    const keypair = getEd25519Keypair(config.executionPrivateKey);
    const sender = keypair.toSuiAddress();
    const client = getClient();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const tx = new Transaction();
        const [transferCoin] = tx.splitCoins(tx.gas, [config.executionAmountMist]);

        tx.transferObjects([transferCoin], config.executionRecipient);

        const result = await client.signAndExecuteTransaction({
          signer: keypair,
          transaction: tx,
          options: {
            showEffects: true,
          },
        });

        await client.waitForTransaction({
          digest: result.digest,
          options: {
            showEffects: true,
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
          sender,
          recipient: config.executionRecipient,
          amountMist: config.executionAmountMist,
          digest: result.digest,
          checkpoint,
          executedAt: new Date().toISOString(),
        };
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Unknown execution error.";

        if (attempt < 2) {
          await pause(1200 * (attempt + 1));
          continue;
        }
      }
    }
  } catch (error) {
    lastError = error instanceof Error ? error.message : "Unknown execution error.";
  }

  return {
    status: "failed",
    sender: null,
    recipient: config.executionRecipient,
    amountMist: config.executionAmountMist,
    reason: lastError || "Unknown execution error.",
  };
}
