import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { isValidSuiAddress, normalizeSuiAddress } from "@mysten/sui/utils";

import { getProofNetworkConfig } from "@/lib/proof-network";

type ReadinessState = "ready" | "warning" | "blocked";

type ReadinessItem = {
  label: string;
  state: ReadinessState;
  detail: string;
};

type WalletStatus = {
  configured: boolean;
  address: string | null;
  state: ReadinessState;
  detail: string;
};

type BalanceStatus = {
  address: string | null;
  totalMist: string | null;
  totalSui: string | null;
  state: ReadinessState;
  detail: string;
};

type PackageStatus = {
  configured: boolean;
  packageId: string | null;
  found: boolean;
  objectType: string | null;
  state: ReadinessState;
  detail: string;
};

export type SuiReadinessSnapshot = {
  checkedAt: string;
  rpcUrl: string;
  execution: {
    wallet: WalletStatus;
    recipient: {
      configured: boolean;
      address: string | null;
      valid: boolean;
      state: ReadinessState;
      detail: string;
    };
    balance: BalanceStatus;
    amountMist: number;
    amountSui: string;
    state: ReadinessState;
    items: ReadinessItem[];
  };
  anchor: {
    wallet: WalletStatus;
    package: PackageStatus;
    balance: BalanceStatus;
    state: ReadinessState;
    items: ReadinessItem[];
  };
};

function getClient() {
  const { suiRpcUrl } = getProofNetworkConfig();

  return new SuiJsonRpcClient({
    network: "testnet",
    url: suiRpcUrl,
  });
}

function formatMistAsSui(value: bigint) {
  return (Number(value) / 1_000_000_000).toFixed(6);
}

function getEd25519Address(encoded: string): string {
  const decoded = decodeSuiPrivateKey(encoded);

  if (decoded.scheme !== "ED25519") {
    throw new Error(`Expected ED25519 private key, got ${decoded.scheme}.`);
  }

  return Ed25519Keypair.fromSecretKey(decoded.secretKey).toSuiAddress();
}

async function getWalletStatus(encoded: string | null): Promise<WalletStatus> {
  if (!encoded) {
    return {
      configured: false,
      address: null,
      state: "blocked",
      detail: "Private key is not configured.",
    };
  }

  try {
    const address = getEd25519Address(encoded);

    return {
      configured: true,
      address,
      state: "ready",
      detail: `Signer address derived successfully: ${address}`,
    };
  } catch (error) {
    return {
      configured: true,
      address: null,
      state: "blocked",
      detail: error instanceof Error ? error.message : "Private key could not be decoded.",
    };
  }
}

async function getSuiBalanceStatus(
  client: SuiJsonRpcClient,
  address: string | null,
  minimumRequiredMist: bigint
): Promise<BalanceStatus> {
  if (!address) {
    return {
      address: null,
      totalMist: null,
      totalSui: null,
      state: "blocked",
      detail: "No signer address is available for balance checks.",
    };
  }

  try {
    const balance = await client.getBalance({
      owner: address,
    });
    const totalMist = BigInt(balance.totalBalance);
    const totalSui = formatMistAsSui(totalMist);

    if (totalMist < minimumRequiredMist) {
      return {
        address,
        totalMist: totalMist.toString(),
        totalSui,
        state: "warning",
        detail: `Balance is ${totalSui} SUI, below the recommended minimum for this action.`,
      };
    }

    return {
      address,
      totalMist: totalMist.toString(),
      totalSui,
      state: "ready",
      detail: `Balance is ${totalSui} SUI and is sufficient for the current demo path.`,
    };
  } catch (error) {
    return {
      address,
      totalMist: null,
      totalSui: null,
      state: "blocked",
      detail: error instanceof Error ? error.message : "Balance lookup failed.",
    };
  }
}

