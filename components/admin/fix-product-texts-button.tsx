"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Wand2 } from "lucide-react";
import { fixProductTextsAction } from "@/app/admin/productos/actions";
import { Button } from "@/components/ui/button";

export function FixProductTextsButton({
  productId,
  changesLink,
  published,
}: {
  productId: string;
  changesLink: boolean;
  published: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const fix = async () => {
    if (
      changesLink &&
      published &&
      !window.confirm(
        "También se corrige el link de la ficha. Si ya compartiste el link viejo (por ejemplo en Instagram), ese link deja de funcionar. ¿Seguir?"
      )
    ) {
      return;
    }
    setBusy(true);
    const result = await fixProductTextsAction(productId);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(changesLink ? `Corregido. Link nuevo: /catalogo/${result.data.slug}` : "Corregido.");
    router.refresh();
  };

  return (
    <Button size="sm" variant="outline" onClick={fix} disabled={busy}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Wand2 className="h-4 w-4" aria-hidden="true" />}
      Corregir
    </Button>
  );
}
