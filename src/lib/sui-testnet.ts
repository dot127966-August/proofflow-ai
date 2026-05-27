import { getProofNetworkConfig } from "@/lib/proof-network";

type JsonRpcSuccess<T> = {
  jsonrpc: string;
  id: string | number;
  result: T;
};

type JsonRpcFailure = {
  jsonrpc: string;
  id: string | number;
  error: {
    code: number;
    message: string;
  };
};

type SuiSystemState = {
  epoch: string;
  protocolVersion: string;
  referenceGasPrice: string;
  epochStartTimestampMs: string;
  epochDurationMs: string;
  activeValidators: Array<{ name: string }>;
};

type SuiObjectResponse = {
  data?: {
    objectId: string;
    version: string;
    digest: string;
    type: string;
    previousTransaction?: string;
    content?: {
      fields?: {
        certified_epoch?: number;
        registered_epoch?: number;
      };
    };
  } | null;
};

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function callSuiRpc<T>(method: string, params: unknown[] = []) {
  const { suiRpcUrl } = getProofNetworkConfig();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(suiRpcUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: method,
          method,
          params,
        }),
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Sui RPC request failed with ${response.status}`);
      }

      const payload = (await response.json()) as JsonRpcSuccess<T> | JsonRpcFailure;

      if ("error" in payload) {
        throw new Error(`Sui RPC ${method} failed: ${payload.error.message}`);
      }

      return payload.result;
    } catch (error) {
      lastError =
        error instanceof Error ? error : new Error("Unknown Sui RPC request failure.");

      if (attempt < 2) {
        await pause(700 * (attempt + 1));
      }
    }
  }

  throw lastError || new Error(`Sui RPC ${method} failed.`);
}

export type SuiNetworkSnapshot = {
  rpcUrl: string;
  chainIdentifier: string;
  latestCheckpoint: string;
  epoch: string;
  protocolVersion: string;
  referenceGasPrice: string;
  epochStartTimestampMs: string;
  epochDurationMs: string;
  validatorCount: number;
  sampleValidator: string;
};

export async function getSuiNetworkSnapshot(): Promise<SuiNetworkSnapshot> {
  const { suiRpcUrl } = getProofNetworkConfig();

  const [chainIdentifier, latestCheckpoint, systemState] = await Promise.all([
    callSuiRpc<string>("sui_getChainIdentifier"),
    callSuiRpc<string>("sui_getLatestCheckpointSequenceNumber"),
    callSuiRpc<SuiSystemState>("suix_getLatestSuiSystemState"),
  ]);

  return {
    rpcUrl: suiRpcUrl,
    chainIdentifier,
    latestCheckpoint,
    epoch: systemState.epoch,
    protocolVersion: systemState.protocolVersion,
    referenceGasPrice: systemState.referenceGasPrice,
    epochStartTimestampMs: systemState.epochStartTimestampMs,
    epochDurationMs: systemState.epochDurationMs,
    validatorCount: systemState.activeValidators.length,
    sampleValidator: systemState.activeValidators[0]?.name || "unknown",
  };
}

export type SuiBlobObjectSnapshot = {
  rpcUrl: string;
  objectId: string;
  found: boolean;
  objectType: string | null;
  objectDigest: string | null;
  version: string | null;
  previousTransaction: string | null;
  registeredEpoch: number | null;
  certifiedEpoch: number | null;
};

export async function getSuiBlobObjectSnapshot(
  objectId: string
): Promise<SuiBlobObjectSnapshot> {
  const { suiRpcUrl } = getProofNetworkConfig();
  const result = await callSuiRpc<SuiObjectResponse>(
    "sui_getObject",
    [
      objectId,
      {
        showType: true,
        showPreviousTransaction: true,
        showContent: true,
      },
    ]
  );

  if (!result.data) {
    return {
      rpcUrl: suiRpcUrl,
      objectId,
      found: false,
      objectType: null,
      objectDigest: null,
      version: null,
      previousTransaction: null,
      registeredEpoch: null,
      certifiedEpoch: null,
    };
  }

  return {
    rpcUrl: suiRpcUrl,
    objectId,
    found: true,
    objectType: result.data.type || null,
    objectDigest: result.data.digest || null,
    version: result.data.version || null,
    previousTransaction: result.data.previousTransaction || null,
    registeredEpoch: result.data.content?.fields?.registered_epoch ?? null,
    certifiedEpoch: result.data.content?.fields?.certified_epoch ?? null,
  };
}