async function getAnchorPackageStatus(
  client: SuiJsonRpcClient,
  packageId: string | null
): Promise<PackageStatus> {
  if (!packageId) {
    return {
      configured: false,
      packageId: null,
      found: false,
      objectType: null,
      state: "blocked",
      detail: "PROOFFLOW_ANCHOR_PACKAGE_ID is not configured.",
    };
  }

  if (!isValidSuiAddress(packageId)) {
    return {
      configured: true,
      packageId,
      found: false,
      objectType: null,
      state: "blocked",
      detail: "Anchor package ID is not a valid Sui object address.",
    };
  }

  const normalizedPackageId = normalizeSuiAddress(packageId);

  try {
    const object = await client.getObject({
      id: normalizedPackageId,
      options: {
        showType: true,
      },
    });

    if ("error" in object) {
      return {
        configured: true,
        packageId: normalizedPackageId,
        found: false,
        objectType: null,
        state: "blocked",
        detail: `Anchor package lookup failed: ${object.error?.code || "not found"}.`,
      };
    }

    const objectType =
      object.data?.type ||
      ("content" in (object.data || {}) && object.data?.content?.dataType === "package"
        ? "package"
        : null);

    return {
      configured: true,
      packageId: normalizedPackageId,
      found: true,
      objectType,
      state: "ready",
      detail: `Anchor package object was found on Sui testnet.`,
    };
  } catch (error) {
    return {
      configured: true,
      packageId: normalizedPackageId,
      found: false,
      objectType: null,
      state: "blocked",
      detail: error instanceof Error ? error.message : "Anchor package lookup failed.",
    };
  }
}

function makeRecipientStatus(address: string | null) {
  if (!address) {
    return {
      configured: false,
      address: null,
      valid: false,
      state: "blocked" as const,
      detail: "PROOFFLOW_EXECUTION_RECIPIENT is not configured.",
    };
  }

  const valid = isValidSuiAddress(address);

  return {
    configured: true,
    address: valid ? normalizeSuiAddress(address) : address,
    valid,
    state: valid ? ("ready" as const) : ("blocked" as const),
    detail: valid
      ? `Recipient address is valid: ${normalizeSuiAddress(address)}`
      : "Recipient address is not a valid Sui address.",
  };
}

function summarizeState(items: ReadinessItem[]): ReadinessState {
  if (items.some((item) => item.state === "blocked")) {
    return "blocked";
  }

  if (items.some((item) => item.state === "warning")) {
    return "warning";
  }

  return "ready";
}

export async function getSuiReadinessSnapshot(): Promise<SuiReadinessSnapshot> {
  const config = getProofNetworkConfig();
  const client = getClient();
  const executionWallet = await getWalletStatus(config.executionPrivateKey);
  const anchorWallet = await getWalletStatus(config.proofAnchorPrivateKey);
  const recipient = makeRecipientStatus(config.executionRecipient);
  const executionMinimumMist = BigInt(Math.max(config.executionAmountMist * 5, 5_000_000));
  const anchorMinimumMist = BigInt(50_000_000);
  const [executionBalance, anchorBalance, packageStatus] = await Promise.all([
    getSuiBalanceStatus(client, executionWallet.address, executionMinimumMist),
    getSuiBalanceStatus(client, anchorWallet.address, anchorMinimumMist),
    getAnchorPackageStatus(client, config.proofAnchorPackageId),
  ]);

  const executionItems: ReadinessItem[] = [
    {
      label: "Execution signer",
      state: executionWallet.state,
      detail: executionWallet.detail,
    },
    {
      label: "Execution recipient",
      state: recipient.state,
      detail: recipient.detail,
    },
    {
      label: "Execution balance",
      state: executionBalance.state,
      detail: executionBalance.detail,
    },
  ];

  const anchorItems: ReadinessItem[] = [
    {
      label: "Anchor signer",
      state: anchorWallet.state,
      detail: anchorWallet.detail,
    },
    {
      label: "Anchor package",
      state: packageStatus.state,
      detail: packageStatus.detail,
    },
    {
      label: "Anchor balance",
      state: anchorBalance.state,
      detail: anchorBalance.detail,
    },
  ];

  return {
    checkedAt: new Date().toISOString(),
    rpcUrl: config.suiRpcUrl,
    execution: {
      wallet: executionWallet,
      recipient,
      balance: executionBalance,
      amountMist: config.executionAmountMist,
      amountSui: (config.executionAmountMist / 1_000_000_000).toFixed(6),
      state: summarizeState(executionItems),
      items: executionItems,
    },
    anchor: {
      wallet: anchorWallet,
      package: packageStatus,
      balance: anchorBalance,
      state: summarizeState(anchorItems),
      items: anchorItems,
    },
  };
}
