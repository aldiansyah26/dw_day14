// Import modul yang dibutuhkan
import express from 'express';
import { engine } from 'express-handlebars';
import bodyParser from 'body-parser';
import pg from 'pg'; // Import library PostgreSQL
import path from 'path'; // Import modul path
import { fileURLToPath } from 'url'; // Untuk __dirname di ES Modules
import { dirname } from 'path'; // Untuk __dirname di ES Modules
import multer from 'multer'; // Import library Multer

// Tentukan __dirname secara manual untuk ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Inisialisasi aplikasi Express
const app = express();
const port = 3000;

// Konfigurasi koneksi database PostgreSQL
// Sesuaikan dengan kredensial database Anda
const dbConfig = {
    user: 'postgres', // Ganti dengan username database Anda
    host: 'localhost',    // Ganti jika database Anda di host lain
    database: 'final_task', // Ganti dengan nama database Anda
    password: '12345', // Ganti dengan password database Anda
    port: 5432,           // Port default PostgreSQL
};

const pool = new pg.Pool(dbConfig); // Buat pool koneksi untuk efisiensi

// Fungsi untuk menginisialisasi database (membuat tabel jika belum ada)
async function initializeDatabase() {
    try {
        const client = await pool.connect();
        await client.query(`
            CREATE TABLE IF NOT EXISTS projects (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                start_date DATE NOT NULL,
                end_date DATE NOT NULL,
                description TEXT,
                tech1 BOOLEAN DEFAULT FALSE,
                tech2 BOOLEAN DEFAULT FALSE,
                tech3 BOOLEAN DEFAULT FALSE,
                tech4 BOOLEAN DEFAULT FALSE,
                image TEXT -- Menyimpan gambar dalam format Base64
            );
        `);
        console.log('Tabel "projects" berhasil dibuat atau sudah ada.');
        client.release(); // Lepaskan klien kembali ke pool
    } catch (err) {
        console.error('Error saat menginisialisasi database:', err);
    }
}

// Panggil fungsi inisialisasi database saat aplikasi dimulai
initializeDatabase();

// Konfigurasi Handlebars sebagai view engine
app.engine('hbs', engine({
    extname: '.hbs', // Ekstensi file template
    defaultLayout: 'main', // Layout default yang akan digunakan
    layoutsDir: path.join(__dirname, 'views', 'layouts') // Direktori untuk layout
}));
app.set('view engine', 'hbs'); // Atur Handlebars sebagai view engine
app.set('views', path.join(__dirname, 'views')); // Atur direktori untuk file views

// Middleware untuk menyajikan file statis (CSS, JS, gambar) dari folder 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Middleware untuk mengurai body dari request HTTP
// Penting: body-parser.urlencoded dan body-parser.json TIDAK menangani multipart/form-data.
// Kita akan menggunakan Multer untuk itu pada rute POST tertentu.
// Batas dinaikkan untuk mengakomodasi gambar Base64 yang sangat besar.
app.use(bodyParser.urlencoded({ extended: true, limit: '100mb' }));
app.use(bodyParser.json({ limit: '100mb' }));

// Konfigurasi Multer: kita tidak perlu menyimpan file ke disk, hanya mengurai body.
// Batas ukuran file juga dinaikkan di sini.
const upload = multer({ limits: { fileSize: 100 * 1024 * 1024 } }); // 100 MB

// --- ROUTES ---

// Rute untuk halaman utama (daftar proyek dan form tambah proyek)
app.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM projects ORDER BY id DESC');
        // Pastikan properti 'image' adalah string kosong jika null dari database
        const projects = result.rows.map(project => ({
            ...project,
            image: project.image || '' // Jika project.image null, gunakan string kosong
        }));
        res.render('index', { projects: projects });
    } catch (err) {
        console.error('Error saat mengambil proyek:', err);
        res.status(500).send('Error saat mengambil proyek.');
    }
});

