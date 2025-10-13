import { streamText, generateText, UIMessage, convertToModelMessages } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    messages,
    model,
    temperature,
    max_tokens,
    stream = false,
  }: { 
    messages: any[]; 
    model: string; 
    temperature?: number;
    max_tokens?: number;
    stream?: boolean;
  } = await req.json();

  // For using LM Studio, create an OpenAI client that points to the local LM Studio server
  const lmstudio = createOpenAI({
    baseURL: process.env.LMSTUDIO_BASE_URL || 'http://localhost:1234/v1',
    apiKey: process.env.LMSTUDIO_API_KEY || 'lm-studio',
    fetch: async (input, init) => {
      const response = await fetch(input, init);
      const contentType = response.headers.get('content-type');
      
      // Only process JSON responses
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        let data;
        
        try {
          data = JSON.parse(text);
        } catch (e) {
          // Return original response if not valid JSON
          return new Response(text, {
            status: response.status,
            headers: response.headers,
          });
        }

        // Transform LM Studio response format - ensure annotations field exists
        if (data && data.output && Array.isArray(data.output)) {
          data.output = data.output.map((outputItem: any) => {
            if (outputItem.content && Array.isArray(outputItem.content)) {
              outputItem.content = outputItem.content.map((contentPart: any) => {
                // Ensure annotations exist for all content types
                if (!contentPart.annotations) {
                  contentPart.annotations = [];
                }
                return contentPart;
              });
            }
            return outputItem;
          });
        }
        
        return new Response(JSON.stringify(data), {
          status: response.status,
          headers: response.headers,
        });
      }
      
      return response;
    },
  });

  // Convert messages to simple OpenAI-compatible format
  // Extract text content from UIMessage parts for LM Studio compatibility
  let modelMessages;
  if (messages[0] && 'parts' in messages[0]) {
    // UIMessage format - convert to simple {role, content} format for LM Studio
    modelMessages = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.parts?.find((part: any) => part.type === 'text')?.text || ''
    }));
  } else {
    // Simple format - use directly
    modelMessages = messages;
  }

  // Debug logs for troubleshooting
  // console.log('Original messages:', JSON.stringify(messages, null, 2));
  // console.log('Model Messages:', JSON.stringify(modelMessages, null, 2));

  try {
    let result;
    if (stream === false) {
      result = await generateText({
        model: lmstudio(model),
        messages: modelMessages as any,
        temperature,
        ...(max_tokens && max_tokens > 0 ? { maxTokens: max_tokens } : {}),
      });
      return new Response(JSON.stringify({ text: result.text }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } else {
      result = streamText({
        model: lmstudio(model),
        messages: modelMessages as any,
        temperature,
        ...(max_tokens && max_tokens > 0 ? { maxTokens: max_tokens } : {}),
      });
      return result.toUIMessageStreamResponse();
    }
  } catch (error: any) {
    console.error('Error processing request:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
