"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2, X, LoaderCircle } from "lucide-react";
import { addQuestionAction, deleteQuestionAction, updateQuestionAction } from "./actions";

export type QuestionRow = {
  id: string;
  question: string;
  questionType: string;
  options: string[];
  orderNo: number;
};

export default function PertanyaanClient({
  assessmentId,
  initialQuestions,
}: {
  assessmentId: string;
  initialQuestions: QuestionRow[];
}) {
  const router = useRouter();
  const [question, setQuestion] = React.useState("");
  const [questionType, setQuestionType] = React.useState("essay");
  const [optionsText, setOptionsText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [edit, setEdit] = React.useState<{ question: string; questionType: string; optionsText: string } | null>(null);

  function parseOptions(text: string) {
    return text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await addQuestionAction({
        assessmentId,
        question,
        questionType,
        options: questionType === "multiple_choice" ? parseOptions(optionsText) : [],
      });
      if (!res.ok) {
        setNotice({ type: "err", text: res.error });
        return;
      }
      setQuestion("");
      setOptionsText("");
      setNotice({ type: "ok", text: "Pertanyaan ditambahkan." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(id: string) {
    if (!edit) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await updateQuestionAction({
        id,
        assessmentId,
        question: edit.question,
        questionType: edit.questionType,
        options: edit.questionType === "multiple_choice" ? parseOptions(edit.optionsText) : [],
      });
      if (!res.ok) {
        setNotice({ type: "err", text: res.error });
        return;
      }
      setEditingId(null);
      setEdit(null);
      setNotice({ type: "ok", text: "Pertanyaan diperbarui." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus pertanyaan ini?")) return;
    const res = await deleteQuestionAction({ id, assessmentId });
    if (!res.ok) {
      setNotice({ type: "err", text: res.error });
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {notice ? (
        <div className={`rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {notice.text}
        </div>
      ) : null}

      <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-[#1F2937]">Tambah Pertanyaan</h2>
        <form onSubmit={addQuestion} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Tipe pertanyaan</label>
            <select value={questionType} onChange={(e) => setQuestionType(e.target.value)} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] sm:max-w-xs">
              <option value="essay">Uraian / Essay</option>
              <option value="multiple_choice">Pilihan Ganda</option>
              <option value="true_false">Benar / Salah</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Pertanyaan</label>
            <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} placeholder="Tulis pertanyaan..." className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]" />
          </div>
          {questionType === "multiple_choice" ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6B7280]">Opsi jawaban (satu per baris)</label>
              <textarea value={optionsText} onChange={(e) => setOptionsText(e.target.value)} rows={4} placeholder={"Contoh:\nA. ...\nB. ...\nC. ...\nD. ..."} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]" />
            </div>
          ) : null}
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-60">
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />} {busy ? "Menyimpan..." : "Tambah Pertanyaan"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-[#1F2937]">Daftar Pertanyaan ({initialQuestions.length})</h2>
        <div className="mt-4 space-y-3">
          {initialQuestions.length === 0 ? (
            <p className="text-sm text-[#6B7280]">Belum ada pertanyaan. Tambahkan pertanyaan di atas.</p>
          ) : (
            initialQuestions.map((q, idx) => {
              const isEditing = editingId === q.id && edit;
              return (
                <div key={q.id} className="rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#EAF8EF] text-[11px] font-bold text-[#0F766E]">{idx + 1}</span>
                        <span className="rounded-full bg-white border border-[#E7E2D9] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">{q.questionType}</span>
                      </div>

                      {!isEditing ? (
                        <>
                          <p className="mt-2 text-sm text-[#1F2937] whitespace-pre-wrap">{q.question}</p>
                          {q.options.length > 0 ? (
                            <ul className="mt-2 space-y-1 text-sm text-[#6B7280]">
                              {q.options.map((opt, i) => <li key={i}>- {opt}</li>)}
                            </ul>
                          ) : null}
                        </>
                      ) : (
                        <div className="mt-3 space-y-2">
                          <select value={edit.questionType} onChange={(e) => setEdit({ ...edit, questionType: e.target.value })} className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm sm:max-w-xs">
                            <option value="essay">Uraian / Essay</option>
                            <option value="multiple_choice">Pilihan Ganda</option>
                            <option value="true_false">Benar / Salah</option>
                          </select>
                          <textarea value={edit.question} onChange={(e) => setEdit({ ...edit, question: e.target.value })} rows={3} className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm" />
                          {edit.questionType === "multiple_choice" ? (
                            <textarea value={edit.optionsText} onChange={(e) => setEdit({ ...edit, optionsText: e.target.value })} rows={4} className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm" placeholder="Satu opsi per baris" />
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {!isEditing ? (
                        <>
                          <button type="button" onClick={() => { setEditingId(q.id); setEdit({ question: q.question, questionType: q.questionType, optionsText: q.options.join("\n") }); }} className="rounded-lg px-2 py-1.5 text-xs font-medium text-[#316DE1] hover:bg-blue-50">
                            Edit
                          </button>
                          <button type="button" onClick={() => void remove(q.id)} className="rounded-lg p-1.5 text-[#DC1E4C] hover:bg-red-50" aria-label="Hapus pertanyaan">
                            <Trash2 className="size-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" disabled={busy} onClick={() => void saveEdit(q.id)} className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] disabled:opacity-60">
                            <Save className="size-3.5" /> Simpan
                          </button>
                          <button type="button" onClick={() => { setEditingId(null); setEdit(null); }} className="rounded-lg p-1.5 text-[#6B7280] hover:bg-gray-100" aria-label="Batal">
                            <X className="size-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
