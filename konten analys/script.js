const STORAGE_KEY = "tiktok_dashboard_data";

let data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  statistik: { ...dataAwal.statistik },
  komentar: dataAwal.komentar.map((k) => ({ ...k })),
};

let performanceChart = null;
let sentimentChart = null;

// =====================================
// PENYIMPANAN DATA
// =====================================

function simpanData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// =====================================
// FORMAT ANGKA
// =====================================

function formatAngka(angka) {
  return Number(angka).toLocaleString("id-ID");
}

// =====================================
// ANIMASI ANGKA
// =====================================

function animasiAngka(elemen, angkaBaru) {
  const angkaLama = Number(elemen.textContent.replace(/\./g, "")) || 0;

  const durasi = 600;
  const mulai = performance.now();

  elemen.classList.remove("number-pop");
  void elemen.offsetWidth;
  elemen.classList.add("number-pop");

  function jalankan(waktu) {
    const progres = Math.min((waktu - mulai) / durasi, 1);
    const nilai = Math.floor(angkaLama + (angkaBaru - angkaLama) * progres);

    elemen.textContent = formatAngka(nilai);

    if (progres < 1) {
      requestAnimationFrame(jalankan);
    } else {
      elemen.textContent = formatAngka(angkaBaru);
    }
  }

  requestAnimationFrame(jalankan);
}

// =====================================
// MENAMPILKAN STATISTIK
// =====================================

function tampilkanStatistik(animasi = false) {
  const daftarStatistik = ["views", "likes", "comments", "shares", "favorites"];

  daftarStatistik.forEach((key) => {
    const elemen = document.getElementById(key);
    const nilai = Number(data.statistik[key]) || 0;

    if (animasi) {
      animasiAngka(elemen, nilai);
    } else {
      elemen.textContent = formatAngka(nilai);
    }
  });

  document.getElementById("inputViews").value = data.statistik.views;
  document.getElementById("inputLikes").value = data.statistik.likes;
  document.getElementById("inputComments").value = data.statistik.comments;
  document.getElementById("inputShares").value = data.statistik.shares;
  document.getElementById("inputFavorites").value = data.statistik.favorites;
}

// =====================================
// EDIT STATISTIK
// =====================================

const editStatistik = document.getElementById("editStatistik");

document.getElementById("btnEditStatistik").addEventListener("click", () => {
  editStatistik.style.display = "block";
  editStatistik.scrollIntoView({
    behavior: "smooth",
    block: "nearest",
  });
});

document.getElementById("btnTutupStatistik").addEventListener("click", () => {
  editStatistik.style.display = "none";
});

document
  .getElementById("formStatistik")
  .addEventListener("submit", function (e) {
    e.preventDefault();

    data.statistik = {
      views: Number(document.getElementById("inputViews").value),
      likes: Number(document.getElementById("inputLikes").value),
      comments: Number(document.getElementById("inputComments").value),
      shares: Number(document.getElementById("inputShares").value),
      favorites: Number(document.getElementById("inputFavorites").value),
    };

    simpanData();
    tampilkanStatistik(true);
    perbaruiGrafikPerforma();

    editStatistik.style.display = "none";
  });

// =====================================
// ANALISIS SENTIMEN
// =====================================

function tentukanSentimen(teks) {
  const positif = [
    "keren",
    "bagus",
    "mantap",
    "semangat",
    "suka",
    "menarik",
    "hebat",
    "cantik",
    "terbaik",
    "luar biasa",
    "nyaman",
    "informatif",
  ];

  const negatif = [
    "jelek",
    "buruk",
    "kurang",
    "kecewa",
    "membosankan",
    "tidak jelas",
    "susah",
    "sulit",
    "lambat",
    "membingungkan",
  ];

  const komentar = teks.toLowerCase();

  const adaPositif = positif.some((kata) => komentar.includes(kata));
  const adaNegatif = negatif.some((kata) => komentar.includes(kata));

  if (adaPositif && !adaNegatif) {
    return "Positif";
  }

  if (adaNegatif && !adaPositif) {
    return "Negatif";
  }

  return "Netral";
}

