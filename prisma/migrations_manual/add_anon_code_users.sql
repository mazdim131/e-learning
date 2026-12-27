-- Tambah kolom anon_code untuk siswa (aman: nullable, tidak menghapus data)
ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "anon_code" VARCHAR(50);

-- Unik (Postgres mengizinkan banyak NULL pada unique index)
CREATE UNIQUE INDEX IF NOT EXISTS "users_anon_code_key"
ON "users" ("anon_code");
