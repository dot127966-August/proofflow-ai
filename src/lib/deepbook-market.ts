import { DeepBookClient, testnetPools } from "@mysten/deepbook-v3";
import { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";

import { getProofNetworkConfig } from "@/lib/proof-network";

export type DeepBookMarketSnapshot = {
  network: "testnet";
  poolKey: string;
  poolId: string;
  baseCoin: string;
  quoteCoin: string;
  midPrice: number | null;
  tickSize: number | null;
  lotSize: number | null;
  minSize: number | null;
  takerFee: number | null;
  makerFee: number | null;
  baseVaultBalance: number | null;
  quoteVaultBalance: number | null;
  deepVaultBalance: number | null;
  fetchedAt: string;
  status: "live" | "failed";
  error: string | null;
};

function getClient() {
  const { suiRpcUrl } = getProofNetworkConfig();

  return new SuiJsonRpcClient({
    network: "testnet",
    url: suiRpcUrl,
  });
}

type SuiObjectFallbackResponse = {
  result?: {
    data?: {
      version?: string;
      type?: string;
      previousTransaction?: string;
    } | null;
  };
};

export type SupportedDeepBookPoolKey = "SUI_DBUSDC" | "WAL_SUI" | "DEEP_SUI";

async function getDeepBookPoolFallback(
  poolKey: SupportedDeepBookPoolKey
) {
  const { suiRpcUrl } = getProofNetworkConfig();
  const poolId = testnetPools[poolKey].address;
  const response = await fetch(suiRpcUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "sui_getObject",
      method: "sui_getObject",
      params: [
        poolId,
        {
          showType: true,
          showPreviousTransaction: true,
        },
      ],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Sui RPC fallback failed with ${response.status}.`);
  }

  const payload = (await response.json()) as SuiObjectFallbackResponse;
  const data = payload.result?.data;

  if (!data) {
    throw new Error("DeepBook fallback object was not found on testnet.");
  }

  return {
    poolId,
    version: data.version || "unknown",
    objectType: data.type || "unknown",
    previousTransaction: data.previousTransaction || "pending",
  };
}

export async function getDeepBookMarketSnapshot(
  poolKey: SupportedDeepBookPoolKey = "SUI_DBUSDC"
): Promise<DeepBookMarketSnapshot> {
  const pool = testnetPools[poolKey];

  try {
    const client = getClient();
    const address = "0x0000000000000000000000000000000000000000000000000000000000000001";
    const deepBook = new DeepBookClient({
      client,
      network: "testnet",
      address,
    });

    const [midPrice, book, trade, vaultBalances] = await Promise.all([
      deepBook.midPrice(poolKey),
      deepBook.poolBookParams(poolKey),
      deepBook.poolTradeParams(poolKey),
      deepBook.vaultBalances(poolKey),
    ]);

    return {
      network: "testnet",
      poolKey,
      poolId: pool.address,
      baseCoin: pool.baseCoin,
      quoteCoin: pool.quoteCoin,
      midPrice,
      tickSize: book.tickSize,
      lotSize: book.lotSize,
      minSize: book.minSize,
      takerFee: trade.takerFee,
      makerFee: trade.makerFee,
      baseVaultBalance: vaultBalances.base,
      quoteVaultBalance: vaultBalances.quote,
      deepVaultBalance: vaultBalances.deep,
      fetchedAt: new Date().toISOString(),
      status: "live",
      error: null,
    };
  } catch (error) {
    try {
      const fallback = await getDeepBookPoolFallback(poolKey);

      return {
        network: "testnet",
        poolKey,
        poolId: fallback.poolId,
        baseCoin: pool.baseCoin,
        quoteCoin: pool.quoteCoin,
        midPrice: null,
        tickSize: null,
        lotSize: null,
        minSize: null,
        takerFee: null,
        makerFee: null,
        baseVaultBalance: null,
        quoteVaultBalance: null,
        deepVaultBalance: null,
        fetchedAt: new Date().toISOString(),
        status: "live",
        error:
          `DeepBook SDK reads are stale on the current testnet package set. ` +
          `Fallback loaded the live pool object instead: version ${fallback.version}, ` +
          `last tx ${fallback.previousTransaction.slice(0, 12)}..., type ${fallback.objectType}.`,
      };
    } catch (fallbackError) {
      return {
        network: "testnet",
        poolKey,
        poolId: pool.address,
        baseCoin: pool.baseCoin,
        quoteCoin: pool.quoteCoin,
        midPrice: null,
        tickSize: null,
        lotSize: null,
        minSize: null,
        takerFee: null,
        makerFee: null,
        baseVaultBalance: null,
        quoteVaultBalance: null,
        deepVaultBalance: null,
        fetchedAt: new Date().toISOString(),
        status: "failed",
        error:
          `${error instanceof Error ? error.message : "Unknown DeepBook snapshot error."} ` +
          `Fallback also failed: ${
            fallbackError instanceof Error ? fallbackError.message : "Unknown DeepBook fallback error."
          }`,
      };
    }
  }
}
