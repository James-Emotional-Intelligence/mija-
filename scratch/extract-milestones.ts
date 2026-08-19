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
          console.log('Master prompt found!');
          const lines = content.split('\n');
          const output: string[] = [];

          lines.forEach((l, idx) => {
            if (l.toLowerCase().includes('milestone')) {
              output.push(`Line ${idx}: ${l}`);
              // add surrounding 10 lines
              for (let j = Math.max(0, idx - 5); j < Math.min(lines.length, idx + 15); j++) {
                output.push(`  ${j}: ${lines[j]}`);
              }
              output.push('============================');
            }
          });

          fs.writeFileSync('scratch/all-milestones.txt', output.join('\n'));
          console.log('Written to scratch/all-milestones.txt');
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

extract();
