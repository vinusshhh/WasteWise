const { rankItems, readWasteGuide } = require("./_lib/wasteSearch");

const SYSTEM_PROMPT = `
You are a waste disposal assistant for a cleanliness-focused website.
Return disposal guidance for a user-entered waste item in JSON.
Prefer practical, safety-aware advice aligned with Reduce, Reuse, Recycle.
Keep guidance generic and clearly caution when disposal rules vary by city.
Never invent exact local regulations or claim an item is recyclable everywhere.
`;

const createAiFallback = async (query) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-5-mini",
      input: [
        {
          role: "system",
          content: [{ type: "input_text", text: SYSTEM_PROMPT }]
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                `Waste item: ${query}\n` +
                "Respond with JSON only using this shape: " +
                '{"name":"","category":"","bin":"","condition":"","steps":[""],"rrr":{"reduce":"","reuse":"","recycle":""},"avoid":"","impact":"","priority":"medium","aiGenerated":true}'
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "waste_disposal_result",
          schema: {
            type: "object",
            additionalProperties: false,
            required: [
              "name",
              "category",
              "bin",
              "condition",
              "steps",
              "rrr",
              "avoid",
              "impact",
              "priority",
              "aiGenerated"
            ],
            properties: {
              name: { type: "string" },
              category: { type: "string" },
              bin: { type: "string" },
              condition: { type: "string" },
              steps: {
                type: "array",
                minItems: 3,
                items: { type: "string" }
              },
              rrr: {
                type: "object",
                additionalProperties: false,
                required: ["reduce", "reuse", "recycle"],
                properties: {
                  reduce: { type: "string" },
                  reuse: { type: "string" },
                  recycle: { type: "string" }
                }
              },
              avoid: { type: "string" },
              impact: { type: "string" },
              priority: {
                type: "string",
                enum: ["critical", "high", "medium"]
              },
              aiGenerated: { type: "boolean" }
            }
          }
        }
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI fallback failed: ${errorText}`);
  }

  const payload = await response.json();
  const rawText = payload.output_text || "{}";
  return JSON.parse(rawText);
};

module.exports = async function handler(request, response) {
  try {
    const query = String(request.query.q || "").trim();
    const items = readWasteGuide();
    const ranked = rankItems(items, query);

    if (ranked.match || !query) {
      response.status(200).json({ ...ranked, source: "dataset" });
      return;
    }

    const aiMatch = await createAiFallback(query);

    response.status(200).json({
      match: aiMatch,
      suggestions: ranked.suggestions,
      allItems: items,
      source: aiMatch ? "openai" : "dataset"
    });
  } catch (error) {
    response.status(500).json({
      error: error.message || "Search failed."
    });
  }
};
