const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'

const FREE_MODELS = {
  chat: [
    { id: 'microsoft/phi-3-mini-4k-instruct:free', name: 'Phi-3 Mini (Microsoft)' },
    { id: 'meta-llama/llama-3.2-3b-instruct:free', name: 'Llama 3.2 3B (Meta)' },
    { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B' },
    { id: 'google/gemma-2-2b-it:free', name: 'Gemma 2 2B (Google)' },
    { id: 'qwen/qwen2-1.5b-instruct:free', name: 'Qwen 2 1.5B' }
  ],
  image: [
    { id: 'stabilityai/stable-diffusion-xl-base-1.0:free', name: 'Stable Diffusion XL' },
    { id: 'lykon/dreamshaper-xl-1-0:free', name: 'Dreamshaper XL' }
  ],
  video: [
  ]
}

export async function onRequestGet(context) {
  return new Response(JSON.stringify(FREE_MODELS), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestPost(context) {
  const { request } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

  try {
    const body = await request.json()
    const { action, model, prompt, messages, apiKey } = body

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'OpenRouter API anahtarı gerekli' }), { status: 400, headers })
    }

    if (action === 'chat') {
      if (!messages || !messages.length) {
        return new Response(JSON.stringify({ error: 'Mesaj gerekli' }), { status: 400, headers })
      }

      const modelId = model || 'microsoft/phi-3-mini-4k-instruct:free'

      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://ai-app-platform.pages.dev',
          'X-Title': 'AI App Platform'
        },
        body: JSON.stringify({
          model: modelId,
          messages: messages
        })
      })

      if (!response.ok) {
        const errText = await response.text()
        return new Response(JSON.stringify({ error: `API hatası: ${response.status} - ${errText}` }), { status: response.status, headers })
      }

      const data = await response.json()
      return new Response(JSON.stringify({ success: true, result: data.choices?.[0]?.message?.content || 'Yanıt alınamadı' }), { headers })
    }

    if (action === 'image') {
      const modelId = model || 'stabilityai/stable-diffusion-xl-base-1.0:free'

      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://ai-app-platform.pages.dev',
          'X-Title': 'AI App Platform'
        },
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: 'user', content: prompt }
          ]
        })
      })

      if (!response.ok) {
        const errText = await response.text()
        return new Response(JSON.stringify({ error: `API hatası: ${response.status} - ${errText}` }), { status: response.status, headers })
      }

      const data = await response.json()
      const text = data.choices?.[0]?.message?.content || ''

      const imageMatch = text.match(/https?:\/\/[^\s]+(?:png|jpg|jpeg|gif|webp)/i) ||
                        text.match(/!\[.*?\]\((.*?)\)/) ||
                        text.match(/\((https?:\/\/[^\s]+)\)/)

      if (imageMatch) {
        return new Response(JSON.stringify({ success: true, imageUrl: imageMatch[1] || imageMatch[0] }), { headers })
      }

      return new Response(JSON.stringify({ success: true, imageUrl: null, description: text }), { headers })
    }

    if (action === 'video') {
      return new Response(JSON.stringify({
        success: false,
        error: 'Video oluşturma şu an için yalnızca metin açıklaması olarak destekleniyor.',
        note: 'OpenRouter üzerinden ücretsiz video modeli bulunmamaktadır.'
      }), { headers })
    }

    return new Response(JSON.stringify({ error: 'Geçersiz action' }), { status: 400, headers })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'İstek başarısız: ' + e.message }), { status: 500, headers })
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  })
}
