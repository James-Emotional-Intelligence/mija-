import fs from 'fs';
import readline from 'readline';

async function extract() {
  const fileStream = fs.createReadStream('C:\\Users\\ADMIN\\.gemini\\antigravity-cli\\brain\\e9de720f-4019-4d23-8b42-f70efe31d8d6\\.system_generated\\logs\\transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    try {
      const obj = JSON.parse(line);
      if (obj.type === 'USER_INPUT') {
        const content = obj.content || '';
        if (content.includes('FIX LOGIN 500') && content.includes('SECURITY')) {
          console.log('Second master prompt found!');
          const lines = content.split('\n');
          // Let's print from index 3500 to 3560
          for (let i = 3500; i < 3560 && i < lines.length; i++) {
            console.log(`${i}: ${lines[i]}`);
          }
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

extract();
