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
          const lines = content.split('\n');
          const output: string[] = [];

          // MILESTONE 4 Text
          output.push('=== MILESTONE 4 SYSTEM SPECS ===');
          for (let i = 3560; i < 3596; i++) {
            if (i < lines.length) output.push(`${i}: ${lines[i]}`);
          }

          // PHẦN 42 - 44
          output.push('\n=== PHẦN 42 - 44 ===');
          for (let i = 1597; i < 1675; i++) {
            if (i < lines.length) output.push(`${i}: ${lines[i]}`);
          }

          fs.writeFileSync('scratch/milestone-4-specs.txt', output.join('\n'));
          console.log('Specs written.');
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

extract();
