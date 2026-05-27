const DEFAULT_SUI_RPC_URL = "https://fullnode.testnet.sui.io:443";
const DEFAULT_WALRUS_PUBLISHER_URL = "https://publisher.walrus-testnet.walrus.space";
const DEFAULT_WALRUS_AGGREGATOR_URL = "https://aggregator.walrus-testnet.walrus.space";

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

function parseNumberEnv(name: string, fallback: number) {
  const value = process.env[name];

  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getProofNetworkConfig() {
  const proofAnchorPackageId = process.env.PROOFFLOW_ANCHOR_PACKAGE_ID || null;
  const proofAnchorPrivateKey = process.env.PROOFFLOW_TESTNET_PRIVATE_KEY || null;
  const executionPrivateKey = process.env.PROOFFLOW_EXECUTION_PRIVATE_KEY || null;
  const executionRecipient =
    process.env.PROOFFLOW_EXECUTION_RECIPIENT || process.env.PROOFFLOW_CANARY_RECIPIENT || null;
  const executionAmountMist = Math.max(
    1,
    parseNumberEnv("PROOFFLOW_EXECUTION_AMOUNT_MIST", 1000000)
  );

  return {
    suiRpcUrl: trimTrailingSlash(process.env.SUI_RPC_URL || DEFAULT_SUI_RPC_URL),
    walrusPublisherUrl: trimTrailingSlash(
      process.env.WALRUS_PUBLISHER_URL || DEFAULT_WALRUS_PUBLISHER_URL
    ),
    walrusAggregatorUrl: trimTrailingSlash(
      process.env.WALRUS_AGGREGATOR_URL || DEFAULT_WALRUS_AGGREGATOR_URL
    ),
    walrusEpochs: Math.max(1, parseNumberEnv("WALRUS_STORAGE_EPOCHS", 1)),
    walrusReadbackRetries: Math.max(1, parseNumberEnv("WALRUS_READBACK_RETRIES", 6)),
    walrusReadbackDelayMs: Math.max(250, parseNumberEnv("WALRUS_READBACK_DELAY_MS", 1500)),
    proofAnchorPackageId: proofAnchorPackageId ? trimTrailingSlash(proofAnchorPackageId) : null,
    proofAnchorPrivateKey,
    executionPrivateKey,
    executionRecipient: executionRecipient ? trimTrailingSlash(executionRecipient) : null,
    executionAmountMist,
  };
}