// Rute untuk menangani penambahan proyek baru
// Gunakan upload.any() untuk mengurai semua field teks dari multipart/form-data
app.post('/project', upload.any(), async (req, res) => {
    const { name, startDate, endDate, description, tech1, tech2, tech3, tech4, image } = req.body;

    console.log('\n--- Backend (Add Project) ---');
    console.log('Menerima req.body:', req.body); // Log seluruh body
    console.log('Nilai image dari req.body:', image ? image.substring(0, 50) + '...' : 'Kosong');
    console.log('Ukuran image (karakter):', image ? image.length : 0);

    try {
        await pool.query(
            `INSERT INTO projects (name, start_date, end_date, description, tech1, tech2, tech3, tech4, image)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
                name,
                startDate,
                endDate,
                description,
                tech1 === 'on' ? true : false,
                tech2 === 'on' ? true : false,
                tech3 === 'on' ? true : false,
                tech4 === 'on' ? true : false,
                image // Ini adalah string Base64
            ]
        );
        console.log('Proyek berhasil ditambahkan ke database.');
        res.redirect('/'); // Redirect kembali ke halaman utama
    } catch (err) {
        console.error('Error saat menambahkan proyek ke database:', err.message); // Log pesan error spesifik
        console.error('SQL State:', err.code); // Log kode error SQL
        res.status(500).send('Error saat menambahkan proyek.');
    }
});

// Rute untuk menampilkan detail proyek
app.get('/project/:id', async (req, res) => {
    const projectId = parseInt(req.params.id); // Ambil ID dari URL
    try {
        const result = await pool.query('SELECT * FROM projects WHERE id = $1', [projectId]);
        const project = result.rows[0]; // Ambil baris pertama (proyek yang ditemukan)

        if (project) {
            project.image = project.image || ''; // Jika project.image null, gunakan string kosong
            res.render('detail', { project: project });
        } else {
            // Jika proyek tidak ditemukan, kirim status 404
            res.status(404).send('Project not found');
        }
    } catch (err) {
        console.error('Error saat mengambil detail proyek:', err);
        res.status(500).send('Error saat mengambil detail proyek.');
    }
});

// Rute untuk menampilkan form edit proyek
app.get('/project/edit/:id', async (req, res) => {
    const projectId = parseInt(req.params.id);
    try {
        const result = await pool.query('SELECT * FROM projects WHERE id = $1', [projectId]);
        const project = result.rows[0];

        if (project) {
            project.image = project.image || ''; // Jika project.image null, gunakan string kosong
            res.render('edit', { project: project });
        } else {
            res.status(404).send('Project not found for editing');
        }
    } catch (err) {
        console.error('Error saat mengambil proyek untuk diedit:', err);
        res.status(500).send('Error saat mengambil proyek untuk diedit.');
    }
});

// Rute untuk menangani update proyek
// Gunakan upload.any() untuk mengurai semua field teks dari multipart/form-data
app.post('/project/update/:id', upload.any(), async (req, res) => {
    const projectId = parseInt(req.params.id);
    const { name, startDate, endDate, description, tech1, tech2, tech3, tech4, image } = req.body;

    console.log('\n--- Backend (Update Project) ---');
    console.log('Menerima req.body:', req.body); // Log seluruh body
    console.log('Nilai image dari req.body:', image ? image.substring(0, 50) + '...' : 'Kosong');
    console.log('Ukuran image (karakter):', image ? image.length : 0);

    try {
        // Perbarui data proyek di database
        await pool.query(
            `UPDATE projects
             SET name = $1, start_date = $2, end_date = $3, description = $4,
                 tech1 = $5, tech2 = $6, tech3 = $7, tech4 = $8, image = $9
             WHERE id = $10`,
            [
                name,
                startDate,
                endDate,
                description,
                tech1 === 'on' ? true : false,
                tech2 === 'on' ? true : false,
                tech3 === 'on' ? true : false,
                tech4 === 'on' ? true : false,
                image, // Gambar baru atau gambar lama (jika tidak diubah)
                projectId
            ]
        );
        console.log('Proyek berhasil diperbarui di database.');
        res.redirect('/'); // Redirect kembali ke halaman utama
    } catch (err) {
        console.error('Error saat memperbarui proyek di database:', err.message); // Log pesan error spesifik
        console.error('SQL State:', err.code); // Log kode error SQL
        res.status(500).send('Error saat memperbarui proyek.');
    }
});

// Rute untuk menangani penghapusan proyek
app.post('/project/delete/:id', async (req, res) => {
    const projectId = parseInt(req.params.id);
    try {
        const result = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id', [projectId]);
        if (result.rowCount > 0) {
            res.redirect('/'); // Redirect kembali ke halaman utama jika berhasil dihapus
        } else {
            res.status(404).send('Project not found for deletion');
        }
    } catch (err) {
        console.error('Error saat menghapus proyek:', err);
        res.status(500).send('Error saat menghapus proyek.');
    }
});

// Mulai server
app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
});