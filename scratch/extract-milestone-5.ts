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
          // PHẦN 52 to 55
          output.push('=== PHẦN 52 - 55 ===');
          for (let i = 1870; i < 1980; i++) {
            if (i < lines.length) output.push(`${i}: ${lines[i]}`);
          }

          // MILESTONE 5 Text
          output.push('\n=== MILESTONE 5 SYSTEM SPECS ===');
          for (let i = 3590; i < 3615; i++) {
            if (i < lines.length) output.push(`${i}: ${lines[i]}`);
          }

          fs.writeFileSync('scratch/milestone-5-specs.txt', output.join('\n'));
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
