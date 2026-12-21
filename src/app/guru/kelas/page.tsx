"use client"

import * as React from "react"
import { KeyRound, Pencil, Plus, Trash2, X } from "lucide-react"

import { cn } from "@/lib/utils"

type SessionItem = {
  id: string
  code: string
  title: string
  isOpen: boolean
}

type Student = {
  id: string
  code: string
  name: string
  group: string
  consent: boolean
}

type StudentForm = {
  id: string
  code: string
  name: string
  group: string
  consent: boolean
}

const STORAGE_KEY = "calm-focus-lab-kelas-sesi-v1"

const DEFAULT_SESSIONS: SessionItem[] = [
  { id: "lkpd-1", code: "LKPD 1", title: "Apa Isi Jajananku?", isOpen: true },
  { id: "lkpd-2", code: "LKPD 2", title: "Layak Dimakan atau Tidak?", isOpen: true },
  { id: "lkpd-3", code: "LKPD 3", title: "Vape Itu Cuma Uap Air, Kan?", isOpen: true },
  { id: "lkpd-4", code: "LKPD 4", title: "Apa Keputusanku?", isOpen: false },
  { id: "pre", code: "PRE", title: "Pretest Berpikir Kritis", isOpen: true },
  { id: "post", code: "POST", title: "Posttest Berpikir Kritis", isOpen: false },
]

const DEFAULT_STUDENTS: Student[] = [
  { id: "M01", code: "S-901", name: "Alya Putri", group: "Kelompok 1", consent: true },
  { id: "M02", code: "S-902", name: "Bima Pratama", group: "Kelompok 1", consent: true },
  { id: "M03", code: "S-903", name: "Citra Nabila", group: "Kelompok 2", consent: false },
  { id: "M04", code: "S-904", name: "Daffa Rizky", group: "Kelompok 2", consent: true },
  { id: "M05", code: "S-905", name: "Eka Mawarni", group: "Kelompok 3", consent: false },
]

const PRETEST_OPTIONS = [
  "Bentuk A (15 Soal Uraian)",
  "Bentuk B (15 Soal Uraian)",
  "Bentuk C (12 Soal Uraian)",
]

const POSTTEST_OPTIONS = [
  "Bentuk A (15 Soal Uraian)",
  "Bentuk B (15 Soal Uraian)",
  "Bentuk C (12 Soal Uraian)",
]

function emptyForm(): StudentForm {
  return { id: "", code: "", name: "", group: "", consent: false }
}

function loadState() {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as {
      sessions?: SessionItem[]
      students?: Student[]
      pretestPackage?: string
      posttestPackage?: string
    }
    return parsed
  } catch {
    return null
  }
}

