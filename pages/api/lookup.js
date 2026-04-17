export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { email } = req.body
  if (!email) return res.status(400).json({ error: 'Email required' })

  const domain = email.split('@')[1]
  if (!domain) return res.status(400).json({ error: 'Invalid email' })

  const prompt = `You are a business research expert. Find the current CEO (or founder/president if no CEO) of the company whose website domain is: ${domain}

The email of one of their employees is: ${email}

Search your knowledge and return ONLY a raw JSON object — no markdown, no explanation, no code fences. Example:
{"company_name":"Acme Inc","ceo_name":"Jane Doe","title":"CEO","confidence":"high"}

If you truly cannot find anything, return:
{"company_name":"${domain}","ceo_name":"Not found","title":"","confidence":"low"}`

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'https://ceo-finder.vercel.app',
        'X-Title': 'CEO Finder'
      },
      body: JSON.stringify({
        model: 'perplexity/sonar',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 200,
        temperature: 0.1
      })
    })

    const data = await response.json()

    if (!response.ok) {
      return res.status(500).json({ error: data.error?.message || 'OpenRouter error' })
    }

    const text = data.choices?.[0]?.message?.content || ''
    const clean = text.replace(/```json|```/g, '').trim()

    let parsed
    try {
      parsed = JSON.parse(clean)
    } catch {
      const jsonMatch = clean.match(/\{[\s\S]*\}/)
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {
        company_name: domain,
        ceo_name: 'Not found',
        title: '',
        confidence: 'low'
      }
    }

    return res.status(200).json(parsed)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Server error' })
  }
}
