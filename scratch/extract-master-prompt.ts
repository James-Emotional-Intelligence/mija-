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
        if (content.includes('MIJA EDUCARE AI')) {
          console.log('Master prompt found!');
          // Write all lines of content containing "Milestone" to a file or print outline
          const lines = content.split('\n');
          const outline: string[] = [];
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].startsWith('#') || lines[i].toLowerCase().includes('milestone')) {
              outline.push(`${i}: ${lines[i]}`);
            }
          }
          fs.writeFileSync('scratch/prompt-outline.txt', outline.join('\n'));
          console.log('Written outline to scratch/prompt-outline.txt');
          break;
        }
      }
    } catch (e) {
      // ignore
    }
  }
}

extract();
