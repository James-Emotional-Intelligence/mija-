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

          // Find PHẦN headers containing AI or GEMINI or JOBS
          lines.forEach((l, idx) => {
            if (l.startsWith('# PHẦN') && (l.toUpperCase().includes('AI') || l.toUpperCase().includes('GEMINI') || l.toUpperCase().includes('JOB'))) {
              output.push(`Line ${idx}: ${l}`);
              // Append next 30 lines
              for (let j = idx; j < idx + 40; j++) {
                if (j < lines.length) output.push(`  ${j}: ${lines[j]}`);
              }
              output.push('-------------------------');
            }
          });

          fs.writeFileSync('scratch/milestone-7-phans.txt', output.join('\n'));
          console.log('Phan specs written.');
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

extract();
