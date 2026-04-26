import * as FileSystem from 'expo-file-system';
import { GEMINI_API_KEY, GEMINI_MODEL } from './config';
import { BillData, BillItem } from './types';

const PROMPT = `You are analyzing a restaurant bill or receipt photo.
Extract every line item. For each item return the unit price (price of ONE item) and the quantity ordered.
Return ONLY a valid JSON object with exactly this structure (no markdown, no explanation):
{
  "restaurantName": "string (business name or 'Unknown')",
  "date": "string (date shown on receipt, or today's date)",
  "items": [{"name": "string", "unitPrice": number, "quantity": number}],
  "subtotal": number,
  "tax": number,
  "total": number
}
Rules:
- unitPrice is the price of a single unit (e.g. if receipt shows "Ramen x2 = 30.00" → unitPrice: 15.00, quantity: 2)
- If quantity is not visible, default to 1
- All numbers are plain decimals without currency symbols (e.g. 14.50 not "$14.50")`;

export async function analyzeBillImage(imageUri: string): Promise<BillData> {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const ext = imageUri.split('.').pop()?.toLowerCase() ?? 'jpeg';
  const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';

  const body = {
    contents: [{
      parts: [
        { inline_data: { mime_type: mimeType, data: base64 } },
        { text: PROMPT },
      ],
    }],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 1024,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  const jsonStr = text.replace(/```(?:json)?\n?/g, '').trim();
  const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not find JSON in Gemini response');

  const parsed = JSON.parse(jsonMatch[0]);

  const items: BillItem[] = (parsed.items ?? []).map(
    (it: { name: string; unitPrice?: number; price?: number; quantity?: number }, i: number) => {
      const unitPrice = Number(it.unitPrice ?? it.price) || 0;
      const quantity  = Math.max(1, Math.round(Number(it.quantity) || 1));
      return {
        id: `item-${i}`,
        name: it.name ?? 'Unknown item',
        price: unitPrice,
        quantity,
        assignedTo: [],
        shared: false,
      };
    }
  );

  const subtotal = Number(parsed.subtotal) || items.reduce((s, it) => s + it.price * it.quantity, 0);
  const tax      = Number(parsed.tax) || 0;
  const total    = Number(parsed.total) || subtotal + tax;

  return {
    restaurantName:  parsed.restaurantName ?? 'Receipt',
    date:            parsed.date ?? new Date().toLocaleDateString(),
    items,
    subtotal,
    tax,
    total,
    discountPercent: 0,
  };
}
