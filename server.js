require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JSONBIN_KEY = process.env.JSONBIN_KEY;
const JSONBIN_BIN_ID = process.env.JSONBIN_BIN_ID;

if (!JSONBIN_KEY || !JSONBIN_BIN_ID) {
    console.warn('Peringatan: JSONBIN_KEY atau JSONBIN_BIN_ID belum diatur di environment. Proxy tidak akan bekerja dengan benar.');
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.get('/api/reports', async (req, res) => {
    if (!JSONBIN_KEY || !JSONBIN_BIN_ID) {
        return res.status(500).json({ error: 'JSONBin configuration tidak lengkap.' });
    }

    try {
        const response = await axios.get(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`, {
            headers: {
                'X-Master-Key': JSONBIN_KEY
            }
        });

        const record = response.data?.record;
        return res.json(Array.isArray(record) ? record : []);
    } catch (error) {
        console.error('JSONBin read error:', error.message || error);
        return res.status(500).json({ error: 'Gagal mengambil data dari JSONBin.' });
    }
});

app.put('/api/reports', async (req, res) => {
    if (!JSONBIN_KEY || !JSONBIN_BIN_ID) {
        return res.status(500).json({ error: 'JSONBin configuration tidak lengkap.' });
    }

    try {
        await axios.put(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'X-Master-Key': JSONBIN_KEY
            }
        });

        return res.json({ ok: true });
    } catch (error) {
        console.error('JSONBin write error:', error.message || error);
        return res.status(500).json({ error: 'Gagal menyimpan data ke JSONBin.' });
    }
});

app.listen(PORT, () => {
    console.log(`Proxy server berjalan pada http://localhost:${PORT}`);
});
