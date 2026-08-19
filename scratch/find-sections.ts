import fs from 'fs';
import readline from 'readline';

async function find() {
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
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].startsWith('# PHẦN') || lines[i].startsWith('# MILESTONE')) {
              output.push(`${i}: ${lines[i]}`);
            }
          }
          fs.writeFileSync('scratch/sections-list.txt', output.join('\n'));
          console.log('Sections written.');
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

find();
