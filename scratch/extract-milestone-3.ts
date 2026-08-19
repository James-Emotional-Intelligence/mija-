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
          const output: string[] = [];

          // Sections to extract:
          // PHẦN 37 to 41
          output.push('=== PHẦN 37 - 41 ===');
          for (let i = 1010; i < 1180; i++) {
            if (i < lines.length) output.push(`${i}: ${lines[i]}`);
          }

          // PHẦN 56 - 57
          output.push('\n=== PHẦN 56 - 57 ===');
          for (let i = 1960; i < 2050; i++) {
            if (i < lines.length) output.push(`${i}: ${lines[i]}`);
          }

          fs.writeFileSync('scratch/milestone-3-details.txt', output.join('\n'));
          console.log('Written detailed specifications to scratch/milestone-3-details.txt');
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

extract();