// =====================================
// MENAMPILKAN KOMENTAR
// =====================================

function tampilkanKomentar() {
  const tabel = document.getElementById("tabelKomentar");
  const emptyState = document.getElementById("emptyKomentar");

  tabel.innerHTML = "";

  document.getElementById("jumlahKomentar").textContent =
    `${data.komentar.length} Komentar`;

  if (data.komentar.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
  }

  data.komentar.forEach((komentar, index) => {
    const sentimen = tentukanSentimen(komentar.teks);
    const baris = document.createElement("tr");

    const nomor = document.createElement("td");
    nomor.textContent = index + 1;

    const isi = document.createElement("td");
    isi.textContent = komentar.teks;

    const kolomSentimen = document.createElement("td");
    const label = document.createElement("span");

    label.className = `sentiment-label ${sentimen.toLowerCase()}`;
    label.textContent = sentimen;
    kolomSentimen.appendChild(label);

    const aksi = document.createElement("td");
    const tombol = document.createElement("div");
    tombol.className = "action-buttons";

    const tombolEdit = document.createElement("button");
    tombolEdit.className = "btn-edit";
    tombolEdit.innerHTML = '<i class="fa-solid fa-pen"></i>';
    tombolEdit.title = "Edit komentar";
    tombolEdit.addEventListener("click", () => editKomentar(komentar.id));

    const tombolHapus = document.createElement("button");
    tombolHapus.className = "btn-delete";
    tombolHapus.innerHTML = '<i class="fa-solid fa-trash"></i>';
    tombolHapus.title = "Hapus komentar";
    tombolHapus.addEventListener("click", () => hapusKomentar(komentar.id));

    tombol.appendChild(tombolEdit);
    tombol.appendChild(tombolHapus);
    aksi.appendChild(tombol);

    baris.appendChild(nomor);
    baris.appendChild(isi);
    baris.appendChild(kolomSentimen);
    baris.appendChild(aksi);

    tabel.appendChild(baris);
  });

  perbaruiGrafikSentimen();
}

// =====================================
// TAMBAH KOMENTAR
// =====================================

document
  .getElementById("formKomentar")
  .addEventListener("submit", function (e) {
    e.preventDefault();

    const input = document.getElementById("inputKomentar");
    const teks = input.value.trim();

    if (teks === "") return;

    const idBaru = data.komentar.length
      ? Math.max(...data.komentar.map((k) => k.id)) + 1
      : 1;

    data.komentar.push({
      id: idBaru,
      teks: teks,
    });

    input.value = "";

    simpanData();
    tampilkanKomentar();
  });

// =====================================
// EDIT KOMENTAR
// =====================================

function editKomentar(id) {
  const komentar = data.komentar.find((k) => k.id === id);

  if (!komentar) return;

  const teksBaru = prompt("Edit komentar:", komentar.teks);

  if (teksBaru === null) return;

  if (teksBaru.trim() === "") {
    alert("Komentar tidak boleh kosong.");
    return;
  }

  komentar.teks = teksBaru.trim();

  simpanData();
  tampilkanKomentar();
}

// =====================================
// HAPUS KOMENTAR
// =====================================

function hapusKomentar(id) {
  const yakin = confirm("Yakin ingin menghapus komentar ini?");

  if (!yakin) return;

  data.komentar = data.komentar.filter((k) => k.id !== id);

  simpanData();
  tampilkanKomentar();
}

// =====================================
// GRAFIK PERFORMA - BATANG VERTIKAL
// =====================================

