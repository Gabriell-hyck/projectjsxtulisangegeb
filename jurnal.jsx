import React, { useState, useEffect, useRef, useMemo } from "react";
import { Feather, BookOpen, Plus, Globe, Lock, Trash2, ArrowLeft, Check, Tag, X } from "lucide-react";

const bulan = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

function formatTanggal(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

function uraiTag(input) {
  return input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s, i, arr) => arr.indexOf(s) === i)
    .slice(0, 8);
}

export default function Jurnal() {
  const [tulisan, setTulisan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tampilan, setTampilan] = useState("daftar"); // daftar | tulis | publik
  const [aktif, setAktif] = useState(null);
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [terbitkan, setTerbitkan] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [tersimpanBaru, setTersimpanBaru] = useState(false);
  const [filterTag, setFilterTag] = useState(null);
  const judulRef = useRef(null);

  useEffect(() => {
    muatSemua();
  }, []);

  useEffect(() => {
    if (tampilan === "tulis" && judulRef.current) judulRef.current.focus();
  }, [tampilan]);

  async function muatSemua() {
    setLoading(true);
    setError(null);
    try {
      const daftar = await window.storage.list("entri:", false);
      if (!daftar || !daftar.keys || daftar.keys.length === 0) {
        setTulisan([]);
        setLoading(false);
        return;
      }
      const hasil = [];
      for (const k of daftar.keys) {
        try {
          const r = await window.storage.get(k, false);
          if (r && r.value) {
            const entri = JSON.parse(r.value);
            if (!Array.isArray(entri.tag)) entri.tag = [];
            hasil.push(entri);
          }
        } catch (e) {}
      }
      hasil.sort((a, b) => new Date(b.dibuat) - new Date(a.dibuat));
      setTulisan(hasil);
    } catch (e) {
      setError("Tulisanmu sedang tidak bisa dimuat. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }

  function mulaiTulisBaru() {
    setJudul("");
    setIsi("");
    setTagInput("");
    setTerbitkan(false);
    setAktif(null);
    setTampilan("tulis");
  }

  function bukaUntukEdit(entri) {
    setJudul(entri.judul);
    setIsi(entri.isi);
    setTagInput((entri.tag || []).join(", "));
    setTerbitkan(entri.terbit);
    setAktif(entri);
    setTampilan("tulis");
  }

  async function simpan() {
    if (!judul.trim() && !isi.trim()) return;
    setMenyimpan(true);
    setError(null);
    const id = aktif ? aktif.id : `id${Date.now()}`;
    const entri = {
      id,
      judul: judul.trim() || "Tanpa judul",
      isi,
      tag: uraiTag(tagInput),
      terbit: terbitkan,
      dibuat: aktif ? aktif.dibuat : new Date().toISOString(),
      diubah: new Date().toISOString(),
    };
    try {
      const r = await window.storage.set(`entri:${id}`, JSON.stringify(entri), false);
      if (!r) throw new Error("gagal");
      await muatSemua();
      setTersimpanBaru(true);
      setTimeout(() => setTersimpanBaru(false), 1800);
      setAktif(entri);
    } catch (e) {
      setError("Gagal menyimpan tulisan. Coba sekali lagi.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function hapus(entri) {
    try {
      await window.storage.delete(`entri:${entri.id}`, false);
      await muatSemua();
      if (tampilan !== "daftar") {
        setTampilan("daftar");
      }
    } catch (e) {
      setError("Gagal menghapus tulisan.");
    }
  }

  const semuaTag = useMemo(() => {
    const s = new Set();
    tulisan.forEach((t) => (t.tag || []).forEach((tg) => s.add(tg)));
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [tulisan]);

  const tulisanTersaring = useMemo(() => {
    if (!filterTag) return tulisan;
    return tulisan.filter((t) => (t.tag || []).includes(filterTag));
  }, [tulisan, filterTag]);

  const tulisanPublik = useMemo(
    () => tulisan.filter((t) => t.terbit).sort((a, b) => new Date(b.dibuat) - new Date(a.dibuat)),
    [tulisan]
  );

  return (
    <div style={{ minHeight: "100vh", background: "#1E1A17", fontFamily: "'Iowan Old Style','Palatino Linotype',Georgia,serif", color: "#EAE2D6" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..500;1,8..60,400..500&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        .jurnal-display { font-family: 'Fraunces', Georgia, serif; }
        .jurnal-body { font-family: 'Source Serif 4', Georgia, serif; }
        .entri-textarea::placeholder, .entri-input::placeholder, .tag-input::placeholder { color: #8A7E6F; opacity: 0.8; }
        .tombol-fokus:focus-visible { outline: 2px solid #D98759; outline-offset: 3px; }
        .kartu-entri { transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease; }
        .kartu-entri:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.35); border-color: #3D352C !important; }
        .pil-tag { transition: background 0.15s ease, color 0.15s ease; }
        @media (prefers-reduced-motion: reduce) {
          .kartu-entri, .fade-in, .pil-tag { transition: none !important; animation: none !important; }
        }
        .fade-in { animation: fadeIn 0.35s ease; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 480px) {
          .header-nav { flex-wrap: wrap; gap: 12px; }
        }
      `}</style>

      <div style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px 80px" }}>
        {/* Header */}
        <header className="header-nav" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 40, borderBottom: "1px solid #3D352C", paddingBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Feather size={22} color="#D98759" strokeWidth={1.5} />
            <h1 className="jurnal-display" style={{ fontSize: 26, fontWeight: 600, margin: 0, letterSpacing: "-0.01em", color: "#EAE2D6" }}>
              Catatan Harian
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {tampilan !== "publik" && (
              <button
                onClick={() => setTampilan("publik")}
                className="tombol-fokus jurnal-body"
                style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "#D98759", cursor: "pointer", fontSize: 15 }}
              >
                <Globe size={15} /> Halaman publik
              </button>
            )}
            {tampilan !== "daftar" && (
              <button
                onClick={() => setTampilan("daftar")}
                className="tombol-fokus jurnal-body"
                style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "#A89A86", cursor: "pointer", fontSize: 15 }}
              >
                <ArrowLeft size={16} /> Kembali
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="jurnal-body" style={{ background: "#3A2620", border: "1px solid #5C3D2E", color: "#E3A98A", padding: "12px 16px", borderRadius: 6, marginBottom: 24, fontSize: 14 }}>
            {error}
          </div>
        )}

        {/* DAFTAR (semua catatan, pribadi) */}
        {tampilan === "daftar" && (
          <div className="fade-in">
            <button
              onClick={mulaiTulisBaru}
              className="tombol-fokus"
              style={{
                width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                background: "#D98759", color: "#1E1A17", border: "none", borderRadius: 8,
                padding: "16px 0", fontSize: 16, cursor: "pointer", marginBottom: 28, fontFamily: "inherit", fontWeight: 600,
              }}
            >
              <Plus size={18} /> Tulis catatan baru
            </button>

            {semuaTag.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 28 }}>
                <button
                  onClick={() => setFilterTag(null)}
                  className="pil-tag tombol-fokus jurnal-body"
                  style={{
                    border: "1px solid " + (filterTag === null ? "#D98759" : "#3D352C"),
                    background: filterTag === null ? "#D98759" : "transparent",
                    color: filterTag === null ? "#1E1A17" : "#A89A86",
                    borderRadius: 16, padding: "5px 13px", fontSize: 13, cursor: "pointer",
                  }}
                >
                  Semua
                </button>
                {semuaTag.map((tg) => (
                  <button
                    key={tg}
                    onClick={() => setFilterTag(tg)}
                    className="pil-tag tombol-fokus jurnal-body"
                    style={{
                      border: "1px solid " + (filterTag === tg ? "#D98759" : "#3D352C"),
                      background: filterTag === tg ? "#D98759" : "transparent",
                      color: filterTag === tg ? "#1E1A17" : "#A89A86",
                      borderRadius: 16, padding: "5px 13px", fontSize: 13, cursor: "pointer",
                    }}
                  >
                    {tg}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <p className="jurnal-body" style={{ color: "#8A7E6F", textAlign: "center" }}>Membuka halaman-halaman lama…</p>
            )}

            {!loading && tulisan.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#8A7E6F" }}>
                <BookOpen size={36} style={{ marginBottom: 12, opacity: 0.6 }} />
                <p className="jurnal-body" style={{ fontSize: 16, margin: 0 }}>
                  Belum ada catatan. Halaman pertama menunggu untuk ditulis.
                </p>
              </div>
            )}

            {!loading && tulisan.length > 0 && tulisanTersaring.length === 0 && (
              <p className="jurnal-body" style={{ color: "#8A7E6F", textAlign: "center", padding: "30px 0" }}>
                Tidak ada catatan dengan tag ini.
              </p>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {tulisanTersaring.map((t) => (
                <div
                  key={t.id}
                  className="kartu-entri"
                  onClick={() => bukaUntukEdit(t)}
                  style={{
                    background: "#2A2420", border: "1px solid #3D352C", borderRadius: 10,
                    padding: "18px 20px", cursor: "pointer", position: "relative",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="jurnal-body" style={{ fontSize: 13, color: "#8A7E6F", margin: "0 0 4px" }}>
                        {formatTanggal(t.dibuat)}
                      </p>
                      <h2 className="jurnal-display" style={{ fontSize: 19, fontWeight: 600, margin: "0 0 6px", color: "#EAE2D6" }}>
                        {t.judul}
                      </h2>
                      <p className="jurnal-body" style={{ fontSize: 14.5, color: "#B5A993", margin: "0 0 8px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {t.isi.replace(/\n/g, " ") || "Belum ada isi."}
                      </p>
                      {t.tag && t.tag.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {t.tag.map((tg) => (
                            <span key={tg} className="jurnal-body" style={{ fontSize: 12, color: "#E3A570", background: "#3A2D1F", borderRadius: 10, padding: "2px 9px" }}>
                              {tg}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                      {t.terbit ? (
                        <span title="Dipublikasikan" style={{ color: "#D98759" }}><Globe size={16} /></span>
                      ) : (
                        <span title="Pribadi" style={{ color: "#6E6353" }}><Lock size={15} /></span>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); hapus(t); }}
                        className="tombol-fokus"
                        title="Hapus catatan"
                        style={{ background: "none", border: "none", color: "#6E6353", cursor: "pointer", padding: 4 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TULIS / EDIT */}
        {tampilan === "tulis" && (
          <div className="fade-in">
            <p className="jurnal-body" style={{ fontSize: 13, color: "#8A7E6F", marginBottom: 14 }}>
              {aktif ? `Ditulis ${formatTanggal(aktif.dibuat)}` : formatTanggal(new Date().toISOString())}
            </p>
            <input
              ref={judulRef}
              className="entri-input jurnal-display tombol-fokus"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Judul catatan…"
              style={{
                width: "100%", fontSize: 28, fontWeight: 600, border: "none", background: "none",
                outline: "none", marginBottom: 18, color: "#EAE2D6", padding: 0,
              }}
            />
            <textarea
              className="entri-textarea jurnal-body tombol-fokus"
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis apa saja yang ada di pikiranmu hari ini…"
              style={{
                width: "100%", minHeight: 300, fontSize: 17, lineHeight: 1.75, border: "none",
                background: "none", outline: "none", resize: "vertical", color: "#EAE2D6", padding: 0,
              }}
            />

            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, marginBottom: 22 }}>
              <Tag size={15} color="#6E6353" style={{ flexShrink: 0 }} />
              <input
                className="tag-input jurnal-body tombol-fokus"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Tambahkan tag, pisahkan dengan koma — misalnya: refleksi, kerja"
                style={{
                  width: "100%", fontSize: 14, border: "none", background: "none",
                  outline: "none", color: "#B5A993", padding: 0,
                }}
              />
            </div>
            {uraiTag(tagInput).length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 22, marginTop: -10 }}>
                {uraiTag(tagInput).map((tg) => (
                  <span key={tg} className="jurnal-body" style={{ fontSize: 12, color: "#E3A570", background: "#3A2D1F", borderRadius: 10, padding: "2px 9px" }}>
                    {tg}
                  </span>
                ))}
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, paddingTop: 20, borderTop: "1px solid #3D352C", flexWrap: "wrap", gap: 14 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14.5, color: "#B5A993" }} className="jurnal-body">
                <input
                  type="checkbox"
                  checked={terbitkan}
                  onChange={(e) => setTerbitkan(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#D98759" }}
                />
                {terbitkan ? <Globe size={15} color="#D98759" /> : <Lock size={15} color="#6E6353" />}
                {terbitkan ? "Dipublikasikan — siapa pun bisa membaca" : "Pribadi — hanya kamu yang bisa membaca"}
              </label>

              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {tersimpanBaru && (
                  <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#8FAF7A", fontSize: 14 }} className="jurnal-body">
                    <Check size={15} /> Tersimpan
                  </span>
                )}
                {aktif && (
                  <button
                    onClick={() => hapus(aktif)}
                    className="tombol-fokus"
                    style={{ background: "none", border: "none", color: "#6E6353", cursor: "pointer", fontSize: 14 }}
                  >
                    Hapus
                  </button>
                )}
                <button
                  onClick={simpan}
                  disabled={menyimpan}
                  className="tombol-fokus"
                  style={{
                    background: "#D98759", color: "#1E1A17", border: "none", borderRadius: 7,
                    padding: "10px 22px", fontSize: 15, cursor: menyimpan ? "default" : "pointer",
                    opacity: menyimpan ? 0.7 : 1, fontFamily: "inherit", fontWeight: 600,
                  }}
                >
                  {menyimpan ? "Menyimpan…" : "Simpan"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HALAMAN PUBLIK */}
        {tampilan === "publik" && (
          <div className="fade-in">
            <p className="jurnal-body" style={{ fontSize: 14.5, color: "#8A7E6F", marginBottom: 28, fontStyle: "italic" }}>
              Halaman ini menampilkan catatan yang sudah dipublikasikan — bisa dibaca siapa pun yang membuka jurnal ini.
            </p>

            {loading && (
              <p className="jurnal-body" style={{ color: "#8A7E6F", textAlign: "center" }}>Memuat…</p>
            )}

            {!loading && tulisanPublik.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#8A7E6F" }}>
                <Globe size={36} style={{ marginBottom: 12, opacity: 0.6 }} />
                <p className="jurnal-body" style={{ fontSize: 16, margin: 0 }}>
                  Belum ada catatan yang dipublikasikan.
                </p>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
              {tulisanPublik.map((t) => (
                <article key={t.id} style={{ borderBottom: "1px solid #3D352C", paddingBottom: 28 }}>
                  <p className="jurnal-body" style={{ fontSize: 13, color: "#8A7E6F", margin: "0 0 6px" }}>
                    {formatTanggal(t.dibuat)}
                  </p>
                  <h2 className="jurnal-display" style={{ fontSize: 23, fontWeight: 600, margin: "0 0 10px", color: "#EAE2D6" }}>
                    {t.judul}
                  </h2>
                  <p className="jurnal-body" style={{ fontSize: 16.5, lineHeight: 1.75, color: "#D4C9B8", margin: "0 0 12px", whiteSpace: "pre-wrap" }}>
                    {t.isi}
                  </p>
                  {t.tag && t.tag.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {t.tag.map((tg) => (
                        <span key={tg} className="jurnal-body" style={{ fontSize: 12, color: "#E3A570", background: "#3A2D1F", borderRadius: 10, padding: "2px 9px" }}>
                          {tg}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
