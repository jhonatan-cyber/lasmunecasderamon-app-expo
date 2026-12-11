import CajaScreen from "@/features/caja/screens/CajaScreen";

export default function CajaRoute({ hideBack }: { hideBack?: boolean }) {
  return <CajaScreen hideBack={hideBack} />;
}