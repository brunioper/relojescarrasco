"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { updateInquiryStatusAction } from "@/app/admin/consultas/actions";
import { whatsAppChatUrl } from "@/lib/phone";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { InquiryStatus } from "@/types/supabase";

const OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: "nueva", label: "Nueva" },
  { value: "contactada", label: "Contactada" },
  { value: "cerrada", label: "Cerrada" },
];

export function InquiryStatusSelect({ inquiryId, status }: { inquiryId: string; status: InquiryStatus }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={async (value) => {
        setPending(true);
        const result = await updateInquiryStatusAction(inquiryId, value);
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        router.refresh();
      }}
    >
      <SelectTrigger className="h-9 w-36 text-sm" aria-label="Cambiar estado de la consulta">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Abre WhatsApp con un saludo listo. Si la consulta estaba "nueva", la
 * marca como "contactada" (solo admin) para no escribirle dos veces.
 */
export function WhatsAppReplyButton({
  inquiryId,
  phone,
  greeting,
  markContacted,
}: {
  inquiryId: string;
  phone: string;
  greeting: string;
  markContacted: boolean;
}) {
  const router = useRouter();
  return (
    <a
      href={whatsAppChatUrl(phone, greeting)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        if (!markContacted) return;
        void updateInquiryStatusAction(inquiryId, "contactada").then((r) => r.ok && router.refresh());
      }}
      className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1fb958] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1aa34d]"
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      Escribir por WhatsApp
    </a>
  );
}
