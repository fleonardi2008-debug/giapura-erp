import { ListaPedidosZonaSur } from "@/components/zona-sur/lista-pedidos-zona-sur";

export default function PedidosEnviosPage({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string }> }) {
  return <ListaPedidosZonaSur canal="ENVIOS" searchParams={searchParams} />;
}
