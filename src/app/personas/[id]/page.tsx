"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useCompanion } from "@/context/CompanionContext";
import { PersonaForm } from "@/components/PersonaForm";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";

export default function EditPersonaPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { personas, deletePersona } = useCompanion();

  const persona = personas.find((p) => p.id === id);

  if (!persona) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-white">Persona not found.</p>
        <Link href="/" className="text-indigo-400 underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete ${persona.name}?`)) {
      deletePersona(persona.id);
      router.push("/");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={`/companion/${persona.id}`}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Live Stage
        </Link>

        {personas.length > 1 && (
          <button
            onClick={handleDelete}
            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Persona
          </button>
        )}
      </div>

      <PersonaForm initialData={persona} isEdit={true} />
    </div>
  );
}
