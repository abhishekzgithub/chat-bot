// Test script to debug the message conversion
import { convertToModelMessages } from 'ai';

// Simulate the frontend message format
const frontendMessages = [
  {
    "parts": [{"type": "text", "text": "hey"}],
    "id": "NFGEBAnXCewtG6S2",
    "role": "user"
  },
  {
    "id": "deUhwLSTaauE2S6n",
    "role": "assistant",
    "parts": [
      {"type": "step-start"},
      {"type": "text", "text": "Hey! How can I help you today? 😊", "providerMetadata": {"openai": {"itemId": "msg_ga38oa9nfqqk5iml9w2f2q"}}, "state": "done"}
    ]
  },
  {
    "parts": [{"type": "text", "text": "who are you?"}],
    "id": "lIAaP2dQzLvbjNmU",
    "role": "user"
  }
];

console.log('Frontend messages:', JSON.stringify(frontendMessages, null, 2));

const converted = convertToModelMessages(frontendMessages);
console.log('Converted messages:', JSON.stringify(converted, null, 2));
