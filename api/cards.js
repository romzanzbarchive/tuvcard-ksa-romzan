
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  try {
    const adminKey = process.env.CARD_ADMIN_API_KEY;
    const suppliedKey = req.headers['x-admin-key'];

    if (!adminKey || suppliedKey !== adminKey) {
      return res.status(401).json({
        error: 'Unauthorized: Invalid admin key'
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return res.status(500).json({
        error: 'Supabase environment variables are missing'
      });
    }

    const card = req.body || {};

    const cardNumber = String(card.card_number || '').trim();

    if (!cardNumber) {
      return res.status(400).json({
        error: 'Card number is required'
      });
    }

    const allowedStatuses = [
      'draft',
      'pending',
      'approved',
      'revoked'
    ];

    const status = String(card.status || 'draft').toLowerCase();

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid card status'
      });
    }

    const record = {
      card_number: cardNumber,
      holder_name: String(card.holder_name || ''),
      course_name: String(card.course_name || ''),
      company_name: String(card.company_name || ''),
      issue_date: card.issue_date || null,
      expiry_date: card.expiry_date || null,
      status,
      approval_reference: card.approval_reference || null,
      photo_url: card.photo_url || null,
      updated_at: new Date().toISOString()
    };

    const endpoint =
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/cards?on_conflict=card_number`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Prefer': 'resolution=merge-duplicates,return=representation'
      },
      body: JSON.stringify(record)
    });

    if (!response.ok) {
      const errorText = await response.text();

      console.error('Supabase save error:', errorText);

      return res.status(500).json({
        error: 'Could not save card to database'
      });
    }

    const saved = await response.json();

    const protocol =
      req.headers['x-forwarded-proto'] || 'https';

    const host = req.headers['x-forwarded-host'] ||
      req.headers.host;

    const verificationUrl =
      `${protocol}://${host}/verify.html?card=${encodeURIComponent(cardNumber)}`;

    return res.status(200).json({
      success: true,
      message: 'Card saved successfully',
      verification_url: verificationUrl,
      card: saved[0] || record
    });

  } catch (error) {
    console.error('Cards API error:', error);

    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}
