export default async function handler(req, res) {

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" })
    return
  }

  const { messages } = req.body

  const API_KEY = process.env.DEEPSEEK_API_KEY

  res.setHeader("Content-Type", "text/event-stream")
  res.setHeader("Cache-Control", "no-cache")
  res.setHeader("Connection", "keep-alive")

  const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages,
      stream: true
    })
  })

  const decoder = new TextDecoder("utf-8")

  for await (const chunk of response.body) {

    const text = decoder.decode(chunk)
    const lines = text.split("\n")

    for (const line of lines) {

      if (!line.startsWith("data: ")) continue

      const data = line.replace("data: ", "")

      if (data === "[DONE]") {
        res.end()
        return
      }

      try {

        const json = JSON.parse(data)
        const content = json.choices?.[0]?.delta?.content

        if (content) {
          res.write(content)
        }

      } catch (err) {
        console.log("parse error", err)
      }

    }

  }

}