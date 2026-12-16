// ============================================================
//  VERİ KATMANI
//  Uygulama verileri iki yerden birinde tutabilir:
//   1) Firebase Firestore (gerçek mod, internetteki veritabanı)
//   2) localStorage (deneme modu, sadece bu tarayıcı)
//  Ekranlar hangisi olduğunu bilmez; hep aynı 4 fonksiyonu çağırır:
//  liste(), ekle(), guncelle(), sil().
// ============================================================

(function () {
  const KOLEKSIYONLAR = ["hesaplar", "kategoriler", "islemler"];

  function configDoluMu() {
    const c = window.FIREBASE_CONFIG || {};
    return !!c.apiKey && !String(c.apiKey).startsWith("BURAYA") &&
      !!c.projectId && !String(c.projectId).startsWith("BURAYA");
  }

  function yeniId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // ---------- Deneme modu (localStorage) ----------
  const DEMO_ANAHTAR = "gelirgider-deneme-v1";
  const demo = {
    oku() {
      try {
        return JSON.parse(localStorage.getItem(DEMO_ANAHTAR)) || {};
      } catch (e) {
        return {};
      }
    },
    yaz(veri) {
      localStorage.setItem(DEMO_ANAHTAR, JSON.stringify(veri));
    },
  };

  const Store = {
    mod: configDoluMu() ? "firebase" : "deneme",
    kullanici: null,
    db: null,
    auth: null,
    onbellek: { hesaplar: [], kategoriler: [], islemler: [] },

    // Firebase'i başlatır. Girişte/çıkışta geriCagir(kullanici) çalışır.
    baslat(geriCagir) {
      if (this.mod === "deneme") {
        this.kullanici = { uid: "deneme", email: "deneme modu" };
        geriCagir(this.kullanici);
        return;
      }
      if (typeof firebase === "undefined") {
        alert("Firebase kütüphanesi yüklenemedi. İnternet bağlantını kontrol et.");
        return;
      }
      firebase.initializeApp(window.FIREBASE_CONFIG);
      this.auth = firebase.auth();
      this.db = firebase.firestore();
      this.auth.onAuthStateChanged((k) => {
        if (k && window.IZINLI_EPOSTA && !String(window.IZINLI_EPOSTA).startsWith("BURAYA") &&
            k.email !== window.IZINLI_EPOSTA) {
          alert("Bu uygulamaya sadece sahibi girebilir.");
          this.auth.signOut();
          return;
        }
        this.kullanici = k || null;
        geriCagir(this.kullanici);
      });
    },

    girisYap() {
      const saglayici = new firebase.auth.GoogleAuthProvider();
      saglayici.setCustomParameters({ prompt: "select_account" });
      return this.auth.signInWithPopup(saglayici);
    },

    cikisYap() {
      if (this.mod === "deneme") return Promise.resolve();
      return this.auth.signOut();
    },

    // Her kullanıcının verisi kendi klasöründe: kullanicilar/{uid}/...
    _ref(kol) {
      return this.db.collection("kullanicilar").doc(this.kullanici.uid).collection(kol);
    },

    async hepsiniYukle() {
      if (this.mod === "deneme") {
        const veri = demo.oku();
        for (const k of KOLEKSIYONLAR) this.onbellek[k] = veri[k] || [];
        return;
      }
      for (const k of KOLEKSIYONLAR) {
        const snap = await this._ref(k).get();
        this.onbellek[k] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
    },

    liste(kol) {
      return this.onbellek[kol];
    },

    async ekle(kol, nesne) {
      const kayit = { ...nesne, olusturma: new Date().toISOString() };
      if (this.mod === "deneme") {
        kayit.id = yeniId();
        this.onbellek[kol].push(kayit);
        this._demoKaydet();
        return kayit;
      }
      const ref = await this._ref(kol).add(kayit);
      kayit.id = ref.id;
      this.onbellek[kol].push(kayit);
      return kayit;
    },

    async guncelle(kol, id, nesne) {
      const liste = this.onbellek[kol];
      const i = liste.findIndex((x) => x.id === id);
      if (i < 0) return;
      // "id" alanı belgenin adıdır, belgenin içine yazmıyoruz.
      const { id: _eski, ...yeni } = { ...liste[i], ...nesne };
      yeni.guncelleme = new Date().toISOString();
      if (this.mod !== "deneme") await this._ref(kol).doc(id).set(yeni);
      liste[i] = { id, ...yeni };
      if (this.mod === "deneme") this._demoKaydet();
    },

    async sil(kol, id) {
      if (this.mod !== "deneme") await this._ref(kol).doc(id).delete();
      this.onbellek[kol] = this.onbellek[kol].filter((x) => x.id !== id);
      if (this.mod === "deneme") this._demoKaydet();
    },

    _demoKaydet() {
      const veri = {};
      for (const k of KOLEKSIYONLAR) veri[k] = this.onbellek[k];
      demo.yaz(veri);
    },
  };

  window.Store = Store;
})();
