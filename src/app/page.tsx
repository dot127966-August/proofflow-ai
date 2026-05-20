import { ProofFlowDashboard } from "@/components/proofflow-dashboard";

export default function HomePage() {
  return (
    <main className="page-shell">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />
      <div className="grid-overlay" />
      <ProofFlowDashboard />
    </main>
  );
}

