"use client";

import { useState } from "react";
import { Check, Edit3, Plus, Save, Trash2, X } from "lucide-react";
import { updateFormulation } from "@/lib/api";
import { formatIndonesianDate } from "@/lib/format";
import type { CaseFormulation } from "@/types/dreampsi";

interface FormulationEditorProps {
  formulation: CaseFormulation | null;
  onUpdated: (next: CaseFormulation) => void;
}

type FormulationKey =
  | "recurring_stressors"
  | "thought_patterns"
  | "protective_factors"
  | "act_values";

const SECTIONS: {
  key: FormulationKey;
  title: string;
  subtitle: string;
  placeholder: string;
}[] = [
  {
    key: "recurring_stressors",
    title: "Pemicu berulang",
    subtitle: "Situasi atau tekanan yang kerap membuat pikiran penuh",
    placeholder: "Mis. Tekanan deadline malam hari",
  },
  {
    key: "thought_patterns",
    title: "Pola pikir",
    subtitle: "Cara pikir otomatis yang sering muncul saat lelah",
    placeholder: "Mis. Khawatir hasil belum sempurna sebelum tidur",
  },
  {
    key: "protective_factors",
    title: "Faktor penguat & koping",
    subtitle: "Kebiasaan atau hal nyata yang membantumu lebih tenang",
    placeholder: "Mis. Menulis daftar rencana besok",
  },
  {
    key: "act_values",
    title: "Nilai hidup (ACT)",
    subtitle: "Hal yang paling berarti dan ingin terus kamu jaga",
    placeholder: "Mis. Tumbuh pelan-pelan tapi sehat",
  },
];

function getListsFromFormulation(formulation: CaseFormulation | null) {
  return {
    recurring_stressors: [...(formulation?.recurring_stressors || [])],
    thought_patterns: [...(formulation?.thought_patterns || [])],
    protective_factors: [...(formulation?.protective_factors || [])],
    act_values: [...(formulation?.act_values || [])],
  };
}

export function FormulationEditor({
  formulation,
  onUpdated,
}: FormulationEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => getListsFromFormulation(formulation));

  const [newInputs, setNewInputs] = useState<Record<FormulationKey, string>>({
    recurring_stressors: "",
    thought_patterns: "",
    protective_factors: "",
    act_values: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  function startEditing() {
    setDraft(getListsFromFormulation(formulation));
    setSavedNotice(false);
    setError(null);
    setEditing(true);
  }

  function handleAddItem(key: FormulationKey) {
    const val = newInputs[key].trim();
    if (!val) return;
    setDraft((prev) => ({
      ...prev,
      [key]: [...prev[key], val],
    }));
    setNewInputs((prev) => ({ ...prev, [key]: "" }));
  }

  function handleUpdateItem(key: FormulationKey, idx: number, value: string) {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === idx ? value : item)),
    }));
  }

  function handleRemoveItem(key: FormulationKey, idx: number) {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== idx),
    }));
  }

  async function handleSave(confirmOnly = false) {
    setSaving(true);
    setError(null);
    setSavedNotice(false);

    const source = confirmOnly ? getListsFromFormulation(formulation) : draft;
    const cleanList = (arr: string[]) =>
      arr.map((s) => s.trim()).filter(Boolean);

    try {
      const updated = await updateFormulation({
        recurring_stressors: cleanList(source.recurring_stressors),
        thought_patterns: cleanList(source.thought_patterns),
        protective_factors: cleanList(source.protective_factors),
        act_values: cleanList(source.act_values),
        user_confirmed: true,
      });
      onUpdated(updated);
      setDraft(getListsFromFormulation(updated));
      if (!confirmOnly) setEditing(false);
      setSavedNotice(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan koreksi Peta Pola."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleCancelEdit() {
    setDraft(getListsFromFormulation(formulation));
    setEditing(false);
    setError(null);
  }

  const displayedLists = editing
    ? draft
    : getListsFromFormulation(formulation);

  return (
    <section className="space-y-6 rounded-2xl bg-[var(--surface)]/72 p-6 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
              Peta Pola Saya
            </h2>
            <span
              className={`tabular-nums rounded-full px-3 py-0.5 text-xs ${
                formulation?.user_confirmed
                  ? "bg-[var(--surface-raised)] text-[var(--accent-calm)]"
                  : "bg-[var(--surface-raised)] text-[var(--accent-warm)]"
              }`}
            >
              {formulation?.user_confirmed
                ? "Sudah dikonfirmasi"
                : "Hipotesis sementara"}
            </span>
          </div>
          <p className="mt-1.5 max-w-[65ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
            Catatan reflektif bersama (Persons, 2006) — bukan kesimpulan tetap.
            Jika ada hal yang terasa kurang pas, koreksi langsung agar DreamPsi
            makin memahami ritmemu.
            {formulation?.updated_at && (
              <span className="tabular-nums ml-1 text-[var(--ink-muted)]">
                (Diperbarui {formatIndonesianDate(formulation.updated_at)} · v
                {formulation.version})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!editing ? (
            <>
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
              >
                <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Koreksi pola</span>
              </button>
              {!formulation?.user_confirmed && (
                <button
                  type="button"
                  onClick={() => void handleSave(true)}
                  disabled={saving}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-calm)] px-4 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{saving ? "Menyimpan..." : "Konfirmasi"}</span>
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-full px-3.5 py-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Batal</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSave(false)}
                disabled={saving}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-calm)] px-4 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{saving ? "Menyimpan..." : "Simpan & konfirmasi"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {savedNotice && (
        <p className="text-xs text-[var(--accent-calm)]">
          Peta Pola Saya berhasil diperbarui dan dikonfirmasi.
        </p>
      )}

      {error && (
        <p className="text-xs text-[var(--crisis)]" role="alert">
          {error}
        </p>
      )}

      <div className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
        {SECTIONS.map((sec) => {
          const items = displayedLists[sec.key];
          return (
            <div key={sec.key} className="py-4 first:pt-4 last:pb-0">
              <h3 className="text-sm font-medium text-[var(--ink)]">
                {sec.title}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {sec.subtitle}
              </p>

              {editing ? (
                <div className="mt-3 space-y-2">
                  {items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) =>
                          handleUpdateItem(sec.key, idx, e.target.value)
                        }
                        className="min-w-0 flex-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3 py-2 text-xs text-[var(--ink)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(sec.key, idx)}
                        aria-label={`Hapus ${item}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--crisis)]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newInputs[sec.key]}
                      onChange={(e) =>
                        setNewInputs((prev) => ({
                          ...prev,
                          [sec.key]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddItem(sec.key);
                        }
                      }}
                      placeholder={sec.placeholder}
                      className="min-w-0 flex-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddItem(sec.key)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[var(--surface-raised)] px-3.5 py-2 text-xs font-medium text-[var(--accent-calm)] ring-1 ring-inset ring-[var(--hairline)] hover:opacity-85"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Tambah</span>
                    </button>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <p className="mt-2.5 text-xs italic text-[var(--ink-muted)]">
                  Belum ada catatan di bagian ini.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-1.5">
                  {items.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="text-sm leading-relaxed text-[var(--ink-secondary)]"
                    >
                      · {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
