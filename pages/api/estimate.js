import { compare } from '../../fit.mjs';

export default function estimate(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST.' });
  }
  try {
    return res.status(200).json({ results: compare(req.body) });
  } catch (error) {
    if (error instanceof RangeError || error instanceof TypeError) {
      return res.status(400).json({ error: error.message });
    }
    throw error;
  }
}

export const config = { api: { bodyParser: { sizeLimit: '4kb' } } };
