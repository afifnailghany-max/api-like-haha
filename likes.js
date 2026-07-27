// ============================================================
// FREE FIRE LIKES API - ANTI ERROR VERSION
// ============================================================

const axios = require('axios');

// ============================================================
// HANDLER UTAMA - PASTI RESPON
// ============================================================
module.exports = async (req, res) => {
    // --- CORS ---
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // --- OPTIONS ---
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // --- DEBUG: KALAU GET, TAMPILKAN STATUS ---
    if (req.method === 'GET') {
        return res.status(200).json({
            status: 'online',
            message: 'API aktif. Gunakan POST dengan body { "uid": "1234567890" }',
            timestamp: new Date().toISOString(),
            endpoints: {
                post: '/api/likes',
                example: 'curl -X POST https://api-likev1.vercel.app/api/likes -H "Content-Type: application/json" -d \'{"uid":"1234567890"}\''
            }
        });
    }

    // --- HANYA POST ---
    if (req.method !== 'POST') {
        return res.status(405).json({
            success: false,
            message: 'Method not allowed. Gunakan POST.'
        });
    }

    // --- AMBIL UID ---
    const { uid } = req.body;

    // --- VALIDASI ---
    if (!uid) {
        return res.status(400).json({
            success: false,
            message: 'UID wajib diisi.',
            example: { uid: '1234567890' }
        });
    }

    if (!/^\d{5,15}$/.test(uid)) {
        return res.status(400).json({
            success: false,
            message: 'UID tidak valid. Harus 5-15 digit angka.'
        });
    }

    // --- EKSEKUSI CLAIM LIKES ---
    try {
        // 1. Ambil cookie & nonce dari halaman utama
        const mainPage = await axios.get(
            'https://freefireinfo.in/claim-100-free-fire-likes-via-uid-for-free/',
            {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
                },
                timeout: 15000
            }
        );

        const cookies = mainPage.headers['set-cookie'] || [];
        const cookieString = cookies.map(c => c.split(';')[0]).join('; ');

        // 2. Ambil nonce
        let wpNonce = '';
        const nonceMatch = mainPage.data.match(/name="_wpnonce" value="([^"]+)"/);
        if (nonceMatch) wpNonce = nonceMatch[1];

        // 3. Ambil region otomatis
        let region = 'auto';
        const regionMatch = mainPage.data.match(/id="region" value="([^"]+)"/);
        if (regionMatch) region = regionMatch[1];

        // 4. Kirim request like
        const formData = new URLSearchParams();
        formData.append('action', 'claim_free_fire_likes');
        formData.append('uid', uid);
        if (wpNonce) formData.append('_wpnonce', wpNonce);
        formData.append('region', region);

        const likeResponse = await axios.post(
            'https://freefireinfo.in/wp-admin/admin-ajax.php',
            formData.toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookieString,
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                    'Referer': 'https://freefireinfo.in/claim-100-free-fire-likes-via-uid-for-free/',
                    'Origin': 'https://freefireinfo.in'
                },
                timeout: 20000
            }
        );

        const result = likeResponse.data;

        // 5. Kirim respon sukses
        if (result && result.success) {
            return res.status(200).json({
                success: true,
                message: `Likes berhasil dikirim ke UID ${uid}`,
                data: result.data || null,
                raw: result
            });
        } else {
            // 6. Gagal karena quota dll
            let errorMsg = result?.message || 'Gagal mengirim likes.';
            if (result?.data?.reason) errorMsg = result.data.reason;

            return res.status(400).json({
                success: false,
                message: errorMsg,
                raw: result
            });
        }

    } catch (error) {
        // --- ERROR HANDLING SUPER AMAN ---
        let errorMessage = 'Terjadi kesalahan internal.';

        if (error.response) {
            // Server asli merespon error
            errorMessage = `Server asli error: ${error.response.status}`;
            if (error.response.data) {
                errorMessage += ` - ${JSON.stringify(error.response.data)}`;
            }
        } else if (error.request) {
            // Tidak ada respon dari server asli
            errorMessage = 'Tidak ada respon dari server freefireinfo.in. Coba lagi.';
        } else {
            // Error lain
            errorMessage = error.message;
        }

        return res.status(500).json({
            success: false,
            message: errorMessage,
            uid: uid,
            timestamp: new Date().toISOString()
        });
    }
};