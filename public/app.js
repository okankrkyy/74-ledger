// ============================================================
//  74 LEDGER — ekranlar ve hesaplamalar
// ============================================================

(function () {
  const $ = (id) => document.getElementById(id);
  const S = window.Store;

  // ---------- Yardımcılar ----------
  const bugun = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const buAy = () => bugun().slice(0, 7);

  function para(tutar, birim) {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency: birim || "TRY" }).format(tutar || 0);
  }

  // Kullanıcının yazdığı metni HTML'e güvenle koymak için
  function kacir(metin) {
    return String(metin ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const hesapBul = (id) => S.liste("hesaplar").find((h) => h.id === id);
  const kategoriBul = (id) => S.liste("kategoriler").find((k) => k.id === id);
  const HESAP_TURU = { banka: "Banka", nakit: "Nakit", kredi: "Kredi kartı", diger: "Diğer" };

  function projeler() {
    const set = new Set(S.liste("islemler").map((i) => i.proje).filter(Boolean));
    set.add("Bilge Mobil");
    return [...set].sort((a, b) => a.localeCompare(b, "tr"));
  }

  // Bir hesabın bugünkü bakiyesi = açılış + gelirler − giderler ± transferler
  function bakiye(hesap) {
    let b = Number(hesap.acilisBakiyesi) || 0;
    for (const i of S.liste("islemler")) {
      const t = Number(i.tutar) || 0;
      if (i.tur === "gelir" && i.hesapId === hesap.id) b += t;
      if (i.tur === "gider" && i.hesapId === hesap.id) b -= t;
      if (i.tur === "transfer") {
        if (i.hesapId === hesap.id) b -= t;
        if (i.hedefHesapId === hesap.id) b += t;
      }
    }
    return b;
  }

  function filtrele(ay, proje) {
    return S.liste("islemler")
      .filter((i) => (!ay || (i.tarih || "").startsWith(ay)) && (!proje || (i.proje || "") === proje))
      .sort((a, b) => (b.tarih || "").localeCompare(a.tarih || "") || (b.olusturma || "").localeCompare(a.olusturma || ""));
  }

  // ---------- İlk kurulum: varsayılan kategoriler ----------
  async function ilkKurulum() {
    if (S.liste("kategoriler").length > 0) return;
    const gelir = ["Lisans geliri", "Maaş", "Diğer gelir"];
    const gider = ["Firebase / sunucu", "Mağaza ücreti (Google Play / App Store)", "Alan adı (domain)",
      "Yazılım / abonelik", "Donanım", "Diğer gider"];
    for (const ad of gelir) await S.ekle("kategoriler", { ad, tur: "gelir" });
    for (const ad of gider) await S.ekle("kategoriler", { ad, tur: "gider" });
    if (S.liste("hesaplar").length === 0) {
      await S.ekle("hesaplar", { ad: "Nakit", tur: "nakit", paraBirimi: "TRY", acilisBakiyesi: 0 });
    }
  }

  // ---------- Sekmeler ----------
  document.querySelectorAll("nav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("aktif", b === btn));
      document.querySelectorAll(".sekme").forEach((s) => s.classList.toggle("gizli", s.id !== btn.dataset.sekme));
      ciz();
    });
  });

  // ---------- ÖZET ----------
  function ozetCiz() {
    const ay = $("ozetAy").value;
    const proje = $("ozetProje").value;
    const liste = filtrele(ay, proje).filter((i) => i.tur !== "transfer");

    // Para birimine göre toplamlar (TL ile doları toplamıyoruz!)
    const toplam = {};
    for (const i of liste) {
      const pb = i.paraBirimi || "TRY";
      toplam[pb] = toplam[pb] || { gelir: 0, gider: 0 };
      toplam[pb][i.tur] += Number(i.tutar) || 0;
    }
    const birimler = Object.keys(toplam);
    $("ozetKartlar").innerHTML = birimler.length === 0
      ? `<p class="bos">Bu ay için kayıt yok. İşlemler sekmesinden ilk kaydını ekle.</p>`
      : birimler.map((pb) => {
          const t = toplam[pb];
          const net = t.gelir - t.gider;
          return `
          <div class="kart"><div class="baslik">Gelir (${pb})</div><div class="deger gelir">${para(t.gelir, pb)}</div></div>
          <div class="kart"><div class="baslik">Gider (${pb})</div><div class="deger gider">${para(t.gider, pb)}</div></div>
          <div class="kart"><div class="baslik">Net (${pb})</div><div class="deger ${net >= 0 ? "gelir" : "gider"}">${para(net, pb)}</div></div>`;
        }).join("");

    // Projeye göre
    const pTablo = {};
    for (const i of filtrele(ay, "").filter((x) => x.tur !== "transfer")) {
      const anahtar = (i.proje || "—") + "|" + (i.paraBirimi || "TRY");
      pTablo[anahtar] = pTablo[anahtar] || { gelir: 0, gider: 0 };
      pTablo[anahtar][i.tur] += Number(i.tutar) || 0;
    }
    const pSatirlar = Object.entries(pTablo).sort();
    $("ozetProjeTablo").innerHTML = pSatirlar.length === 0 ? `<p class="bos">—</p>` : `
      <table><tr><th>Proje</th><th class="sayi">Gelir</th><th class="sayi">Gider</th><th class="sayi">Net</th></tr>
      ${pSatirlar.map(([k, t]) => {
        const [p, pb] = k.split("|");
        return `<tr><td>${kacir(p)}</td><td class="sayi gelir">${para(t.gelir, pb)}</td>
          <td class="sayi gider">${para(t.gider, pb)}</td><td class="sayi">${para(t.gelir - t.gider, pb)}</td></tr>`;
      }).join("")}</table>`;

    // Kategoriye göre giderler
    const kTablo = {};
    for (const i of liste.filter((x) => x.tur === "gider")) {
      const anahtar = (kategoriBul(i.kategoriId)?.ad || "Kategorisiz") + "|" + (i.paraBirimi || "TRY");
      kTablo[anahtar] = (kTablo[anahtar] || 0) + (Number(i.tutar) || 0);
    }
    const kSatirlar = Object.entries(kTablo).sort((a, b) => b[1] - a[1]);
    $("ozetKategoriTablo").innerHTML = kSatirlar.length === 0 ? `<p class="bos">—</p>` : `
      <table><tr><th>Kategori</th><th class="sayi">Tutar</th></tr>
      ${kSatirlar.map(([k, t]) => {
        const [ad, pb] = k.split("|");
        return `<tr><td>${kacir(ad)}</td><td class="sayi gider">${para(t, pb)}</td></tr>`;
      }).join("")}</table>`;

    $("ozetBakiyeler").innerHTML = bakiyeTablosu();
  }

  function bakiyeTablosu(silButonu) {
    const hesaplar = S.liste("hesaplar");
    if (hesaplar.length === 0) return `<p class="bos">Henüz hesap yok.</p>`;
    return `<table><tr><th>Hesap</th><th>Tür</th><th class="sayi">Bakiye</th>${silButonu ? "<th></th>" : ""}</tr>
      ${hesaplar.map((h) => {
        const b = bakiye(h);
        return `<tr><td>${kacir(h.ad)}</td><td><span class="etiket">${HESAP_TURU[h.tur] || h.tur}</span></td>
          <td class="sayi ${b < 0 ? "gider" : ""}">${para(b, h.paraBirimi)}</td>
          ${silButonu ? `<td class="sayi"><button class="mini" data-hesap-sil="${h.id}" title="Sil">✕</button></td>` : ""}</tr>`;
      }).join("")}</table>`;
  }

  // ---------- İŞLEMLER ----------
  let duzenlenenId = null;

  function islemFormunuHazirla() {
    const tur = $("iTur").value;
    const hesaplar = S.liste("hesaplar");
    const secenek = (h) => `<option value="${h.id}">${kacir(h.ad)} (${h.paraBirimi})</option>`;
    const eskiHesap = $("iHesap").value, eskiHedef = $("iHedefHesap").value, eskiKat = $("iKategori").value;
    $("iHesap").innerHTML = hesaplar.map(secenek).join("");
    $("iHedefHesap").innerHTML = hesaplar.map(secenek).join("");
    if (eskiHesap) $("iHesap").value = eskiHesap;
    if (eskiHedef) $("iHedefHesap").value = eskiHedef;

    $("iHesapEtiket").textContent = tur === "gelir" ? "Hangi hesaba girdi" : "Hangi hesaptan";
    $("iHedefKutu").classList.toggle("gizli", tur !== "transfer");
    $("iKategoriKutu").classList.toggle("gizli", tur === "transfer");

    const kategoriler = S.liste("kategoriler").filter((k) => k.tur === tur);
    $("iKategori").innerHTML = `<option value="">— seç —</option>` +
      kategoriler.map((k) => `<option value="${k.id}">${kacir(k.ad)}</option>`).join("");
    if (eskiKat) $("iKategori").value = eskiKat;

    $("projeListesi").innerHTML = projeler().map((p) => `<option value="${kacir(p)}">`).join("");
  }

  function formuTemizle() {
    duzenlenenId = null;
    $("islemForm").reset();
    $("iTarih").value = bugun();
    $("islemFormBaslik").textContent = "Yeni işlem";
    $("iKaydet").textContent = "Kaydet";
    $("iVazgec").classList.add("gizli");
    islemFormunuHazirla();
  }

  $("iTur").addEventListener("change", () => { $("iKategori").value = ""; islemFormunuHazirla(); });
  $("iVazgec").addEventListener("click", formuTemizle);

  $("islemForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tur = $("iTur").value;
    const hesap = hesapBul($("iHesap").value);
    if (!hesap) return alert("Önce Hesaplar sekmesinden bir hesap ekle.");
    const kayit = {
      tur,
      tutar: Math.round(parseFloat($("iTutar").value) * 100) / 100,
      paraBirimi: hesap.paraBirimi,
      tarih: $("iTarih").value,
      hesapId: hesap.id,
      kategoriId: tur === "transfer" ? "" : $("iKategori").value,
      proje: $("iProje").value.trim(),
      aciklama: $("iAciklama").value.trim(),
    };
    if (!(kayit.tutar > 0)) return alert("Tutar sıfırdan büyük olmalı.");
    if (tur === "transfer") {
      const hedef = hesapBul($("iHedefHesap").value);
      if (!hedef || hedef.id === hesap.id) return alert("Transfer için iki farklı hesap seç.");
      if (hedef.paraBirimi !== hesap.paraBirimi) return alert("Transfer aynı para birimindeki hesaplar arasında olmalı.");
      kayit.hedefHesapId = hedef.id;
    }
    try {
      if (duzenlenenId) await S.guncelle("islemler", duzenlenenId, kayit);
      else await S.ekle("islemler", kayit);
      formuTemizle();
      ciz();
    } catch (err) {
      alert("Kaydedilemedi: " + err.message);
    }
  });

  function islemListesiCiz() {
    const liste = filtrele($("listeAy").value, $("listeProje").value);
    if (liste.length === 0) {
      $("islemListesi").innerHTML = `<p class="bos">Bu filtrede kayıt yok.</p>`;
      return;
    }
    $("islemListesi").innerHTML = `<table>
      <tr><th>Tarih</th><th>Açıklama</th><th>Hesap</th><th class="sayi">Tutar</th><th></th></tr>
      ${liste.map((i) => {
        const hesap = hesapBul(i.hesapId)?.ad || "?";
        const detay = i.tur === "transfer"
          ? `${kacir(hesap)} → ${kacir(hesapBul(i.hedefHesapId)?.ad || "?")}`
          : kacir(hesap);
        const isaret = i.tur === "gelir" ? "+" : i.tur === "gider" ? "−" : "⇄";
        const renk = i.tur === "gelir" ? "gelir" : i.tur === "gider" ? "gider" : "";
        const kat = kategoriBul(i.kategoriId)?.ad;
        return `<tr>
          <td>${kacir(i.tarih)}</td>
          <td>${kacir(i.aciklama) || "<span class='soluk'>—</span>"}
            ${kat ? `<br><span class="etiket">${kacir(kat)}</span>` : ""}
            ${i.proje ? `<span class="etiket">${kacir(i.proje)}</span>` : ""}</td>
          <td>${detay}</td>
          <td class="sayi ${renk}">${isaret} ${para(i.tutar, i.paraBirimi)}</td>
          <td class="sayi">
            <button class="mini" data-duzenle="${i.id}" title="Düzenle">✎</button>
            <button class="mini" data-islem-sil="${i.id}" title="Sil">✕</button>
          </td></tr>`;
      }).join("")}</table>`;
  }

  $("islemListesi").addEventListener("click", async (e) => {
    const silId = e.target.dataset.islemSil;
    const duzId = e.target.dataset.duzenle;
    if (silId && confirm("Bu işlemi silmek istediğine emin misin?")) {
      await S.sil("islemler", silId);
      ciz();
    }
    if (duzId) {
      const i = S.liste("islemler").find((x) => x.id === duzId);
      duzenlenenId = i.id;
      $("iTur").value = i.tur;
      islemFormunuHazirla();
      $("iTutar").value = i.tutar;
      $("iTarih").value = i.tarih;
      $("iHesap").value = i.hesapId;
      if (i.hedefHesapId) $("iHedefHesap").value = i.hedefHesapId;
      $("iKategori").value = i.kategoriId || "";
      $("iProje").value = i.proje || "";
      $("iAciklama").value = i.aciklama || "";
      $("islemFormBaslik").textContent = "İşlemi düzenle";
      $("iKaydet").textContent = "Güncelle";
      $("iVazgec").classList.remove("gizli");
      $("islemForm").scrollIntoView({ behavior: "smooth" });
    }
  });

  // CSV: Excel'de açılabilen dosya (muhasebeciye vermek için ideal)
  $("csvBtn").addEventListener("click", () => {
    const liste = filtrele($("listeAy").value, $("listeProje").value);
    const satirlar = [["Tarih", "Tür", "Tutar", "Para birimi", "Hesap", "Hedef hesap", "Kategori", "Proje", "Açıklama"]];
    for (const i of liste) {
      satirlar.push([i.tarih, i.tur, String(i.tutar).replace(".", ","), i.paraBirimi,
        hesapBul(i.hesapId)?.ad || "", hesapBul(i.hedefHesapId)?.ad || "",
        kategoriBul(i.kategoriId)?.ad || "", i.proje || "", i.aciklama || ""]);
    }
    const csv = "﻿" + satirlar.map((s) => s.map((h) => `"${String(h ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `74-ledger-${$("listeAy").value || "tum"}.csv`;
    a.click();
  });

  // ---------- HESAPLAR ----------
  $("hesapForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    await S.ekle("hesaplar", {
      ad: $("hAd").value.trim(),
      tur: $("hTur").value,
      paraBirimi: $("hPara").value,
      acilisBakiyesi: parseFloat($("hAcilis").value) || 0,
    });
    $("hesapForm").reset();
    ciz();
  });

  $("hesapListesi").addEventListener("click", async (e) => {
    const id = e.target.dataset.hesapSil;
    if (!id) return;
    const kullaniliyor = S.liste("islemler").some((i) => i.hesapId === id || i.hedefHesapId === id);
    if (kullaniliyor) return alert("Bu hesapta işlemler var. Önce o işlemleri silmen gerekiyor.");
    if (confirm("Hesap silinsin mi?")) { await S.sil("hesaplar", id); ciz(); }
  });

  // ---------- KATEGORİLER ----------
  $("kategoriForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    await S.ekle("kategoriler", { ad: $("kAd").value.trim(), tur: $("kTur").value });
    $("kategoriForm").reset();
    ciz();
  });

  function kategoriListesiCiz() {
    const k = S.liste("kategoriler");
    const grup = (tur) => k.filter((x) => x.tur === tur)
      .map((x) => `<tr><td>${kacir(x.ad)}</td><td class="sayi"><button class="mini" data-kat-sil="${x.id}">✕</button></td></tr>`).join("");
    $("kategoriListesi").innerHTML = `
      <h2 class="gelir">Gelir kategorileri</h2><table>${grup("gelir") || "<tr><td class='soluk'>—</td></tr>"}</table>
      <h2 class="gider">Gider kategorileri</h2><table>${grup("gider") || "<tr><td class='soluk'>—</td></tr>"}</table>`;
  }

  $("kategoriListesi").addEventListener("click", async (e) => {
    const id = e.target.dataset.katSil;
    if (!id) return;
    if (S.liste("islemler").some((i) => i.kategoriId === id)) return alert("Bu kategoride işlemler var, silinemez.");
    if (confirm("Kategori silinsin mi?")) { await S.sil("kategoriler", id); ciz(); }
  });

  // ---------- Filtre kutuları ----------
  function projeSeciminiDoldur(id) {
    const eski = $(id).value;
    $(id).innerHTML = `<option value="">Tümü</option>` + projeler().map((p) => `<option>${kacir(p)}</option>`).join("");
    $(id).value = eski;
  }
  ["ozetAy", "ozetProje", "listeAy", "listeProje"].forEach((id) => $(id).addEventListener("change", ciz));

  // ---------- Hepsini yeniden çiz ----------
  function ciz() {
    projeSeciminiDoldur("ozetProje");
    projeSeciminiDoldur("listeProje");
    ozetCiz();
    islemFormunuHazirla();
    islemListesiCiz();
    $("hesapListesi").innerHTML = bakiyeTablosu(true);
    kategoriListesiCiz();
  }

  // ---------- Açılış ----------
  $("girisBtn").addEventListener("click", () => S.girisYap().catch((e) => alert("Giriş olmadı: " + e.message)));
  $("cikisBtn").addEventListener("click", () => S.cikisYap().then(() => location.reload()));

  $("ozetAy").value = buAy();
  $("listeAy").value = buAy();
  $("iTarih").value = bugun();
  $("denemeBandi").classList.toggle("gizli", S.mod !== "deneme");
  if (S.mod === "deneme") $("cikisBtn").classList.add("gizli");

  S.baslat(async (kullanici) => {
    $("girisEkrani").classList.toggle("gizli", !!kullanici);
    $("uygulama").classList.toggle("gizli", !kullanici);
    if (!kullanici) return;
    $("kullaniciAd").textContent = kullanici.email || "";
    try {
      await S.hepsiniYukle();
      await ilkKurulum();
    } catch (err) {
      alert("Veriler yüklenemedi: " + err.message + "\n\nGüvenlik kurallarını (firestore.rules) yükledin mi?");
    }
    ciz();
  });
})();
