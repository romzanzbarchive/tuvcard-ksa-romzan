
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'GET') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return res.status(500).json({
        error: 'Database configuration missing'
      });
    }

    const cardNumber = String(req.query.card || '').trim();

    if (!cardNumber) {
      return res.status(400).json({
        error: 'Card number is required'
      });
    }

    const endpoint = new URL(
      '/rest/v1/cards',
      supabaseUrl
    );

    endpoint.searchParams.set('select', [
      'card_number',
      'holder_name',
      'course_name',
      'company_name',
      'issue_date',
      'expiry_date',
      'status',
      'approval_reference',
      'photo_url'
    ].join(','));

    endpoint.searchParams.set(
      'card_number',
      `eq.${cardNumber}`
    );

    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`
      }
    });

    if (!response.ok) {
      console.error(
        'Supabase verification error:',
        await response.text()
      );

      return res.status(500).json({
        error: 'Verification service unavailable'
      });
    }

    const records = await response.json();

    if (!records.length) {
      return res.status(404).json({
        found: false,
        status: 'NOT_FOUND',
        message: 'Card not found in the verification database'
      });
    }

    const card = records[0];

    const today = new Date().toISOString().slice(0, 10);
    const expiry = card.expiry_date;

    let verificationStatus;

    if (card.status === 'revoked') {
      verificationStatus = 'REVOKED';
    } else if (expiry && expiry < today) {
      verificationStatus = 'EXPIRED';
    } else if (card.status === 'approved') {
      verificationStatus = 'VALID';
    } else {
      verificationStatus = 'PENDING';
    }

    return res.status(200).json({
      found: true,
      status: verificationStatus,
      message: {
        VALID: 'Card Verified Successfully',
        EXPIRED: 'Card has expired',
        REVOKED: 'Card has been revoked',
        PENDING: 'Card is not yet approved'
      }[verificationStatus],
      card
    });

  } catch (error) {
    console.error('Verify API error:', error);

    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}
