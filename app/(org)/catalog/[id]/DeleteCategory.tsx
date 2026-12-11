"use client";
import { api, useAction, ConfirmButton } from "@/components/client";

export default function DeleteCategory({ id }: { id: number }) {
  const { run, error } = useAction();
  return (
    <>
      <ConfirmButton confirm="Delete category, its types and templates?" onConfirm={() => run(() => api(`/api/master/equipment_categories/${id}`, "DELETE"), { redirect: "/catalog" })}>
        Delete category
      </ConfirmButton>
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </>
  );
}
