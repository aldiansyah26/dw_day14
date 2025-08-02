// Fungsi untuk menghitung durasi proyek
function countDuration(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start) || isNaN(end)) {
        return "Tanggal tidak valid";
    }
    if (end < start) {
        return "Tanggal akhir harus setelah tanggal mulai";
    }
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    // Koreksi jika hari negatif
    if (days < 0) {
        months--;
        const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0); // hari terakhir bulan sebelumnya
        days += prevMonth.getDate();
    }

    // Koreksi jika bulan negatif
    if (months < 0) {
        years--;
        months += 12;
    }

    const parts = [];
    if (years > 0) parts.push(`${years} tahun`);
    if (months > 0) parts.push(`${months} bulan`);
    if (days > 0) parts.push(`${days} hari`);
    if (parts.length === 0) return "0 hari"; // jika sama

    return parts.join(" ");
}

// Fungsi untuk mengkonversi file gambar ke Base64
function objectUrlToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = function (event) {
            resolve(event.target.result); // hasil base64
        };

        reader.onerror = function (error) {
            reject(error);
        };

        reader.readAsDataURL(file); // hasilnya base64 dengan prefix mime-type
    });
}

// Fungsi untuk menangani submit form (misalnya untuk halaman Add Project)
document.addEventListener('DOMContentLoaded', () => {
    const addForm = document.getElementById('addProjectForm');
    const imageInput = document.getElementById('image');
    const hiddenImageInput = document.getElementById('hiddenImage');

    if (addForm && imageInput && hiddenImageInput) {
        addForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // <--- PENTING: Mencegah submit default

            // Jika ada file gambar, konversi ke base64 sebelum submit
            if (imageInput.files.length > 0) {
                const base64Image = await objectUrlToBase64(imageInput.files[0]);
                hiddenImageInput.value = base64Image;
                console.log('Frontend (Add): Gambar Base64 disiapkan di hidden input. Ukuran:', base64Image.length);
                console.log('Frontend (Add): Awal Base64:', base64Image.substring(0, 50) + '...');
            } else {
                hiddenImageInput.value = ''; // Pastikan kosong jika tidak ada gambar
                console.log('Frontend (Add): Tidak ada gambar dipilih, hidden input kosong.');
            }

            // Log FormData sebelum submit
            const formData = new FormData(addForm);
            console.log('Frontend (Add): FormData sebelum submit:');
            for (let [key, value] of formData.entries()) {
                if (key === 'image' && typeof value === 'string' && value.length > 100) {
                    console.log(`  ${key}: ${value.substring(0, 50)}... (ukuran: ${value.length})`);
                } else {
                    console.log(`  ${key}: ${value}`);
                }
            }
            
            // Lanjutkan submit form secara manual setelah hidden input diperbarui
            addForm.submit();
        });
    }

    const editForm = document.getElementById('editProjectForm');
    const imageEditInput = document.getElementById('imageEdit');
    const hiddenImageEditInput = document.getElementById('hiddenImageEdit');
    const thumbnailEdit = document.querySelector('.thumbnailEdit');
    const thumbnailEditImage = document.querySelector('.thumbnailEditImage');
    const removeThumbnailEdit = document.querySelector('.removeThumbnailEdit');

    // Pastikan semua elemen ada sebelum mencoba mengaksesnya
    if (editForm && imageEditInput && hiddenImageEditInput && thumbnailEdit && thumbnailEditImage && removeThumbnailEdit) {
        // Logika untuk menampilkan/menyembunyikan thumbnail saat edit
        const currentBase64Image = hiddenImageEditInput.value;

        if (currentBase64Image && currentBase64Image !== 'null' && currentBase64Image !== '') {
            thumbnailEdit.classList.remove('d-none'); // Tampilkan thumbnail container
            imageEditInput.classList.add('d-none');   // Sembunyikan input file
            thumbnailEditImage.style.backgroundImage = `url('${currentBase64Image}')`;
            console.log('Frontend (Edit): Thumbnail ditampilkan dari hidden input. Ukuran:', currentBase64Image.length);
        } else {
            thumbnailEdit.classList.add('d-none');    // Sembunyikan thumbnail container
            imageEditInput.classList.remove('d-none'); // Tampilkan input file
            console.log('Frontend (Edit): Tidak ada gambar di hidden input, thumbnail disembunyikan.');
        }

        removeThumbnailEdit.addEventListener('click', () => {
            if (confirm("Yakin ingin menghapus gambar?")) {
                hiddenImageEditInput.value = ''; // Kosongkan nilai gambar di hidden input
                thumbnailEdit.classList.add('d-none'); // Sembunyikan thumbnail
                imageEditInput.classList.remove('d-none'); // Tampilkan input file
                imageEditInput.value = ''; // Kosongkan input file (penting jika user memilih file lalu menghapusnya)
                console.log('Frontend (Edit): Gambar dihapus, hidden input kosong.');
            }
        });

        editForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // <--- PENTING: Mencegah submit default

            // Jika ada file baru yang dipilih di input file
            if (imageEditInput.files.length > 0) {
                const base64Image = await objectUrlToBase64(imageEditInput.files[0]);
                hiddenImageEditInput.value = base64Image;
                console.log('Frontend (Edit): Gambar baru Base64 disiapkan di hidden input. Ukuran:', base64Image.length);
                console.log('Frontend (Edit): Awal Base64 baru:', base64Image.substring(0, 50) + '...');
            } else {
                console.log('Frontend (Edit): Tidak ada gambar baru dipilih. Nilai hidden input tetap:', hiddenImageEditInput.value.substring(0, 50) + '...');
            }

            // Log FormData sebelum submit
            const formData = new FormData(editForm);
            console.log('Frontend (Edit): FormData sebelum submit:');
            for (let [key, value] of formData.entries()) {
                if (key === 'image' && typeof value === 'string' && value.length > 100) {
                    console.log(`  ${key}: ${value.substring(0, 50)}... (ukuran: ${value.length})`);
                } else {
                    console.log(`  ${key}: ${value}`);
                }
            }
            
            // Lanjutkan submit form secara manual setelah hidden input diperbarui
            editForm.submit();
        });
    }

    // Fungsi untuk mengkonfirmasi penghapusan
    document.querySelectorAll('.delete-form').forEach(form => {
        form.addEventListener('submit', function(event) {
            if (!confirm('Yakin ingin menghapus proyek ini?')) {
                event.preventDefault(); // Batalkan submit jika tidak dikonfirmasi
            }
        });
    });
});

// Buat fungsi ini tersedia secara global jika Anda ingin memanggilnya dari HBS
window.countDuration = countDuration;