export default function KelasSesiPage() {
  const [sessions, setSessions] = React.useState<SessionItem[]>(DEFAULT_SESSIONS)
  const [students, setStudents] = React.useState<Student[]>(DEFAULT_STUDENTS)
  const [pretestPackage, setPretestPackage] = React.useState(PRETEST_OPTIONS[0])
  const [posttestPackage, setPosttestPackage] = React.useState(POSTTEST_OPTIONS[1])
  const [hydrated, setHydrated] = React.useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = React.useState(false)
  const [editingStudentId, setEditingStudentId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<StudentForm>(emptyForm())
  const [formError, setFormError] = React.useState<string | null>(null)

  // Notice modal (reset PIN / info)
  const [notice, setNotice] = React.useState<{ title: string; message: string } | null>(null)

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = React.useState<Student | null>(null)

  React.useEffect(() => {
    const saved = loadState()
    if (saved?.sessions?.length) setSessions(saved.sessions)
    if (saved?.students?.length) setStudents(saved.students)
    if (saved?.pretestPackage) setPretestPackage(saved.pretestPackage)
    if (saved?.posttestPackage) setPosttestPackage(saved.posttestPackage)
    setHydrated(true)
  }, [])

  React.useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sessions, students, pretestPackage, posttestPackage })
    )
  }, [sessions, students, pretestPackage, posttestPackage, hydrated])

  const toggleSession = (id: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isOpen: !s.isOpen } : s))
    )
  }

  const toggleConsent = (id: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, consent: !s.consent } : s))
    )
  }

  const openAddModal = () => {
    setEditingStudentId(null)
    setForm(emptyForm())
    setFormError(null)
    setModalOpen(true)
  }

  const openEditModal = (student: Student) => {
    setEditingStudentId(student.id)
    setForm({ ...student })
    setFormError(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setFormError(null)
  }

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault()
    const id = form.id.trim()
    const code = form.code.trim()
    const name = form.name.trim()
    const group = form.group.trim()

    if (!id || !code || !name || !group) {
      setFormError("Semua field wajib diisi.")
      return
    }

    if (editingStudentId) {
      const duplicate = students.some((s) => s.id === id && s.id !== editingStudentId)
      if (duplicate) {
        setFormError("ID murid sudah digunakan.")
        return
      }
      setStudents((prev) =>
        prev.map((s) => (s.id === editingStudentId ? { id, code, name, group, consent: form.consent } : s))
      )
    } else {
      const duplicate = students.some((s) => s.id === id)
      if (duplicate) {
        setFormError("ID murid sudah digunakan.")
        return
      }
      setStudents((prev) => [...prev, { id, code, name, group, consent: form.consent }])
    }

    setModalOpen(false)
    setFormError(null)
  }

  const handleResetPin = (student: Student) => {
    const pin = String(Math.floor(100000 + Math.random() * 900000))
    setNotice({
      title: "PIN berhasil direset",
      message: `PIN baru untuk ${student.name} (${student.id}) adalah ${pin}. Simpan dan bagikan PIN ini secara aman.`,
    })
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    setStudents((prev) => prev.filter((s) => s.id !== deleteTarget.id))
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Kelas &amp; Sesi</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Atur akses sesi pembelajaran, paket soal Ennis, akun murid, dan persetujuan etika riset.
        </p>
      </div>

      {/* Kartu 1: Kontrol Sesi Pembelajaran & Tes */}
      <section className="rounded-2xl border border-[#E7E2D9] bg-[#FFFFFF] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
        <h2 className="mb-4 text-base font-bold text-[#1F2937]">Kontrol Sesi Pembelajaran &amp; Tes</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={cn(
                "flex items-center justify-between rounded-xl border p-4 transition-colors",
                session.isOpen
                  ? "border-[#E7E2D9] bg-[#FFFFFF]"
                  : "border-[#FECDD3] bg-[#FFF1F2]"
              )}
            >
              <div className="min-w-0 pr-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1F2937]">{session.code}</span>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                      session.isOpen
                        ? "bg-[#DCFCE7] text-[#16A34A]"
                        : "bg-[#FFE4E6] text-[#E11D48]"
                    )}
                  >
                    {session.isOpen ? "DIBUKA" : "DITUTUP"}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#1F2937]">{session.title}</p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={session.isOpen}
                aria-label={`Toggle sesi ${session.code}`}
                onClick={() => toggleSession(session.id)}
                className={cn(
                  "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/30",
                  session.isOpen ? "bg-[#0F766E]" : "bg-[#D6D3CD]"
                )}
              >
                <span
                  className={cn(
                    "inline-block size-5 transform rounded-full bg-white shadow-sm transition-transform",
                    session.isOpen ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="my-6 border-t border-[#E7E2D9]" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="pretest-package" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
              Bentuk Soal Pretest Ennis
            </label>
            <select
              id="pretest-package"
              value={pretestPackage}
              onChange={(e) => setPretestPackage(e.target.value)}
              className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none focus:border-[#0F766E]"
            >
              {PRETEST_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="posttest-package" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
              Bentuk Soal Posttest Ennis
            </label>
            <select
              id="posttest-package"
              value={posttestPackage}
              onChange={(e) => setPosttestPackage(e.target.value)}
              className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none focus:border-[#0F766E]"
            >
              {POSTTEST_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Kartu 2: Daftar Akun Murid & Etika Riset */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-[#E7E2D9] bg-[#FFFFFF] shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <h2 className="text-base font-bold text-[#1F2937]">Daftar Akun Murid &amp; Etika Riset</h2>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah Murid
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-[#E7E2D9]">
            <thead className="bg-[#F3EFE6]">
              <tr>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">ID</th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kode Anonim</th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Nama Murid</th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kelompok</th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Persetujuan Orang Tua</th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2D9] bg-white">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#6B7280]">
                    Belum ada data murid. Klik <span className="font-medium text-[#1F2937]">Tambah Murid</span> untuk menambahkan.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-[#FAF8F4]/60">
                    <td className="px-6 py-4 font-mono text-sm font-bold text-[#1F2937]">{student.id}</td>
                    <td className="px-6 py-4 font-mono text-sm text-[#6B7280]">{student.code}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-[#1F2937]">{student.name}</td>
                    <td className="px-6 py-4 text-sm text-[#6B7280]">{student.group}</td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => toggleConsent(student.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                          student.consent
                            ? "bg-[#DCFCE7] text-[#16A34A] hover:bg-[#BBF7D0]"
                            : "bg-[#F3EFE6] text-[#6B7280] hover:bg-[#EAE5D8]"
                        )}
                        title={student.consent ? "Klik untuk mengubah menjadi dikecualikan" : "Klik untuk menyetujui"}
                      >
                        {student.consent ? "✓ Disetujui (Ikut Ekspor)" : "Dikecualikan"}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F0FDFA] hover:text-[#0F766E]"
                          aria-label={`Edit ${student.name}`}
                          title="Edit Murid"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetPin(student)}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F0FDFA] hover:text-[#0F766E]"
                          aria-label={`Reset PIN ${student.name}`}
                          title="Reset PIN"
                        >
                          <KeyRound className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-[#E11D48] transition-colors hover:bg-[#FFF1F2] hover:text-[#BE123C]"
                          aria-label={`Hapus ${student.name}`}
                          title="Hapus Murid"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah/Edit Murid */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            aria-label="Tutup modal"
            className="absolute inset-0 bg-[#1F2937]/30"
            onClick={closeModal}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">
                  {editingStudentId ? "Edit Murid" : "Tambah Murid"}
                </h3>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Isi data akun murid dan status persetujuan orang tua.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-[#E7E2D9] text-[#6B7280] hover:bg-[#FAF8F4] hover:text-[#1F2937]"
                aria-label="Tutup"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={submitForm} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="student-id" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    Kode ID
                  </label>
                  <input
                    id="student-id"
                    value={form.id}
                    onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))}
                    placeholder="Contoh: M06"
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 font-mono text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                  />
                </div>
                <div>
                  <label htmlFor="student-code" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    Kode Anonim
                  </label>
                  <input
                    id="student-code"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="Contoh: S-906"
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 font-mono text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="student-name" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                  Nama Lengkap
                </label>
                <input
                  id="student-name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Nama murid"
                  className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label htmlFor="student-group" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                  Kelompok
                </label>
                <input
                  id="student-group"
                  value={form.group}
                  onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
                  placeholder="Contoh: Kelompok 1"
                  className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                />
              </div>

              <div>
                <p className="mb-1.5 block text-xs font-medium text-[#6B7280]">Persetujuan Orang Tua</p>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, consent: !p.consent }))}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    form.consent
                      ? "bg-[#DCFCE7] text-[#16A34A]"
                      : "bg-[#F3EFE6] text-[#6B7280]"
                  )}
                >
                  {form.consent ? "✓ Disetujui (Ikut Ekspor)" : "Dikecualikan"}
                </button>
              </div>

              {formError ? (
                <p className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-sm text-[#E11D48]">
                  {formError}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-[#E7E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#6B7280] hover:bg-[#FAF8F4] hover:text-[#1F2937]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]"
                >
                  {editingStudentId ? "Simpan Perubahan" : "Tambah Murid"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            aria-label="Tutup modal"
            className="absolute inset-0 bg-[#1F2937]/30"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            <h3 className="text-lg font-bold text-[#1F2937]">Hapus Murid</h3>
            <p className="mt-2 text-sm leading-6 text-[#6B7280]">
              Yakin ingin menghapus <span className="font-semibold text-[#1F2937]">{deleteTarget.name}</span> ({deleteTarget.id})? Tindakan ini tidak bisa dibatalkan.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#E7E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#6B7280] hover:bg-[#FAF8F4]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-full bg-[#E11D48] px-4 py-2 text-sm font-semibold text-white hover:bg-[#BE123C]"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Notice (Reset PIN) */}
      {notice ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            aria-label="Tutup modal"
            className="absolute inset-0 bg-[#1F2937]/30"
            onClick={() => setNotice(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            <h3 className="text-lg font-bold text-[#1F2937]">{notice.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#6B7280]">{notice.message}</p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
