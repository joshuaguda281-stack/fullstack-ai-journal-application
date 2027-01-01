import { MemoraProvider } from "@/components/memora/context";
import { MemoraApp } from "@/components/memora/shell";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return <MemoraProvider><MemoraApp /></MemoraProvider>;
}