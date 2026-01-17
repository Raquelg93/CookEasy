export default async function handler(req, res) {
  // Set CORS headers to allow requests from your app
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  // Handle OPTIONS request for CORS
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { ingredients, dietaryPreferences, mealType } = req.body;

    // Build the prompt
    const dietaryNote = dietaryPreferences && dietaryPreferences.length > 0 
      ? `IMPORTANT: All recipes must be ${dietaryPreferences.join(', ')}. ` 
      : '';
    
    const mealTypeNote = mealType 
      ? `IMPORTANT: All recipes should be suitable for ${mealType}. ` 
      : '';

    const prompt = `I have these ingredients: ${ingredients.join(', ')}. 

${dietaryNote}${mealTypeNote}Create 4 different recipes using some or all of these ingredients. Make them varied in cuisine style.

Response format (JSON only, no markdown):
{
  "recipes": [
    {
      "title": "Recipe Name",
      "description": "One sentence description",
      "servings": "2-4 servings",
      "cookTime": "30 minutes",
      "cuisine": "Italian",
      "difficulty": "Easy",
      "ingredients": ["1 cup ingredient", "2 tbsp ingredient"],
      "instructions": ["Step 1", "Step 2", "Step 3"],
      "nutrition": {
        "calories": 450,
        "protein": "25g",
        "carbs": "40g",
        "fat": "15g"
      }
    }
  ]
}

Keep instructions clear and concise (4-6 steps per recipe). Include approximate nutritional information per serving.`;

    // Call Anthropic API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 8000,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Anthropic API error:', errorData);
      return res.status(response.status).json({ 
        error: 'Failed to generate recipes',
        details: errorData 
      });
    }

    const data = await response.json();
    res.status(200).json(data);

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      error: 'Failed to generate recipes',
      message: error.message 
    });
  }
}