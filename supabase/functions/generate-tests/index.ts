import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerateTestsRequest {
  openApiSpec: any;
  existingData: Record<string, any[]>;
  endpoints: any[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { openApiSpec, existingData, endpoints }: GenerateTestsRequest = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

const systemPrompt = `You are an API test generator. Generate precise test cases based on the OpenAPI spec provided.

OUTPUT FORMAT: Return ONLY valid JSON with this exact structure:
{
  "testCases": [...],
  "analysis": { "existingDataPatterns": "...", "uniquenessStrategy": "...", "dependencies": "..." }
}

RULES:
- Generate unique IDs using timestamps/UUIDs
- For emails: test_${Date.now()}@test.com
- Match field types exactly from schema
- Include: positive, negative, boundary, security tests
- expectedStatus must be an array of numbers`;

    const userPrompt = `Generate test cases for this API.

SPEC: ${JSON.stringify({
  info: openApiSpec.info,
  paths: Object.fromEntries(Object.entries(openApiSpec.paths || {}).slice(0, 15)),
  components: openApiSpec.components
})}

EXISTING DATA: ${JSON.stringify(existingData)}

ENDPOINTS: ${JSON.stringify(endpoints)}

Return JSON with testCases array. Each test case needs:
- endpoint: string (the path)
- method: "GET"|"POST"|"PUT"|"PATCH"|"DELETE"
- type: "positive"|"negative"|"boundary"|"security"
- name: string (short descriptive name)
- description: string (what it tests)
- body: object|null (request body for POST/PUT/PATCH)
- queryParams: object|null
- headers: object|null
- expectedStatus: number[] (expected HTTP status codes)
- tags: string[]

Generate 3-5 tests per endpoint covering different scenarios. Use unique values to avoid conflicts with existing data.`;

    console.log('Calling AI gateway for test generation...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 8000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again in a moment.' 
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'AI credits exhausted. Please add credits to continue.' 
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from AI');
    }

    // Parse the JSON response
    let parsedContent;
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedContent = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', content);
      throw new Error('Failed to parse AI-generated test data');
    }

    console.log(`Generated ${parsedContent.testCases?.length || 0} test cases`);

    return new Response(JSON.stringify({
      success: true,
      data: parsedContent,
      tokensUsed: aiResponse.usage?.total_tokens || 0,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-tests function:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
