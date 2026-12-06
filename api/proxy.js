const ALLOWED_APIS = new Set([
  'getViewHtml',
  'apiBoot',
  'apiSetupDatabase',
  'apiSimpanSpreadsheet',
  'apiDaftar',
  'apiGabung',
  'apiMasuk',
  'apiKeluar',
  'apiProfil',
  'apiUpdateProfil',
  'apiUpdateKeluarga',
  'apiGantiPassword',
  'apiBootstrap',
  'apiList',
  'apiSimpan',
  'apiHapus',
  'apiDashboard',
  'apiDanaDarurat',
  'apiLaporan',
  'apiExportExcel',
  'apiSimulasiCicilan',
  'apiStatusAi',
  'apiSimpanGeminiKey',
  'apiAiChat',
  'apiAiScan',
  'apiConversationCards',
]);

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Metode tidak didukung.' });
  }

  const endpoint = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_PROXY_SECRET;
  if (!endpoint || !secret) {
    return res.status(500).json({
      success: false,
      error: 'Konfigurasi backend belum lengkap di Environment Variables Vercel.',
    });
  }

  let target;
  try {
    target = new URL(endpoint);
  } catch (err) {
    return res.status(500).json({ success: false, error: 'APPS_SCRIPT_URL tidak valid.' });
  }
  if (
    target.protocol !== 'https:' ||
    target.hostname !== 'script.google.com' ||
    !/^\/macros\/s\/[^/]+\/(exec|dev)$/.test(target.pathname)
  ) {
    return res.status(500).json({ success: false, error: 'APPS_SCRIPT_URL harus berupa URL Web App Apps Script.' });
  }

  const request = typeof req.body === 'string' ? parseBody(req.body) : req.body;
  if (!request || !ALLOWED_APIS.has(request.name) || !Array.isArray(request.args)) {
    return res.status(400).json({ success: false, error: 'Permintaan API tidak valid.' });
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: request.name,
        args: request.args,
        secret,
      }),
      redirect: 'follow',
    });
    const result = await upstream.json();
    if (!upstream.ok || !result || result.success !== true) {
      return res.status(400).json({
        success: false,
        error: (result && result.error) || 'Apps Script gagal memproses permintaan.',
      });
    }
    return res.status(200).json(result);
  } catch (err) {
    return res.status(502).json({
      success: false,
      error: 'Tidak dapat menghubungi Apps Script. Periksa deployment Web App dan URL-nya.',
    });
  }
};

function parseBody(body) {
  try {
    return JSON.parse(body);
  } catch (err) {
    return null;
  }
}

module.exports.config = {
  api: {
    bodyParser: {
      sizeLimit: '4mb',
    },
  },
};