function buatGrafikPerforma() {
  const ctx = document.getElementById("performanceChart");

  performanceChart = new Chart(ctx, {
    type: "bar",

    data: {
      labels: ["Likes", "Comments", "Shares", "Favorites"],

      datasets: [
        {
          label: "Jumlah Interaksi",
          data: [
            data.statistik.likes,
            data.statistik.comments,
            data.statistik.shares,
            data.statistik.favorites,
          ],
          backgroundColor: ["#781d32", "#a64d63", "#c77b8d", "#dfb0bb"],
          borderRadius: 7,
          borderSkipped: false,
          maxBarThickness: 65,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },
      },

      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
          },
          grid: {
            color: "#f0ecee",
          },
        },

        x: {
          grid: {
            display: false,
          },
        },
      },
    },
  });
}

function perbaruiGrafikPerforma() {
  if (!performanceChart) return;

  performanceChart.data.datasets[0].data = [
    data.statistik.likes,
    data.statistik.comments,
    data.statistik.shares,
    data.statistik.favorites,
  ];

  performanceChart.update();
}

// =====================================
// GRAFIK SENTIMEN - DONAT
// =====================================

function hitungSentimen() {
  const hasil = {
    Positif: 0,
    Netral: 0,
    Negatif: 0,
  };

  data.komentar.forEach((komentar) => {
    const sentimen = tentukanSentimen(komentar.teks);
    hasil[sentimen]++;
  });

  return hasil;
}

function buatGrafikSentimen() {
  const ctx = document.getElementById("sentimentChart");
  const hasil = hitungSentimen();

  sentimentChart = new Chart(ctx, {
    type: "doughnut",

    data: {
      labels: ["Positif", "Netral", "Negatif"],

      datasets: [
        {
          data: [hasil.Positif, hasil.Netral, hasil.Negatif],

          backgroundColor: ["#5c9d79", "#e7b45d", "#c86d79"],

          borderWidth: 3,
          borderColor: "#ffffff",
          hoverOffset: 7,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",

      plugins: {
        legend: {
          display: false,
        },
      },
    },
  });

  tampilkanJumlahSentimen(hasil);
}

function perbaruiGrafikSentimen() {
  if (!sentimentChart) return;

  const hasil = hitungSentimen();

  sentimentChart.data.datasets[0].data = [
    hasil.Positif,
    hasil.Netral,
    hasil.Negatif,
  ];

  sentimentChart.update();

  tampilkanJumlahSentimen(hasil);
}

function tampilkanJumlahSentimen(hasil) {
  document.getElementById("jumlahPositif").textContent = hasil.Positif;
  document.getElementById("jumlahNetral").textContent = hasil.Netral;
  document.getElementById("jumlahNegatif").textContent = hasil.Negatif;
}

// =====================================
// VIDEO
// =====================================

const btnVideo = document.getElementById("btnVideo");
const btnTutupVideo = document.getElementById("btnTutupVideo");
const videoPlaceholder = document.getElementById("videoPlaceholder");
const videoContainer = document.getElementById("videoContainer");
const previewVideo = document.getElementById("previewVideo");

btnVideo.addEventListener("click", function () {
  videoPlaceholder.style.display = "none";
  videoContainer.style.display = "block";

  previewVideo.play().catch(() => {
    // Jika pemutaran otomatis terhalang,
    // pengguna dapat menekan tombol Play pada video.
  });
});

btnTutupVideo.addEventListener("click", function () {
  previewVideo.pause();
  previewVideo.currentTime = 0;

  videoContainer.style.display = "none";
  videoPlaceholder.style.display = "flex";
});

// =====================================
// RESET DATA
// =====================================

document.getElementById("btnReset").addEventListener("click", function () {
  const yakin = confirm("Yakin ingin mengembalikan semua data ke data awal?");

  if (!yakin) return;

  data = {
    statistik: { ...dataAwal.statistik },
    komentar: dataAwal.komentar.map((k) => ({ ...k })),
  };

  simpanData();

  tampilkanStatistik(true);
  tampilkanKomentar();
  perbaruiGrafikPerforma();

  editStatistik.style.display = "none";
});

// =====================================
// JALANKAN SAAT HALAMAN DIBUKA
// =====================================

tampilkanStatistik(true);
tampilkanKomentar();
buatGrafikPerforma();
buatGrafikSentimen();
